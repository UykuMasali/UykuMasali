export type StoryThemeId =
  | 'uzay'
  | 'orman'
  | 'deniz'
  | 'bulut'
  | 'dinozor'
  | 'sato'
  | 'tren'
  | 'ciftlik';

export interface StoryThemeConfig {
  id: StoryThemeId;
  label: string;
  shortDesc: string;
  emoji: string;
  accentColor: string;
  gradientClass: string;
  pageBorderClass: string;
  badgeClass: string;
  ambientEmojis: string[];
}

export interface StoryPage {
  sayfaNo: number;
  baslik: string;
  metin: string;
  resimEmojisi: string;
  sahneNotu: string;
}

export interface Story {
  id: string;
  baslik: string;
  altBaslik: string;
  tema: StoryThemeId;
  cocukAdi: string;
  yas: number;
  gununOlayi: string;
  kaynak: 'gemini-api' | 'gemini-client' | 'demo';
  olusturmaTarihi: string;
  sayfalar: StoryPage[];
}

export interface StoryInput {
  cocukAdi: string;
  yas: number;
  gununOlayi: string;
  tema: StoryThemeId;
}

export interface GeminiStoryPayload {
  baslik: string;
  altBaslik?: string;
  sayfalar: StoryPage[];
}

export type AppView = 'creator' | 'reader' | 'archive';

export type NarratorGender = 'female' | 'male';
export type LullabyTrackId = 'yildiz' | 'ayisigi' | 'kutusu';

export interface AppSettings {
  apiKey: string;
  speechRate: number;
  autoAdvance: boolean;
  nightLight: boolean;
  fontSize: 'normal' | 'large' | 'xlarge';
  narratorGender: NarratorGender;
  lullabyEnabled: boolean;
  lullabyVolume: number;
  lullabyTrack: LullabyTrackId;
}
