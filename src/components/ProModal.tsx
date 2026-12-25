import React from 'react';
import { Check, Crown, Sparkles, X } from 'lucide-react';

interface ProModalProps {
  isOpen: boolean;
  isPro: boolean;
  remainingFree: number;
  onClose: () => void;
  onToggleProDemo: () => void;
}

const BENEFITS = [
  'Sınırsız kişiselleştirilmiş 5 sayfalık uyku masalı',
  'Oluşturulan tüm masalları sınırsız arşivleme',
  'A5 yazdırılabilir PDF kitapçık olarak indirme',
  'Gelişmiş doğal sesli anlatım desteği (yakında ElevenLabs)',
];

export const ProModal: React.FC<ProModalProps> = ({
  isOpen,
  isPro,
  remainingFree,
  onClose,
  onToggleProDemo,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#060916]/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border border-[#F6C453]/30 bg-gradient-to-b from-[#17214A] to-[#0E142D] p-6 shadow-2xl shadow-black/60">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-[#B8BBD0] transition hover:bg-white/10 hover:text-white"
          aria-label="Kapat"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#F6C453]/40 bg-[#F6C453]/20 text-[#F6C453]">
          <Crown className="h-6 w-6" />
        </div>

        <h2 className="font-story text-2xl font-bold text-[#FFF9E6]">
          YıldızMasal <span className="text-[#F6C453]">Pro</span>
        </h2>
        <p className="mt-1 text-sm text-[#B8BBD0]">
          {isPro
            ? 'Pro aboneliğiniz şu anda aktif (test önizlemesi).'
            : remainingFree === 0
            ? 'İlk 2 ücretsiz masal hakkınızı kullandınız. Sınırsız masal için Pro’ya geçebilirsiniz.'
            : `Kalan ücretsiz hakkınız: ${remainingFree}. Her gece yeni bir masal için sınırsız erişim.`}
        </p>

        <div className="my-5 rounded-2xl border border-white/10 bg-[#0B1026]/70 p-4">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-3xl font-extrabold text-[#FFF9E6]">99 TL</span>
              <span className="ml-1 text-xs text-[#B8BBD0]">/ ay</span>
            </div>
            <span className="rounded-full bg-[#F6C453]/15 px-2.5 py-1 text-[11px] font-bold text-[#FFE6A3]">
              Yurt dışı: $4.99 / ay
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#9BA1BC]">
            Shopier veya Lemon Squeezy ile güvenli abonelik · İstediğiniz an iptal
          </p>
        </div>

        <ul className="mb-6 space-y-2.5">
          {BENEFITS.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-[#E7E9F4]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7BD8A5]/20 text-[#7BD8A5]">
                <Check className="h-3 w-3" />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-2.5">
          <button
            onClick={onToggleProDemo}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F6C453] to-[#FFD97D] px-5 py-3.5 text-sm font-extrabold text-[#0B1026] transition hover:brightness-105"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isPro ? 'Ücretsiz Moda Dön (Test)' : 'Pro Modu Önizle (Ücretsiz Test)'}</span>
          </button>
          <p className="text-center text-[11px] text-[#8E95B3]">
            Gerçek ödeme bağlantısını canlıya alırken Shopier / Lemon Squeezy linkiniz buraya bağlanır.
          </p>
        </div>
      </div>
    </div>
  );
};
