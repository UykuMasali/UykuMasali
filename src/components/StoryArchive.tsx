import React from 'react';
import { BookOpen, Printer, Trash2, ArrowLeft, Sparkles } from 'lucide-react';
import { Story } from '../types/story';
import { THEME_MAP } from '../data/themes';

interface StoryArchiveProps {
  stories: Story[];
  onOpenStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
  onPrintStory: (story: Story) => void;
  onBack: () => void;
}

export const StoryArchive: React.FC<StoryArchiveProps> = ({
  stories,
  onOpenStory,
  onDeleteStory,
  onPrintStory,
  onBack,
}) => {
  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-5 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-story text-2xl font-bold text-[#FFF9E6] sm:text-3xl">
            Masal Arşivi
          </h1>
          <p className="mt-0.5 text-xs text-[#B8BBD0] sm:text-sm">
            Oluşturduğunuz tüm uyku masalları cihazınızda güvenle saklanır.
          </p>
        </div>
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-bold text-[#DCE0F2] transition hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Masal Üret</span>
        </button>
      </div>

      {stories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#111834]/60 p-10 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6C453]/15 text-[#F6C453]">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="font-story text-lg font-bold text-[#FFF9E6]">Henüz kayıtlı masal yok</h2>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[#B8BBD0]">
            İlk kişiselleştirilmiş uyku masalınızı oluşturduğunuzda burada görünecek.
          </p>
          <button
            onClick={onBack}
            className="mt-5 rounded-full bg-[#F6C453] px-5 py-2.5 text-xs font-extrabold text-[#0B1026] transition hover:brightness-105"
          >
            İlk Masalı Oluştur
          </button>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {stories.map((story) => {
            const theme = THEME_MAP[story.tema];
            return (
              <div
                key={story.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111834]/85 p-4 transition hover:border-[#F6C453]/35"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${theme.badgeClass}`}
                    >
                      <span>{theme.emoji}</span>
                      <span>{theme.label}</span>
                    </span>
                    <span className="text-[11px] text-[#9BA1BC]">{formatDate(story.olusturmaTarihi)}</span>
                  </div>

                  <h3 className="font-story text-lg font-bold text-[#FFF9E6]">{story.baslik}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#B8BBD0]">
                    {story.cocukAdi} ({story.yas} yaş) · {story.gununOlayi}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-white/8 pt-3">
                  <button
                    onClick={() => onOpenStory(story)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F6C453]/15 px-3 py-2 text-xs font-bold text-[#FFE6A3] transition hover:bg-[#F6C453]/25"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Oku</span>
                  </button>
                  <button
                    onClick={() => onPrintStory(story)}
                    className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-[#DCE0F2] transition hover:border-[#F6C453]/35 hover:text-[#FFE6A3]"
                    title="PDF Kitapçık"
                  >
                    <Printer className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onDeleteStory(story.id)}
                    className="flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-[#B8BBD0] transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300"
                    title="Sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
