import React from 'react';
import { Story } from '../types/story';
import { THEME_MAP } from '../data/themes';

interface PrintableBookletProps {
  story: Story | null;
}

export const PrintableBooklet: React.FC<PrintableBookletProps> = ({ story }) => {
  if (!story) return null;
  const theme = THEME_MAP[story.tema];

  return (
    <div className="print-only">
      {/* Kapak Sayfası */}
      <div className="print-page text-center">
        <div className="text-xs font-bold tracking-widest text-amber-700 uppercase">
          YıldızMasal · Özel Uyku Kitapçığı
        </div>
        <div className="my-auto py-8">
          <div className="mb-4 text-6xl">{theme.emoji}</div>
          <h1 className="font-story text-3xl font-bold text-slate-900">{story.baslik}</h1>
          <p className="mt-3 text-base text-slate-600">{story.altBaslik}</p>
          <div className="mt-6 inline-block rounded-full border border-amber-300 bg-amber-50 px-5 py-2 text-sm font-bold text-amber-900">
            {story.cocukAdi} ({story.yas} yaş) için hazırlandı
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Günün anısı: “{story.gununOlayi}”
        </div>
      </div>

      {/* Masal Sayfaları */}
      {story.sayfalar.map((page) => (
        <div key={page.sayfaNo} className="print-page">
          <div className="text-center text-xs font-bold tracking-widest text-amber-700 uppercase">
            {story.baslik} · Sayfa {page.sayfaNo} / {story.sayfalar.length}
          </div>
          <div className="my-auto text-center">
            <div className="mb-4 text-5xl">{page.resimEmojisi}</div>
            <h2 className="font-story mb-5 text-2xl font-bold text-slate-900">{page.baslik}</h2>
            <p className="font-story text-lg leading-loose text-slate-800">{page.metin}</p>
          </div>
          <div className="text-center text-xs italic text-slate-500">{page.sahneNotu}</div>
        </div>
      ))}
    </div>
  );
};
