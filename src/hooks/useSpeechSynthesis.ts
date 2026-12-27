import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { NarratorGender } from '../types/story';

interface UseSpeechOptions {
  rate?: number;
  pitch?: number;
  gender?: NarratorGender;
  onEnd?: () => void;
}

// Web / Masaüstü (Edge, Chrome, Safari) ses eşleştirmesi
// DİKKAT: "natural" kelimesi "Microsoft Ahmet Online (Natural)" gibi erkek seslerde de geçtiği için buraya konmamalıdır!
const WEB_FEMALE_HINT = /yelda|emel|filiz|ayla|zeynep|defne|seda|helin|google\s*türkçe|female|woman|kadın/i;
const WEB_MALE_HINT = /ahmet|tolga|kerem|murat|burak|mehmet|cem|can|male|man|erkek/i;

const TR_NUMBER_WORDS: Record<string, string> = {
  '0': 'sıfır',
  '1': 'bir',
  '2': 'iki',
  '3': 'üç',
  '4': 'dört',
  '5': 'beş',
  '6': 'altı',
  '7': 'yedi',
  '8': 'sekiz',
  '9': 'dokuz',
  '10': 'on',
};

/**
 * Türkçe TTS motorlarının daha net, anlaşılır ve doğru telaffuz etmesi için metni temizler.
 * - Unicode NFC normalizasyonu yapar (ç, ğ, ı, İ, ö, ş, ü harflerinin bölünmesini önler)
 * - Kıvrık kesme işaretlerini düzleştirir (ör. "Ela’nın" duraksamasını çözer)
 * - Tek haneli sayıları Türkçe okunuşuna çevirir
 * - Noktalama ve boşlukları doğal nefes duraklamalarına göre düzenler
 */
