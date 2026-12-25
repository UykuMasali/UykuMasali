import { StoryInput, StoryThemeConfig, StoryThemeId } from '../types/story';

export const STORY_THEMES: StoryThemeConfig[] = [
  {
    id: 'uzay',
    label: 'Uzay',
    shortDesc: 'Yıldızlar ve uyuyan gezegenler',
    emoji: '🚀',
    accentColor: '#F6C453',
    gradientClass: 'from-[#1D2558] via-[#13193C] to-[#0E132E]',
    pageBorderClass: 'border-[#F6C453]/25',
    badgeClass: 'bg-[#F6C453]/15 text-[#FFE6A3] border-[#F6C453]/30',
    ambientEmojis: ['🌙', '✨', '🪐', '⭐', '😴'],
  },
  {
    id: 'orman',
    label: 'Büyülü Orman',
    shortDesc: 'Ateşböcekleri ve fısıldayan ağaçlar',
    emoji: '🌳',
    accentColor: '#7BD8A5',
    gradientClass: 'from-[#122D2D] via-[#112032] to-[#0D1628]',
    pageBorderClass: 'border-[#7BD8A5]/25',
    badgeClass: 'bg-[#7BD8A5]/15 text-[#C3F5DA] border-[#7BD8A5]/30',
    ambientEmojis: ['🌲', '✨', '🦉', '🍃', '💤'],
  },
  {
    id: 'deniz',
    label: 'Deniz Altı',
    shortDesc: 'İnci mercanlar ve sakin dalgalar',
    emoji: '🐋',
    accentColor: '#79C7FF',
    gradientClass: 'from-[#112B4C] via-[#101F3C] to-[#0C142B]',
    pageBorderClass: 'border-[#79C7FF]/25',
    badgeClass: 'bg-[#79C7FF]/15 text-[#CBE9FF] border-[#79C7FF]/30',
    ambientEmojis: ['🐚', '🫧', '🐢', '🌊', '🌙'],
  },
  {
    id: 'bulut',
    label: 'Bulut Krallığı',
    shortDesc: 'Pamuk yastıklar ve ay ışığı',
    emoji: '☁️',
    accentColor: '#D6B8FF',
    gradientClass: 'from-[#28204B] via-[#18183A] to-[#0F122A]',
    pageBorderClass: 'border-[#D6B8FF]/25',
    badgeClass: 'bg-[#D6B8FF]/15 text-[#EADBFF] border-[#D6B8FF]/30',
    ambientEmojis: ['☁️', '🌟', '🕊️', '🌈', '😴'],
  },
];

export const THEME_MAP: Record<StoryThemeId, StoryThemeConfig> = STORY_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StoryThemeId, StoryThemeConfig>
);

export const EVENT_SUGGESTIONS: string[] = [
  'Bugün oyuncaklarını paylaşmakta zorlandı',
  'Doktor korkusunu yendi',
  'Yeni bir arkadaş edindi',
  'İlk kez bisiklete bindi',
  'Kreşte çok güzel resim yaptı',
  'Kendi odasında uyumaya hazırlanıyor',
];

export const AGE_OPTIONS = [3, 4, 5, 6, 7, 8];

export const SAMPLE_PRESETS: Array<{ label: string; badge: string; input: StoryInput }> = [
  {
    label: '4 Yaş Örneği',
    badge: 'Kısa & ritmik',
    input: {
      cocukAdi: 'Ela',
      yas: 4,
      gununOlayi: 'Bugün oyuncaklarını paylaşmakta zorlandı',
      tema: 'orman',
    },
  },
  {
    label: '7 Yaş Örneği',
    badge: 'Zengin & sakin',
    input: {
      cocukAdi: 'Mert',
      yas: 7,
      gununOlayi: 'Doktor korkusunu yendi',
      tema: 'uzay',
    },
  },
];

export const FREE_STORY_LIMIT = 2;
