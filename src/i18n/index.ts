import type { Lang } from '../lib/prefs';
import { en } from './en';
import { sv, type Dict } from './sv';

export const dicts: Record<Lang, Dict> = { sv, en };

export function getDict(lang: Lang): Dict {
  return dicts[lang] ?? sv;
}

export type { Dict };