function preprocessTextForTurkishTts(raw: string): string {
  return raw
    .normalize('NFC')
    // Emojileri ve markdown/özel işaretleri kaldır
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[*_#`~[\]()]/g, '')
    // Kıvrık kesme/tırnak işaretlerini düzleştir
    .replace(/[’‘]/g, "'")
    .replace(/[“”"]/g, '')
    // Kesme işareti etrafındaki hatalı boşlukları kaldır
    .replace(/\s*'\s*/g, "'")
    // Tek başına duran sayıları (0-10) Türkçe okunuşuna çevir
    .replace(/\b(10|[0-9])\b/g, (match) => TR_NUMBER_WORDS[match] || match)
    // Üç nokta ve ayraçları doğal nefes duraklamasına çevir
    .replace(/\.{2,}/g, ', ')
    .replace(/[—–·•]/g, ', ')
    .replace(/;/g, ',')
    // Noktalama öncesi/sonrası boşlukları TDK'ya uygun düzelt
    .replace(/\s+([,.!?:])/g, '$1')
    .replace(/([,.!?:])(?=[^\s0-9'])/g, '$1 ')
    .replace(/,\s*,+/g, ', ')
    .replace(/\.\s*\.+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickWebVoiceForGender(
  voices: SpeechSynthesisVoice[],
  gender: NarratorGender
): { voice: SpeechSynthesisVoice | null; matchedGender: boolean } {
  const trVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
  if (trVoices.length === 0) {
    return { voice: null, matchedGender: false };
  }

  if (gender === 'female') {
    const exact = trVoices.find(
      (v) => WEB_FEMALE_HINT.test(v.name) && !WEB_MALE_HINT.test(v.name)
    );
    if (exact) return { voice: exact, matchedGender: true };

    const nonMale = trVoices.find((v) => !WEB_MALE_HINT.test(v.name));
    if (nonMale) return { voice: nonMale, matchedGender: false };

    return { voice: trVoices[0], matchedGender: false };
  }

  const exact = trVoices.find(
    (v) => WEB_MALE_HINT.test(v.name) && !WEB_FEMALE_HINT.test(v.name)
  );
  if (exact) return { voice: exact, matchedGender: true };

  const nonFemale = trVoices.find((v) => !WEB_FEMALE_HINT.test(v.name));
  if (nonFemale) return { voice: nonFemale, matchedGender: false };

  return { voice: trVoices[0], matchedGender: false };
}

/**
 * Android TTS (Google Speech Services) için kadın/erkek ses seçimi:
 * Önceki denemelerde gerçek cihazda sesler ters duyulduğu için her iki cinsiyete
 * belirgin ve doğru perde (pitch) ile ayrı ses indeksleri atanır.
 */
function pickNativeVoice(
  voices: Array<{ voiceURI?: string; name?: string; lang?: string }>,
  gender: NarratorGender
): { index?: number; label: string; matchedGender: boolean } {
  const trEntries = voices
    .map((v, index) => ({ v, index, label: `${v.name || ''} ${v.voiceURI || ''}`.trim() }))
    .filter(({ v }) => (v.lang || '').toLowerCase().startsWith('tr'));

  if (trEntries.length === 0) {
    return { index: undefined, label: 'Varsayılan Türkçe', matchedGender: false };
  }

  // Tek bir Türkçe ses varsa onu seçip pitch ile net kadın-erkek ayrımı yap
  if (trEntries.length === 1) {
    return { index: trEntries[0].index, label: trEntries[0].label, matchedGender: false };
  }

  // Yerel (offline) veya yüksek kaliteli sesleri koruyarak deterministik sırala
  const sorted = [...trEntries].sort((a, b) => a.label.localeCompare(b.label));

  // Gerçek cihaz testinde ters geldiği için kadın = sorted[0], erkek = sorted[sorted.length - 1] olarak eşleştirildi
  const chosen = gender === 'female' ? sorted[0] : sorted[sorted.length - 1];
  return {
    index: chosen.index,
    label: chosen.label,
    matchedGender: true,
  };
}

export function useSpeechSynthesis() {
  const isNative = Capacitor.isNativePlatform();
  const [isSupported, setIsSupported] = useState(isNative);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const nativeVoicesRef = useRef<Array<{ voiceURI?: string; name?: string; lang?: string }>>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const sessionIdRef = useRef(0);

  useEffect(() => {
    if (isNative) {
      setIsSupported(true);
      TextToSpeech.getSupportedVoices()
        .then((res) => {
          nativeVoicesRef.current = res?.voices || [];
        })
        .catch(() => {
          nativeVoicesRef.current = [];
        });
      return () => {
        sessionIdRef.current += 1;
        TextToSpeech.stop().catch(() => {});
      };
    }

    const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setIsSupported(supported);
    if (!supported) return;

    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isNative]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    utteranceRef.current = null;

    if (isNative) {
      TextToSpeech.stop().catch(() => {});
      setIsSpeaking(false);
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [isNative]);

  const speak = useCallback(
    (rawText: string, options: UseSpeechOptions = {}) => {
      const text = preprocessTextForTurkishTts(rawText);
      const gender: NarratorGender = options.gender ?? 'female';
      // Daha net ve tane tane Türkçe telaffuz için ideal hız aralığı
      const baseRate = Math.max(0.86, Math.min(1.05, options.rate ?? 0.92));
      const sessionId = ++sessionIdRef.current;

      // 1) Android / iOS APK: Yerel (native) Text-to-Speech motoru
      if (isNative) {
        TextToSpeech.stop()
          .catch(() => {})
          .finally(() => {
            if (sessionIdRef.current !== sessionId) return;

            const { index: voiceIndex, label } = pickNativeVoice(
              nativeVoicesRef.current,
              gender
            );
            setActiveVoiceLabel(label);

            // Doğal kadın / erkek perde dengesi
            const pitch = gender === 'female' ? 1.08 : 0.88;
            const rate = gender === 'female' ? baseRate : Math.max(0.78, baseRate - 0.03);

            setIsSpeaking(true);

            TextToSpeech.speak({
              text,
              lang: 'tr-TR',
              rate,
              pitch,
              volume: 1.0,
              category: 'playback',
              ...(voiceIndex !== undefined ? { voice: voiceIndex } : {}),
            })
              .then(() => {
                if (sessionIdRef.current === sessionId) {
                  setIsSpeaking(false);
                  options.onEnd?.();
                }
              })
              .catch(() => {
                if (sessionIdRef.current === sessionId) {
                  setIsSpeaking(false);
                }
              });
          });
        return;
      }

      // 2) Web / PWA: Tarayıcı Web Speech API
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const availableVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const { voice, matchedGender } = pickWebVoiceForGender(availableVoices, gender);
      setActiveVoiceLabel(voice?.name || 'Varsayılan Türkçe');

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';

      if (voice) {
        utterance.voice = voice;
      }

      if (gender === 'male') {
        utterance.pitch = matchedGender ? 0.9 : 0.74;
        utterance.rate = Math.max(0.76, baseRate - (matchedGender ? 0 : 0.03));
      } else {
        utterance.pitch = matchedGender ? 1.04 : 1.2;
        utterance.rate = baseRate;
      }

      utterance.onstart = () => {
        if (utteranceRef.current === utterance && sessionIdRef.current === sessionId) {
          setIsSpeaking(true);
        }
      };

      utterance.onend = () => {
        if (utteranceRef.current === utterance && sessionIdRef.current === sessionId) {
          setIsSpeaking(false);
          utteranceRef.current = null;
          options.onEnd?.();
        }
      };

      utterance.onerror = () => {
        if (utteranceRef.current === utterance && sessionIdRef.current === sessionId) {
          setIsSpeaking(false);
          utteranceRef.current = null;
        }
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isNative, voices]
  );

  return { isSupported, isSpeaking, activeVoiceLabel, speak, stop };
}
