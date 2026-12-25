import React from 'react';
import { BookMarked, Crown, Moon, Music, Settings, Sparkles, SunDim, VolumeX } from 'lucide-react';
import { AppView } from '../types/story';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  remainingFree: number;
  isPro: boolean;
  archiveCount: number;
  nightLight: boolean;
  onToggleNightLight: () => void;
  lullabyPlaying: boolean;
  onToggleLullaby: () => void;
  onOpenSettings: () => void;
  onOpenPro: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  remainingFree,
  isPro,
  archiveCount,
  nightLight,
  onToggleNightLight,
  lullabyPlaying,
  onToggleLullaby,
  onOpenSettings,
  onOpenPro,
}) => {
  return (
    <header className="no-print safe-top sticky top-0 z-30 border-b border-white/8 bg-[#0B1026]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        {/* Marka Logosu */}
        <button
          onClick={() => onNavigate('creator')}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
          aria-label="Ana sayfaya dön"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F6C453]/30 bg-gradient-to-br from-[#F6C453]/25 to-[#1A2552] shadow-lg shadow-[#F6C453]/10 transition group-hover:scale-105">
            <Moon className="h-5 w-5 fill-[#FFE6A3] text-[#FFE6A3]" />
            <Sparkles className="absolute -top-1 -right-1 h-3.5 w-3.5 text-[#F6C453]" />
          </div>
          <div>
            <div className="font-story text-lg font-bold tracking-tight text-[#FFF9E6]">
              YıldızMasal
            </div>
            <div className="hidden text-[11px] font-medium text-[#B8BBD0] sm:block">
              Kişiselleştirilmiş uyku masalları
            </div>
          </div>
        </button>

        {/* Sağ Aksiyonlar */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Ücretsiz / Pro Rozeti */}
          <button
            onClick={onOpenPro}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-bold transition ${
              isPro
                ? 'border-[#F6C453]/50 bg-[#F6C453]/20 text-[#FFE6A3]'
                : 'border-white/12 bg-white/5 text-[#FFE6A3] hover:border-[#F6C453]/40 hover:bg-[#F6C453]/10'
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-[#F6C453]" />
            <span className="hidden sm:inline">
              {isPro ? 'Pro Aktif' : `${remainingFree} ücretsiz hak`}
            </span>
            <span className="sm:hidden">{isPro ? 'Pro' : `${remainingFree}`}</span>
          </button>

          {/* Arşiv */}
          <button
            onClick={() => onNavigate(currentView === 'archive' ? 'creator' : 'archive')}
            className={`relative flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
              currentView === 'archive'
                ? 'border-[#F6C453]/40 bg-[#F6C453]/15 text-[#FFE6A3]'
                : 'border-white/10 bg-white/5 text-[#DCE0F2] hover:bg-white/10'
            }`}
            title="Masal Arşivi"
          >
            <BookMarked className="h-4 w-4" />
            <span className="hidden sm:inline">Arşiv</span>
            {archiveCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F6C453] px-1 text-[10px] font-extrabold text-[#0B1026]">
                {archiveCount}
              </span>
            )}
          </button>

          {/* Ninni Müziği */}
          <button
            onClick={onToggleLullaby}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
              lullabyPlaying
                ? 'border-[#F6C453]/50 bg-[#F6C453]/20 text-[#FFE6A3]'
                : 'border-white/10 bg-white/5 text-[#DCE0F2] hover:bg-white/10'
            }`}
            title={lullabyPlaying ? 'Ninni Müziğini Durdur' : 'Ninni Müziğini Başlat'}
            aria-label="Ninni müziği"
          >
            {lullabyPlaying ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {/* Gece Işığı Filtresi */}
          <button
            onClick={onToggleNightLight}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
              nightLight
                ? 'border-[#F6C453]/50 bg-[#F6C453]/20 text-[#FFE6A3]'
                : 'border-white/10 bg-white/5 text-[#DCE0F2] hover:bg-white/10'
            }`}
            title={nightLight ? 'Sıcak Gece Filtresini Kapat' : 'Sıcak Gece Filtresini Aç'}
            aria-label="Sıcak gece ışığı filtresi"
          >
            <SunDim className="h-4 w-4" />
          </button>

          {/* Ayarlar */}
          <button
            onClick={onOpenSettings}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#DCE0F2] transition hover:bg-white/10"
            title="Ayarlar ve Gemini API"
            aria-label="Ayarlar"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
