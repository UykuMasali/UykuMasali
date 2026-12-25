import { AppSettings, Story } from '../types/story';

const STORIES_KEY = 'yildizmasal_stories_v1';
const SETTINGS_KEY = 'yildizmasal_settings_v1';
const COUNT_KEY = 'yildizmasal_generated_count_v1';
const PRO_KEY = 'yildizmasal_is_pro_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  speechRate: 0.85,
  autoAdvance: true,
  nightLight: false,
  fontSize: 'large',
  narratorGender: 'female',
  lullabyEnabled: true,
  lullabyVolume: 0.16,
  lullabyTrack: 'yildiz',
};

export function loadStories(): Story[] {
  try {
    const raw = localStorage.getItem(STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStories(stories: Story[]): void {
  try {
    localStorage.setItem(STORIES_KEY, JSON.stringify(stories.slice(0, 50)));
  } catch {
    // localStorage dolu olabilir
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // sessizce yoksay
  }
}

export function loadGeneratedCount(): number {
  try {
    const raw = localStorage.getItem(COUNT_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function saveGeneratedCount(count: number): void {
  try {
    localStorage.setItem(COUNT_KEY, String(count));
  } catch {
    // sessizce yoksay
  }
}

export function loadIsPro(): boolean {
  try {
    return localStorage.getItem(PRO_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveIsPro(isPro: boolean): void {
  try {
    localStorage.setItem(PRO_KEY, isPro ? 'true' : 'false');
  } catch {
    // sessizce yoksay
  }
}
