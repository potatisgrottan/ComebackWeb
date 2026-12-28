export type Lang = 'sv' | 'en';

export interface AppPrefs {
  lang: Lang;
  reduceMotion: boolean;
}

const PREFS_KEY = 'comeback-olle-prefs';

export function readPrefs(): AppPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppPrefs>;
      return {
        lang: parsed.lang === 'en' ? 'en' : 'sv',
        reduceMotion: Boolean(parsed.reduceMotion),
      };
    }
  } catch {
    // ignore invalid prefs
  }
  return { lang: 'sv', reduceMotion: false };
}

export function writePrefs(prefs: AppPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}
