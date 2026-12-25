import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSpeechOptions {
  rate?: number;
  pitch?: number;
  onEnd?: () => void;
}

export function useSpeechSynthesis() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceName, setVoiceName] = useState<string>('');
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const preferredVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setIsSupported(supported);
    if (!supported) return;

    const pickTurkishVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const trVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('tr'));
      // Doğal / kadın sesi ipucu varsa önceliklendir
      const best =
        trVoices.find((v) => /natural|google|yelda|emel|filiz/i.test(v.name)) ||
        trVoices[0] ||
        null;
      preferredVoiceRef.current = best;
      setVoiceName(best ? best.name : '');
    };

    pickTurkishVoice();
    window.speechSynthesis.addEventListener('voiceschanged', pickTurkishVoice);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', pickTurkishVoice);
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

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';
      utterance.rate = options.rate ?? 0.85;
      utterance.pitch = options.pitch ?? 0.96;

      if (preferredVoiceRef.current) {
        utterance.voice = preferredVoiceRef.current;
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
    []
  );

  return { isSupported, isSpeaking, voiceName, speak, stop };
}
