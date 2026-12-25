import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Moon,
  Music,
  Printer,
  Square,
  Volume2,
  VolumeX,
  Type,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { AppSettings, Story } from '../types/story';
import { THEME_MAP } from '../data/themes';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { LULLABY_TRACKS } from '../hooks/useLullabyAudio';

interface StoryReaderProps {
  story: Story;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  lullabyPlaying: boolean;
  onStartLullaby: () => void;
  onToggleLullaby: () => void;
  onBack: () => void;
  onPrintPdf: () => void;
  onNewStory: () => void;
  notice?: string | null;
}

export const StoryReader: React.FC<StoryReaderProps> = ({
  story,
  settings,
  onUpdateSettings,
  lullabyPlaying,
  onStartLullaby,
  onToggleLullaby,
  onBack,
  onPrintPdf,
  onNewStory,
  notice,
}) => {
  const [pageIndex, setPageIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const theme = THEME_MAP[story.tema];
  const { isSupported, isSpeaking, activeVoiceLabel, speak, stop } = useSpeechSynthesis();

  const totalPages = story.sayfalar.length;
  const currentPage = story.sayfalar[pageIndex] || story.sayfalar[0];
  const isFirst = pageIndex === 0;
  const isLast = pageIndex === totalPages - 1;

  // Yeni masal açıldığında başa dön ve sesi durdur
  useEffect(() => {
    stop();
    setPageIndex(0);
  }, [story.id, stop]);

  // Klavye ok tuşlarıyla sayfa çevirme
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && pageIndex < totalPages - 1) {
        stop();
        setPageIndex((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && pageIndex > 0) {
        stop();
        setPageIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pageIndex, totalPages, stop]);

  const goToPage = (nextIndex: number, keepReading = false) => {
    if (nextIndex < 0 || nextIndex >= totalPages) return;
    if (!keepReading) stop();
    setPageIndex(nextIndex);
  };

  const readPageAt = (index: number, genderOverride = settings.narratorGender) => {
    const target = story.sayfalar[index];
    if (!target) return;

    // Her sayfa başındaki başlık iptal edildi; sadece ilk sayfada ana masal başlığı okunur
    const textToRead =
      index === 0 ? `${story.baslik}. ${target.metin}` : target.metin;

    speak(textToRead, {
      rate: settings.speechRate,
      gender: genderOverride,
      onEnd: () => {
        if (settings.autoAdvance && index < totalPages - 1) {
          const nextIdx = index + 1;
          setPageIndex(nextIdx);
          setTimeout(() => {
            readPageAt(nextIdx, genderOverride);
          }, 550);
        }
      },
    });
  };

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stop();
    } else {
      if (settings.lullabyEnabled && !lullabyPlaying) {
        onStartLullaby();
      }
      readPageAt(pageIndex);
    }
  };

  const handleSwitchGender = (gender: AppSettings['narratorGender']) => {
    onUpdateSettings({ narratorGender: gender });
    if (isSpeaking) {
      stop();
      setTimeout(() => {
        readPageAt(pageIndex, gender);
      }, 120);
    }
  };

  // Mobil kaydırma (swipe) hareketleri
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 55) return;
    if (delta < 0 && !isLast) goToPage(pageIndex + 1);
    if (delta > 0 && !isFirst) goToPage(pageIndex - 1);
  };

  const cycleFontSize = () => {
    const next: AppSettings['fontSize'] =
      settings.fontSize === 'normal'
        ? 'large'
        : settings.fontSize === 'large'
        ? 'xlarge'
        : 'normal';
    onUpdateSettings({ fontSize: next });
  };

  const fontSizeClass =
    settings.fontSize === 'xlarge'
      ? 'text-[1.45rem] leading-[2.05] sm:text-[1.75rem] sm:leading-[2]'
      : settings.fontSize === 'large'
      ? 'text-[1.25rem] leading-[1.95] sm:text-[1.5rem] sm:leading-[1.95]'
      : 'text-[1.08rem] leading-[1.85] sm:text-[1.25rem] sm:leading-[1.85]';

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
      {/* Üst Kontrol Çubuğu */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => {
            stop();
            onBack();
          }}
          className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-bold text-[#DCE0F2] transition hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Yeni Masal</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={cycleFontSize}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-[#DCE0F2] transition hover:bg-white/10"
            title="Yazı boyutunu değiştir"
          >
            <Type className="h-3.5 w-3.5 text-[#F6C453]" />
            <span>
              {settings.fontSize === 'xlarge'
                ? 'A++'
                : settings.fontSize === 'large'
                ? 'A+'
                : 'A'}
            </span>
          </button>

          <button
            onClick={onPrintPdf}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-[#DCE0F2] transition hover:border-[#F6C453]/35 hover:text-[#FFE6A3]"
            title="Yazdırılabilir PDF Kitapçık"
          >
            <Printer className="h-3.5 w-3.5 text-[#F6C453]" />
            <span className="hidden sm:inline">PDF Kitapçık</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="mb-4 rounded-2xl border border-[#F6C453]/30 bg-[#F6C453]/10 px-4 py-2.5 text-xs font-medium text-[#FFE6A3]">
          {notice}
        </div>
      )}

      {/* Kitap Başlığı */}
      <div className="mb-4 text-center">
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-bold ${theme.badgeClass}`}
          >
            <span>{theme.emoji}</span>
            <span>{theme.label}</span>
          </span>
          <span className="rounded-full border border-white/12 bg-white/5 px-3 py-0.5 text-[11px] font-semibold text-[#DCE0F2]">
            {story.cocukAdi} · {story.yas} yaş
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-[#B8BBD0]">
            {story.kaynak === 'demo' ? 'Yerleşik Motor' : 'Gemini AI'}
          </span>
        </div>
        <h1 className="font-story text-2xl font-bold text-[#FFF9E6] sm:text-3xl">
          {story.baslik}
        </h1>
        <p className="mt-1 text-xs text-[#B8BBD0] sm:text-sm">{story.altBaslik}</p>
      </div>

      {/* Ana Hikaye Kitabı Sayfası (Sayfa başlığı kaldırıldı) */}
      <article
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative overflow-hidden rounded-[2rem] border bg-gradient-to-b shadow-2xl shadow-black/50 transition-all ${theme.gradientClass} ${theme.pageBorderClass}`}
      >
        {/* Yumuşak Sayfa İlerleme Çubuğu */}
        <div className="h-1 w-full bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-[#F6C453] to-[#FFE6A3] transition-all duration-500"
            style={{ width: `${((pageIndex + 1) / totalPages) * 100}%` }}
          />
        </div>

        <div key={currentPage.sayfaNo} className="page-turn-enter p-6 sm:p-10">
          {/* Sahne İllüstrasyon Kartı */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="relative mb-3 flex h-24 w-24 items-center justify-center rounded-full border border-white/12 bg-white/5 shadow-inner sm:h-28 sm:w-28">
              <div className="absolute inset-0 rounded-full bg-[#F6C453]/12 blur-xl" />
              <span className="relative text-5xl sm:text-6xl" role="img" aria-label={currentPage.sahneNotu}>
                {currentPage.resimEmojisi}
              </span>
            </div>

            <div className="text-[11px] font-bold tracking-widest text-[#F6C453]/85 uppercase">
              Sayfa {currentPage.sayfaNo} / {totalPages}
              {isLast ? ' · Uyku Vakti' : ''}
            </div>
          </div>

          {/* Büyük Puntolu Masal Metni */}
          <p className={`font-story mx-auto max-w-2xl text-center font-medium text-[#F6F1E2] ${fontSizeClass}`}>
            {currentPage.metin}
          </p>

          {/* Sahne Alt Notu */}
          <div className="mt-7 flex items-center justify-center gap-1.5 text-center text-xs italic text-[#B8BBD0]/85">
            {isLast ? (
              <Moon className="h-3.5 w-3.5 text-[#F6C453]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#F6C453]/70" />
            )}
            <span>{currentPage.sahneNotu}</span>
          </div>
        </div>

        {/* Sayfa Noktaları */}
        <div className="flex items-center justify-center gap-2 pb-5">
          {story.sayfalar.map((p, idx) => (
            <button
              key={p.sayfaNo}
              onClick={() => goToPage(idx)}
              aria-label={`Sayfa ${p.sayfaNo}`}
              className={`h-2.5 rounded-full transition-all ${
                idx === pageIndex
                  ? 'w-7 bg-[#F6C453] shadow-[0_0_10px_rgba(246,196,83,0.6)]'
                  : 'w-2.5 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
      </article>

      {/* İleri / Geri & Sesli Okuma Kontrolleri */}
      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 sm:gap-4">
        <button
          onClick={() => goToPage(pageIndex - 1)}
          disabled={isFirst}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-[#141D3D]/90 px-4 py-3.5 text-sm font-bold text-[#F6F1E2] transition hover:border-[#F6C453]/40 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Geri</span>
        </button>

        {/* Sesli Oku / Durdur Ana Buton */}
        <button
          onClick={handleToggleSpeech}
          disabled={!isSupported}
          className={`flex min-w-[148px] items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold shadow-xl transition active:scale-[0.98] sm:min-w-[176px] ${
            isSpeaking
              ? 'border border-[#F6C453]/60 bg-[#251E3F] text-[#FFE6A3] shadow-[#F6C453]/10'
              : 'bg-gradient-to-r from-[#F6C453] to-[#FFD97D] text-[#0B1026] shadow-[#F6C453]/25 hover:brightness-105'
          } disabled:opacity-45`}
        >
          {isSpeaking ? (
            <>
              <div className="flex h-4 items-end gap-[3px]">
                <span className="wave-bar h-full w-[3px] rounded-full bg-[#F6C453]" style={{ animationDelay: '0s' }} />
                <span className="wave-bar h-full w-[3px] rounded-full bg-[#F6C453]" style={{ animationDelay: '0.2s' }} />
                <span className="wave-bar h-full w-[3px] rounded-full bg-[#F6C453]" style={{ animationDelay: '0.4s' }} />
              </div>
              <span>Durdur</span>
              <Square className="h-3.5 w-3.5 fill-current" />
            </>
          ) : (
            <>
              <Volume2 className="h-5 w-5" />
              <span>Sesli Oku</span>
            </>
          )}
        </button>

        {isLast ? (
          <button
            onClick={() => {
              stop();
              onNewStory();
            }}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#F6C453]/40 bg-[#F6C453]/15 px-4 py-3.5 text-sm font-bold text-[#FFE6A3] transition hover:bg-[#F6C453]/25"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Başka Masal</span>
            <span className="sm:hidden">Yeni</span>
          </button>
        ) : (
          <button
            onClick={() => goToPage(pageIndex + 1)}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-[#141D3D]/90 px-4 py-3.5 text-sm font-bold text-[#F6F1E2] transition hover:border-[#F6C453]/40"
          >
            <span>İleri</span>
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Kadın / Erkek Anlatıcı & Ninni Müziği Kontrol Şeridi */}
      <div className="mt-4 rounded-2xl border border-white/10 bg-[#111834]/80 p-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Anlatıcı Cinsiyet Seçici */}
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-[11px] font-bold text-[#B8BBD0]">Anlatıcı:</span>
            <button
              type="button"
              onClick={() => handleSwitchGender('female')}
              className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                settings.narratorGender === 'female'
                  ? 'border-[#F6C453] bg-[#F6C453]/20 text-[#FFE6A3]'
                  : 'border-white/10 bg-white/5 text-[#B8BBD0] hover:text-white'
              }`}
            >
              👩 Kadın
            </button>
            <button
              type="button"
              onClick={() => handleSwitchGender('male')}
              className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                settings.narratorGender === 'male'
                  ? 'border-[#F6C453] bg-[#F6C453]/20 text-[#FFE6A3]'
                  : 'border-white/10 bg-white/5 text-[#B8BBD0] hover:text-white'
              }`}
            >
              👨 Erkek
            </button>
          </div>

          {/* Arkaplan Ninni Kontrolü */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleLullaby}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                lullabyPlaying
                  ? 'border-[#F6C453]/60 bg-[#F6C453]/20 text-[#FFE6A3]'
                  : 'border-white/10 bg-white/5 text-[#B8BBD0] hover:text-white'
              }`}
            >
              {lullabyPlaying ? <Music className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{lullabyPlaying ? 'Ninni Açık' : 'Ninni Kapalı'}</span>
            </button>

            <select
              value={settings.lullabyTrack}
              onChange={(e) =>
                onUpdateSettings({ lullabyTrack: e.target.value as AppSettings['lullabyTrack'] })
              }
              className="rounded-full border border-white/12 bg-[#0B1026] px-2.5 py-1 text-[11px] font-semibold text-[#FFE6A3] focus:border-[#F6C453]/50 focus:outline-none"
              aria-label="Ninni melodisi seç"
            >
              {LULLABY_TRACKS.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.emoji} {track.label}
                </option>
              ))}
            </select>

            <input
              type="range"
              min="0.04"
              max="0.45"
              step="0.02"
              value={settings.lullabyVolume}
              onChange={(e) => onUpdateSettings({ lullabyVolume: Number(e.target.value) })}
              className="h-1.5 w-20 accent-[#F6C453]"
              title="Ninni ses seviyesi"
              aria-label="Ninni ses seviyesi"
            />
          </div>
        </div>
      </div>

      {/* Alt İpucu & Otomatik Sayfa Çevirme Anahtarı */}
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#9BA1BC]">
        <label className="flex cursor-pointer items-center gap-2 select-none">
          <input
            type="checkbox"
            checked={settings.autoAdvance}
            onChange={(e) => onUpdateSettings({ autoAdvance: e.target.checked })}
            className="h-4 w-4 rounded border-white/20 bg-[#0B1026] accent-[#F6C453]"
          />
          <span>Okuma bitince sonraki sayfaya otomatik geç</span>
        </label>
        <span className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">Ok tuşlarıyla sayfa çevirebilirsiniz</span>
        <span className="sm:hidden">Sağa/sola kaydırarak çevirebilirsiniz</span>
      </div>
      {activeVoiceLabel && (
        <div className="mt-2 text-center text-[10px] text-[#7F86A4]">
          Aktif ses: {activeVoiceLabel}
        </div>
      )}
    </div>
  );
};
