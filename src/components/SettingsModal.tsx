import React from 'react';
import { KeyRound, Smartphone, Volume2, X } from 'lucide-react';
import { AppSettings } from '../types/story';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onUpdate: (partial: Partial<AppSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onUpdate,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#060916]/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border border-white/12 bg-[#121A38] p-6 shadow-2xl shadow-black/60">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-[#B8BBD0] transition hover:bg-white/10 hover:text-white"
          aria-label="Kapat"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-story text-xl font-bold text-[#FFF9E6]">Ayarlar</h2>
        <p className="mt-0.5 text-xs text-[#B8BBD0]">
          Gemini API bağlantısı ve gece sesli okuma tercihleri.
        </p>

        <div className="mt-5 space-y-5">
          {/* Gemini API Anahtarı */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#FFE6A3]">
              <KeyRound className="h-3.5 w-3.5" />
              <span>Gemini API Anahtarı (İsteğe Bağlı)</span>
            </label>
            <input
              type="password"
              value={settings.apiKey}
              onChange={(e) => onUpdate({ apiKey: e.target.value })}
              placeholder="AIza..."
              className="w-full rounded-xl border border-white/12 bg-[#0B1026] px-3.5 py-2.5 text-sm text-[#FFF9E6] placeholder-[#6B7394] focus:border-[#F6C453]/60 focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#9BA1BC]">
              Anahtar sadece bu cihazda saklanır. Boş bırakırsanız veya Vercel’de sunucu tarafı{' '}
              <code className="rounded bg-white/8 px-1 text-[#FFE6A3]">GEMINI_API_KEY</code>{' '}
              tanımlıysa otomatik çalışır.
            </p>
          </div>

          {/* Sesli Okuma Hızı */}
          <div>
            <label className="mb-2 flex items-center justify-between text-xs font-bold text-[#FFE6A3]">
              <span className="flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5" />
                <span>Sesli Okuma Hızı</span>
              </span>
              <span className="text-[#DCE0F2]">{settings.speechRate.toFixed(2)}x</span>
            </label>
            <input
              type="range"
              min="0.65"
              max="1.05"
              step="0.05"
              value={settings.speechRate}
              onChange={(e) => onUpdate({ speechRate: Number(e.target.value) })}
              className="w-full accent-[#F6C453]"
            />
            <div className="mt-1 flex justify-between text-[10px] text-[#9BA1BC]">
              <span>Çok sakin (uyku)</span>
              <span>Normal</span>
            </div>
          </div>

          {/* Mobil Kurulum Bilgisi */}
          <div className="rounded-2xl border border-white/10 bg-[#0B1026]/65 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#FFE6A3]">
              <Smartphone className="h-4 w-4" />
              <span>Mobil Uygulama Olarak Kullan</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#B8BBD0]">
              Telefon tarayıcısında <strong>“Ana Ekrana Ekle”</strong> seçeneğiyle tam ekran
              uygulama olarak kurabilirsiniz. Android/iOS APK için proje Capacitor ile hazırdır.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-[#F6C453] py-3 text-sm font-extrabold text-[#0B1026] transition hover:brightness-105"
        >
          Kaydet ve Kapat
        </button>
      </div>
    </div>
  );
};
