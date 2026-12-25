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

// Android APK (Google TTS tr-TR) ses eşleştirmesi — cihazda kadın/erkek ters geldiği için tersine çevrildi
const NATIVE_FEMALE_HINT = /yelda|emel|filiz|ayla|zeynep|defne|seda|helin|female|woman|kadın|tr-tr-x-tmc|tr-tr-x-tma|tr-tr-x-mfm/i;
const NATIVE_MALE_HINT = /ahmet|tolga|kerem|murat|burak|mehmet|cem|can|male|man|erkek|tr-tr-x-tpf|tr-tr-x-ama/i;

function pickWebVoiceForGender(
  voices: SpeechSynthesisVoice[],
  gender: NarratorGender
): { voice: SpeechSynthesisVoice | null; matchedGender: boolean } {
  const trVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
  if (trVoices.length === 0) {
    return { voice: null, matchedGender: false };
  }

  if (gender === 'female') {
    // Önce erkek olmayan ve kadın ipucu taşıyan gerçek bir kadın sesi bul (Emel, Yelda, Filiz, Google Türkçe...)
    const exact = trVoices.find(
      (v) => WEB_FEMALE_HINT.test(v.name) && !WEB_MALE_HINT.test(v.name)
    );
    if (exact) return { voice: exact, matchedGender: true };

    const nonMale = trVoices.find((v) => !WEB_MALE_HINT.test(v.name));
    if (nonMale) return { voice: nonMale, matchedGender: false };

    return { voice: trVoices[0], matchedGender: false };
  }

  // Male
  const exact = trVoices.find(
    (v) => WEB_MALE_HINT.test(v.name) && !WEB_FEMALE_HINT.test(v.name)
  );
  if (exact) return { voice: exact, matchedGender: true };

  const nonFemale = trVoices.find((v) => !WEB_FEMALE_HINT.test(v.name));
  if (nonFemale) return { voice: nonFemale, matchedGender: false };

  return { voice: trVoices[0], matchedGender: false };
}

function pickNativeVoiceIndex(
  voices: Array<{ voiceURI?: string; name?: string; lang?: string }>,
  gender: NarratorGender
): { index?: number; matchedGender: boolean } {
  const trEntries = voices
    .map((v, index) => ({ v, index }))
    .filter(({ v }) => (v.lang || '').toLowerCase().startsWith('tr'));

  if (trEntries.length === 0) {
    return { index: undefined, matchedGender: false };
  }

  if (gender === 'female') {
    const exact = trEntries.find(({ v }) => {
      const label = `${v.name || ''} ${v.voiceURI || ''}`;
      return NATIVE_FEMALE_HINT.test(label) && !NATIVE_MALE_HINT.test(label);
    });
    if (exact) return { index: exact.index, matchedGender: true };

    const nonMale = trEntries.find(({ v }) => !NATIVE_MALE_HINT.test(`${v.name || ''} ${v.voiceURI || ''}`));
    if (nonMale) return { index: nonMale.index, matchedGender: false };

    return { index: trEntries[0].index, matchedGender: false };
  }

  const exact = trEntries.find(({ v }) => {
    const label = `${v.name || ''} ${v.voiceURI || ''}`;
    return NATIVE_MALE_HINT.test(label) && !NATIVE_FEMALE_HINT.test(label);
  });
  if (exact) return { index: exact.index, matchedGender: true };

  const nonFemale = trEntries.find(({ v }) => !NATIVE_FEMALE_HINT.test(`${v.name || ''} ${v.voiceURI || ''}`));
  if (nonFemale) return { index: nonFemale.index, matchedGender: false };

  return { index: trEntries[0].index, matchedGender: false };
}

export function useSpeechSynthesis() {
  const isNative = Capacitor.isNativePlatform();
  const [isSupported, setIsSupported] = useState(isNative);
  const [isSpeaking, setIsSpeaking] = useState(false);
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
    (text: string, options: UseSpeechOptions = {}) => {
      const gender: NarratorGender = options.gender ?? 'female';
      const baseRate = options.rate ?? 0.85;
      const sessionId = ++sessionIdRef.current;

      // 1) Android / iOS APK: Yerel (native) Text-to-Speech motoru
      if (isNative) {
        TextToSpeech.stop()
          .catch(() => {})
          .finally(() => {
            if (sessionIdRef.current !== sessionId) return;

            const { index: voiceIndex, matchedGender } = pickNativeVoiceIndex(
              nativeVoicesRef.current,
              gender
            );

            // Cihazda sadece karşı cins ses varsa perde ayarıyla net ayrım yap
            const pitch =
              gender === 'male'
                ? matchedGender
                  ? 0.9
                  : 0.72
                : matchedGender
                ? 1.02
                : 1.24;

            const rate =
              gender === 'male'
                ? Math.max(0.65, baseRate - (matchedGender ? 0 : 0.03))
                : baseRate;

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

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';

      if (voice) {
        utterance.voice = voice;
      }

      // Cihazda sadece erkek ses (ör. Microsoft Tolga/Ahmet) varsa kadın modunda daha ince/sıcak perde uygula
      if (gender === 'male') {
        utterance.pitch = matchedGender ? 0.9 : 0.74;
        utterance.rate = Math.max(0.65, baseRate - (matchedGender ? 0 : 0.03));
      } else {
        utterance.pitch = matchedGender ? 1.02 : 1.24;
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

  return { isSupported, isSpeaking, speak, stop };
}
