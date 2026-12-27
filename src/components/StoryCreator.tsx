import React from 'react';
import { Loader2, Sparkles, Wand2, Baby, Heart, Palette } from 'lucide-react';
import { AGE_OPTIONS, EVENT_SUGGESTIONS, SAMPLE_PRESETS, STORY_THEMES } from '../data/themes';
import { StoryInput, StoryThemeId } from '../types/story';

interface StoryCreatorProps {
  input: StoryInput;
  onChange: (next: StoryInput) => void;
  onGenerate: (customInput?: StoryInput) => void;
  isGenerating: boolean;
  error?: string | null;
  hasApiKey: boolean;
}

export const StoryCreator: React.FC<StoryCreatorProps> = ({
  input,
  onChange,
  onGenerate,
  isGenerating,
  error,
  hasApiKey,
}) => {
  const canSubmit = input.cocukAdi.trim().length > 0 && input.gununOlayi.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isGenerating) return;
    onGenerate();
  };

  const handlePreset = (preset: StoryInput) => {
    onChange(preset);
    onGenerate(preset);
  };

  const setTheme = (tema: StoryThemeId) => {
    onChange({ ...input, tema });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      {/* Karşılama Başlığı */}
      <div className="mb-7 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F6C453]/25 bg-[#F6C453]/10 px-3.5 py-1 text-xs font-bold tracking-wide text-[#FFE6A3]">
          <Sparkles className="h-3.5 w-3.5" />
          {hasApiKey ? 'Gemini AI Motoru Aktif' : '3–8 Yaş Gece Dostu Masal Kitabı'}
        </div>
        <h1 className="font-story text-3xl font-bold leading-tight text-[#FFF9E6] sm:text-4xl">
          Bu akşamın masalı <span className="text-[#F6C453]">kimin için</span>?
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[#B8BBD0] sm:text-base">
          Sadece 3 küçük bilgi girin; yaşına uygun, korku içermeyen ve huzurlu bir uykuyla biten
          5 sayfalık özgün bir masal hazırlayalım.
        </p>
      </div>

      {/* Hızlı 4 Yaş / 7 Yaş Test Butonları */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
        <span className="text-xs font-semibold text-[#B8BBD0]">Hızlı dene:</span>
        {SAMPLE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            disabled={isGenerating}
            onClick={() => handlePreset(preset.input)}
            className="flex items-center gap-2 rounded-full border border-white/12 bg-[#141D3D]/85 px-3.5 py-1.5 text-xs font-semibold text-[#F6F1E2] transition hover:border-[#F6C453]/45 hover:bg-[#1C2852] disabled:opacity-50"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#F6C453]" />
            <span>{preset.label}</span>
            <span className="rounded-full bg-white/8 px-2 py-0.5 text-[10px] text-[#FFE6A3]">
              {preset.badge}
            </span>
          </button>
        ))}
      </div>

      {/* 3 Alanlı Kişiselleştirme Formu */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-[#111834]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-7"
      >
        <div className="space-y-6">
          {/* 1. ALAN: Çocuğun Adı & Yaşı */}
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#FFE6A3]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F6C453]/20 text-xs text-[#F6C453]">
                1
              </span>
              <Baby className="h-4 w-4" />
              <span>Çocuğun Adı ve Yaşı</span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-[1.2fr_1fr]">
              <div>
                <label htmlFor="child-name" className="mb-1.5 block text-xs font-semibold text-[#B8BBD0]">
                  Çocuğun Adı
                </label>
                <input
                  id="child-name"
                  type="text"
                  maxLength={32}
                  value={input.cocukAdi}
                  onChange={(e) => onChange({ ...input, cocukAdi: e.target.value })}
                  placeholder="Örn: Ela, Mert, Defne..."
                  className="w-full rounded-2xl border border-white/12 bg-[#0B1026]/80 px-4 py-3.5 text-base font-semibold text-[#FFF9E6] placeholder-[#6B7394] transition focus:border-[#F6C453]/60 focus:outline-none focus:ring-2 focus:ring-[#F6C453]/20"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#B8BBD0]">
                  Yaşı ({input.yas} yaş ·{' '}
                  {input.yas <= 4 ? 'kısa & ritmik' : input.yas <= 6 ? 'akıcı & sıcak' : 'zengin & sakin'})
                </span>
                <div className="grid grid-cols-6 gap-1.5">
                  {AGE_OPTIONS.map((age) => {
                    const active = input.yas === age;
                    return (
                      <button
                        key={age}
                        type="button"
                        onClick={() => onChange({ ...input, yas: age })}
                        className={`rounded-xl border py-3 text-sm font-extrabold transition ${
                          active
                            ? 'border-[#F6C453] bg-[#F6C453] text-[#0B1026] shadow-lg shadow-[#F6C453]/20'
                            : 'border-white/10 bg-[#0B1026]/70 text-[#DCE0F2] hover:border-[#F6C453]/40'
                        }`}
                      >
                        {age}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/8" />

          {/* 2. ALAN: Günün Olayı */}
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#FFE6A3]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F6C453]/20 text-xs text-[#F6C453]">
                2
              </span>
              <Heart className="h-4 w-4" />
              <span>Günün Küçük Olayı</span>
            </div>

            <textarea
              id="daily-event"
              rows={2}
              maxLength={220}
              value={input.gununOlayi}
              onChange={(e) => onChange({ ...input, gununOlayi: e.target.value })}
              placeholder='Örn: "Bugün oyuncaklarını paylaşmakta zorlandı" veya "Doktor korkusunu yendi"'
              className="w-full resize-none rounded-2xl border border-white/12 bg-[#0B1026]/80 px-4 py-3 text-sm font-medium leading-relaxed text-[#FFF9E6] placeholder-[#6B7394] transition focus:border-[#F6C453]/60 focus:outline-none focus:ring-2 focus:ring-[#F6C453]/20 sm:text-base"
            />

            {/* Hızlı Olay Önerileri */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {EVENT_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onChange({ ...input, gununOlayi: suggestion })}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#CBD0E4] transition hover:border-[#F6C453]/35 hover:bg-[#F6C453]/10 hover:text-[#FFE6A3]"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-white/8" />

          {/* 3. ALAN: Tema Seçici */}
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#FFE6A3]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F6C453]/20 text-xs text-[#F6C453]">
                3
              </span>
              <Palette className="h-4 w-4" />
              <span>Masal Teması ({STORY_THEMES.length} seçenek)</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {STORY_THEMES.map((theme) => {
                const selected = input.tema === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setTheme(theme.id)}
                    className={`group relative flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-[#F6C453] bg-gradient-to-br from-[#F6C453]/20 to-[#18224A] shadow-lg shadow-[#F6C453]/12'
                        : 'border-white/10 bg-[#0B1026]/65 hover:border-white/25 hover:bg-[#141D3D]'
                    }`}
                  >
                    <span className="mb-2 text-2xl transition-transform group-hover:scale-110">
                      {theme.emoji}
                    </span>
                    <span className="text-sm font-bold text-[#FFF9E6]">{theme.label}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-[#B8BBD0]">
                      {theme.shortDesc}
                    </span>
                    {selected && (
                      <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-[#F6C453] shadow-[0_0_8px_rgba(246,196,83,0.9)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200">
              {error}
            </div>
          )}

          {/* Ana Üretim Butonu */}
          <button
            type="submit"
            disabled={!canSubmit || isGenerating}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F6C453] via-[#FFD772] to-[#F0B43A] px-6 py-4 text-base font-extrabold text-[#0B1026] shadow-xl shadow-[#F6C453]/20 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>5 sayfalık uyku masalı hazırlanıyor...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                <span>Uyku Masalını Oluştur</span>
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-[#9BA1BC]">
            Korku ve şiddet içermez · Son sayfa sakin bir uyku sahnesiyle biter · Tek dokunuşla sesli okuma
          </p>
        </div>
      </form>
    </div>
  );
};
