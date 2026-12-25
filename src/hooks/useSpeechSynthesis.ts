import { useCallback, useEffect, useRef, useState } from 'react';
import { NarratorGender } from '../types/story';

interface UseSpeechOptions {
  rate?: number;
  pitch?: number;
  gender?: NarratorGender;
  onEnd?: () => void;
}

const FEMALE_HINT = /yelda|emel|filiz|ayla|zeynep|defne|seda|helin|natural|female|woman|kadın/i;
const MALE_HINT = /ahmet|tolga|kerem|murat|burak|mehmet|cem|can|male|man|erkek/i;

function pickVoiceForGender(
  voices: SpeechSynthesisVoice[],
  gender: NarratorGender
): { voice: SpeechSynthesisVoice | null; matchedGender: boolean } {
  const trVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
  if (trVoices.length === 0) {
    return { voice: null, matchedGender: false };
  }

  if (gender === 'female') {
    const exact = trVoices.find((v) => FEMALE_HINT.test(v.name));
    if (exact) return { voice: exact, matchedGender: true };
    const nonMale = trVoices.find((v) => !MALE_HINT.test(v.name));
    if (nonMale) return { voice: nonMale, matchedGender: false };
    return { voice: trVoices[0], matchedGender: false };
  }

  const exact = trVoices.find((v) => MALE_HINT.test(v.name));
  if (exact) return { voice: exact, matchedGender: true };
  const nonFemale = trVoices.find((v) => !FEMALE_HINT.test(v.name));
  if (nonFemale) return { voice: nonFemale, matchedGender: false };
  return { voice: trVoices[0], matchedGender: false };
}

export function useSpeechSynthesis() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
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
  }, []);

  const stop = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    utteranceRef.current = null;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, options: UseSpeechOptions = {}) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const gender: NarratorGender = options.gender ?? 'female';
      const availableVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const { voice, matchedGender } = pickVoiceForGender(availableVoices, gender);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';

      if (voice) {
        utterance.voice = voice;
      }

      // Seçilen cinsiyete özel ses yoksa perde/ton ayarıyla belirgin kadın-erkek farkı oluştur
      const baseRate = options.rate ?? 0.85;
      if (gender === 'male') {
        utterance.pitch = matchedGender ? 0.92 : 0.72;
        utterance.rate = Math.max(0.65, baseRate - (matchedGender ? 0 : 0.03));
      } else {
        utterance.pitch = matchedGender ? 1.02 : 1.08;
        utterance.rate = baseRate;
      }

      utterance.onstart = () => {
        if (utteranceRef.current === utterance) {
          setIsSpeaking(true);
        }
      };

      utterance.onend = () => {
        if (utteranceRef.current === utterance) {
          setIsSpeaking(false);
          utteranceRef.current = null;
          options.onEnd?.();
        }
      };

      utterance.onerror = () => {
        if (utteranceRef.current === utterance) {
          setIsSpeaking(false);
          utteranceRef.current = null;
        }
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [voices]
  );

  return { isSupported, isSpeaking, speak, stop };
}
