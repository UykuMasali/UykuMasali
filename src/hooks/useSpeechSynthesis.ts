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

const API_BASE_URL = Capacitor.isNativePlatform()
  ? 'https://uyku-masali.vercel.app'
  : '';

// Web / Masaüstü (Edge, Chrome, Safari) yedek ses eşleştirmesi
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

function preprocessTextForTurkishTts(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[*_#`~[\]()]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”"]/g, '')
    .replace(/\s*'\s*/g, "'")
    .replace(/\b(10|[0-9])\b/g, (match) => TR_NUMBER_WORDS[match] || match)
    .replace(/\.{2,}/g, ', ')
    .replace(/[—–·•]/g, ', ')
    .replace(/;/g, ',')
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
  if (trVoices.length === 0) return { voice: null, matchedGender: false };

  if (gender === 'female') {
    const exact = trVoices.find((v) => WEB_FEMALE_HINT.test(v.name) && !WEB_MALE_HINT.test(v.name));
    if (exact) return { voice: exact, matchedGender: true };
    const nonMale = trVoices.find((v) => !WEB_MALE_HINT.test(v.name));
    if (nonMale) return { voice: nonMale, matchedGender: false };
    return { voice: trVoices[0], matchedGender: false };
  }

  const exact = trVoices.find((v) => WEB_MALE_HINT.test(v.name) && !WEB_FEMALE_HINT.test(v.name));
  if (exact) return { voice: exact, matchedGender: true };
  const nonFemale = trVoices.find((v) => !WEB_FEMALE_HINT.test(v.name));
  if (nonFemale) return { voice: nonFemale, matchedGender: false };
  return { voice: trVoices[0], matchedGender: false };
}

function pickNativeVoice(
  voices: Array<{ voiceURI?: string; name?: string; lang?: string }>,
  gender: NarratorGender
): { index?: number; label: string } {
  const trEntries = voices
    .map((v, index) => ({ v, index, label: `${v.name || ''} ${v.voiceURI || ''}`.trim() }))
    .filter(({ v }) => (v.lang || '').toLowerCase().startsWith('tr'));

  if (trEntries.length === 0) return { index: undefined, label: 'Varsayılan Türkçe' };
  if (trEntries.length === 1) return { index: trEntries[0].index, label: trEntries[0].label };

  const sorted = [...trEntries].sort((a, b) => a.label.localeCompare(b.label));
  const chosen = gender === 'female' ? sorted[0] : sorted[sorted.length - 1];
  return { index: chosen.index, label: chosen.label };
}

// Aynı sayfayı tekrar okurken ElevenLabs kredisi harcamamak için oturum içi bellek önbelleği
const audioUrlCache = new Map<string, string>();

export function useSpeechSynthesis() {
  const isNative = Capacitor.isNativePlatform();
  const [isSupported, setIsSupported] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const nativeVoicesRef = useRef<Array<{ voiceURI?: string; name?: string; lang?: string }>>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionIdRef = useRef(0);

  useEffect(() => {
    setIsSupported(true);

    if (isNative) {
      TextToSpeech.getSupportedVoices()
        .then((res) => {
          nativeVoicesRef.current = res?.voices || [];
        })
        .catch(() => {
          nativeVoicesRef.current = [];
        });
      return () => {
        sessionIdRef.current += 1;
        audioRef.current?.pause();
        TextToSpeech.stop().catch(() => {});
      };
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
      loadVoices();
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
        audioRef.current?.pause();
        window.speechSynthesis.cancel();
      };
    }
  }, [isNative]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    utteranceRef.current = null;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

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

  const speakWithFallback = useCallback(
    (text: string, gender: NarratorGender, baseRate: number, sessionId: number, onEnd?: () => void) => {
      if (sessionIdRef.current !== sessionId) return;

      if (isNative) {
        TextToSpeech.stop()
          .catch(() => {})
          .finally(() => {
            if (sessionIdRef.current !== sessionId) return;
            const { index: voiceIndex, label } = pickNativeVoice(nativeVoicesRef.current, gender);
            setActiveVoiceLabel(`${label} (Yedek)`);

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
                  onEnd?.();
                }
              })
              .catch(() => {
                if (sessionIdRef.current === sessionId) setIsSpeaking(false);
              });
          });
        return;
      }

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(false);
        return;
      }

      window.speechSynthesis.cancel();
      const availableVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const { voice, matchedGender } = pickWebVoiceForGender(availableVoices, gender);
      setActiveVoiceLabel(`${voice?.name || 'Varsayılan Türkçe'} (Yedek)`);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'tr-TR';
      if (voice) utterance.voice = voice;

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
          onEnd?.();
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

  const speak = useCallback(
    (rawText: string, options: UseSpeechOptions = {}) => {
      const text = preprocessTextForTurkishTts(rawText);
      const gender: NarratorGender = options.gender ?? 'female';
      const baseRate = Math.max(0.86, Math.min(1.05, options.rate ?? 0.92));

      stop();
      const sessionId = ++sessionIdRef.current;

      const cacheKey = `${gender}::${baseRate.toFixed(2)}::${text}`;

      const playAudioUrl = (url: string) => {
        if (sessionIdRef.current !== sessionId) return;
        const audio = new Audio(url);
        // Hız ayarı doğrudan ElevenLabs'ta doğal olarak uygulandığı için ses bozulmasını önleriz
        audio.playbackRate = 1.0;
        audioRef.current = audio;

        setActiveVoiceLabel(
          gender === 'female' ? 'ElevenLabs (Sarah · Türkçe)' : 'ElevenLabs (George · Türkçe)'
        );
        setIsSpeaking(true);

        audio.onended = () => {
          if (sessionIdRef.current === sessionId) {
            audioRef.current = null;
            setIsSpeaking(false);
            options.onEnd?.();
          }
        };

        audio.onerror = () => {
          if (sessionIdRef.current === sessionId) {
            audioRef.current = null;
            speakWithFallback(text, gender, baseRate, sessionId, options.onEnd);
          }
        };

        audio.play().catch(() => {
          if (sessionIdRef.current === sessionId) {
            audioRef.current = null;
            speakWithFallback(text, gender, baseRate, sessionId, options.onEnd);
          }
        });
      };

      // Önbellekte varsa anında çal (kredi harcamaz!)
      const cached = audioUrlCache.get(cacheKey);
      if (cached) {
        playAudioUrl(cached);
        return;
      }

      // 1) Öncelik: ElevenLabs stüdyo kalitesinde Türkçe seslendirme (/api/speak)
      setActiveVoiceLabel('ElevenLabs hazırlanıyor...');
      setIsSpeaking(true);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 16000);

      fetch(`${API_BASE_URL}/api/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ text, gender, rate: baseRate }),
      })
        .then(async (res) => {
          window.clearTimeout(timeoutId);
          if (sessionIdRef.current !== sessionId) return;
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          audioUrlCache.set(cacheKey, url);
          playAudioUrl(url);
        })
        .catch(() => {
          window.clearTimeout(timeoutId);
          if (sessionIdRef.current !== sessionId) return;
          speakWithFallback(text, gender, baseRate, sessionId, options.onEnd);
        });
    },
    [stop, speakWithFallback]
  );

  return { isSupported, isSpeaking, activeVoiceLabel, speak, stop };
}
