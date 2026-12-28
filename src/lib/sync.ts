import type { AppState, CloudRow } from '../types/state';
import { getSupabaseClient } from './supabase';
import { validBackup, validateBackup } from './validation';

const TABLE = 'comeback_state';

export interface CloudFetchResult {
  row: CloudRow | null;
  error?: string;
}

export interface CloudPushResult {
  row: CloudRow | null;
  conflict?: CloudRow;
  error?: string;
}

export async function fetchCloudState(userId: string): Promise<CloudFetchResult> {
  const supabase = getSupabaseClient();
  if (!supabase) return { row: null, error: 'Supabase är inte konfigurerat.' };

  try {
    const { data, error } = await supabase
      .from(TABLE)
      .select('user_id, schema_version, payload, device_id, client_updated_at, updated_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) return { row: null, error: error.message };
    if (!data) return { row: null };

    const check = validateBackup(data.payload);
    if (!check.ok) {
      return {
        row: null,
        error: `Molndata har ett oväntat format (${check.error}).`,
      };
    }

    return { row: data as CloudRow };
  } catch (err) {
    return { row: null, error: err instanceof Error ? err.message : 'Nätverksfel.' };
  }
}

/**
 * Push local state safely. If `expectedCloudUpdatedAt` is provided and the cloud row
 * changed in the meantime (another device updated it while we were offline), returns
 * a `conflict` instead of overwriting cloud data.
 */
export async function pushCloudState(params: {
  userId: string;
  state: AppState;
  deviceId: string;
  expectedCloudUpdatedAt: string | null;
  forceOverwrite?: boolean;
}): Promise<CloudPushResult> {
  const supabase = getSupabaseClient();
  if (!supabase) return { row: null, error: 'Supabase är inte konfigurerat.' };

  const { userId, state, deviceId, expectedCloudUpdatedAt, forceOverwrite } = params;

  try {
    if (!forceOverwrite && expectedCloudUpdatedAt) {
      const current = await fetchCloudState(userId);
      if (current.error) return { row: null, error: current.error };
      if (current.row && current.row.updated_at !== expectedCloudUpdatedAt) {
        return { row: null, conflict: current.row };
      }
    }

    const clientUpdatedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from(TABLE)
      .upsert(
        {
          user_id: userId,
          schema_version: state.version ?? 1,
          payload: state,
          device_id: deviceId,
          client_updated_at: clientUpdatedAt,
        },
        { onConflict: 'user_id' },
      )
      .select('user_id, schema_version, payload, device_id, client_updated_at, updated_at')
      .single();

    if (error) return { row: null, error: error.message };
    if (!data || !validBackup(data.payload)) {
      return { row: null, error: 'Oväntat svar från Supabase efter synkning.' };
    }

    return { row: data as CloudRow };
  } catch (err) {
    return { row: null, error: err instanceof Error ? err.message : 'Nätverksfel.' };
  }
}
