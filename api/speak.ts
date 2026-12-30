// Tamamen bağımsız (self-contained) Vercel Serverless Function.
// ElevenLabs API anahtarını sunucuda gizli tutar ve doğal, TDK uyumlu Türkçe MP3 döndürür.

function setCors(res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

const TR_NUMBERS: Record<number, string> = {
  0: 'sıfır',
  1: 'bir',
  2: 'iki',
  3: 'üç',
  4: 'dört',
  5: 'beş',
  6: 'altı',
  7: 'yedi',
  8: 'sekiz',
  9: 'dokuz',
  10: 'on',
  11: 'on bir',
  12: 'on iki',
  13: 'on üç',
  14: 'on dört',
  15: 'on beş',
  16: 'on altı',
  17: 'on yedi',
  18: 'on sekiz',
  19: 'on dokuz',
  20: 'yirmi',
};

/**
 * ElevenLabs'ın Türkçe kelimeleri ve ekleri kusursuz, doğal vurguyla okuması için metni hazırlar.
 */
function cleanTextForSpeech(raw: string): string {
  return String(raw || '')
    .normalize('NFC')
    // Emoji ve markdown işaretlerini temizle
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[*_#`~[\]()]/g, '')
    // Kıvrık kesme işaretlerini ve tırnakları düzleştir (ör. "Ela’nın" duraksamasını önler)
    .replace(/[’‘]/g, "'")
    .replace(/[“”"]/g, '')
    .replace(/\s*'\s*/g, "'")
    // 0-20 arası tekil sayıları doğal Türkçe okunuşlarına çevir
    .replace(/\b(20|1[0-9]|[0-9])\b/g, (m) => {
      const n = Number(m);
      return Number.isInteger(n) && n in TR_NUMBERS ? TR_NUMBERS[n] : m;
    })
    // Üç nokta ve çizgileri doğal nefes duraklamalarına çevir
    .replace(/\.{2,}/g, '. ')
    .replace(/[—–·•]/g, ', ')
    .replace(/;/g, ',')
    // Noktalama öncesi/sonrası boşlukları TDK'ya uygun düzenle
    .replace(/\s+([,.!?:])/g, '$1')
    .replace(/([,.!?:])(?=[^\s0-9'])/g, '$1 ')
    .replace(/,\s*,+/g, ', ')
    .replace(/\.\s*\.+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);
}

// ElevenLabs ücretsiz planda API üzerinden çalışan çok dilli (Türkçe destekli) yerleşik sesler
const DEFAULT_FEMALE_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah (sıcak kadın anlatıcı)
const DEFAULT_MALE_VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb'; // George (sıcak erkek anlatıcı)

// Türkçe telaffuz ve doğal vurgu sırasıyla modeller:
// eleven_turbo_v2_5 ve eleven_flash_v2_5 doğrudan `language_code: "tr"` destekler!
const MODEL_CANDIDATES: Array<{ id: string; supportsLanguageCode: boolean }> = [
  { id: 'eleven_turbo_v2_5', supportsLanguageCode: true },
  { id: 'eleven_flash_v2_5', supportsLanguageCode: true },
  { id: 'eleven_multilingual_v2', supportsLanguageCode: false },
];

export default async function handler(req: any, res: any) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Sadece POST istekleri desteklenir.' });
  }

  const apiKey = (process.env.ELEVENLABS_API_KEY || '').trim();
  const configuredFemaleVoiceId = (process.env.ELEVENLABS_VOICE_ID || '').trim();
  const configuredMaleVoiceId = (process.env.ELEVENLABS_MALE_VOICE_ID || '').trim();

  if (!apiKey) {
    return res.status(503).json({
      error: 'ELEVENLABS_API_KEY Vercel üzerinde tanımlı değil.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const text = cleanTextForSpeech(body?.text || '');
    const gender = body?.gender === 'male' ? 'male' : 'female';
    const rawRate = Number(body?.rate);
    // Doğal ve net Türkçe hız: ElevenLabs içinde pitch bozmadan yumuşak yavaşlatma
    const speed = Number.isFinite(rawRate) ? Math.max(0.82, Math.min(1.05, rawRate)) : 0.92;

    if (!text) {
      return res.status(400).json({ error: 'Seslendirilecek metin boş.' });
    }

    const candidateVoices =
      gender === 'male'
        ? [configuredMaleVoiceId, DEFAULT_MALE_VOICE_ID].filter(Boolean)
        : [configuredFemaleVoiceId, DEFAULT_FEMALE_VOICE_ID].filter(Boolean);

    const uniqueVoices = [...new Set(candidateVoices)];
    let lastStatus = 502;
    let lastError = 'ElevenLabs yanıt vermedi.';

    for (const voiceId of uniqueVoices) {
      for (const modelCfg of MODEL_CANDIDATES) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 16000);

        const payload: Record<string, any> = {
          text,
          model_id: modelCfg.id,
          voice_settings: {
            stability: 0.68,
            similarity_boost: 0.85,
            style: 0.12,
            speed,
            use_speaker_boost: true,
          },
        };

        if (modelCfg.supportsLanguageCode) {
          payload.language_code = 'tr';
        }

        const ttsRes = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'audio/mpeg',
              'xi-api-key': apiKey,
            },
            signal: controller.signal,
            body: JSON.stringify(payload),
          }
        ).finally(() => clearTimeout(timeoutId));

        if (ttsRes.ok) {
          const arrayBuffer = await ttsRes.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);

          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('X-Voice-Id', voiceId);
          res.setHeader('X-TTS-Model', modelCfg.id);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          return res.status(200).send(buffer);
        }

        const errText = await ttsRes.text();
        lastStatus = ttsRes.status === 401 ? 401 : 502;
        lastError = `ElevenLabs (${ttsRes.status}, ${voiceId}, ${modelCfg.id}): ${errText.slice(0, 140)}`;

        // 402 (ücretli kütüphane sesi) veya 404 (ses bulunamadı) ise sonraki sese geç
        if (ttsRes.status === 402 || ttsRes.status === 404) {
          break;
        }
        // Model parametresi desteklenmiyorsa sıradaki modeli dene
        continue;
      }
    }

    return res.status(lastStatus).json({ error: lastError });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Seslendirme oluşturulurken sunucu hatası oluştu.',
    });
  }
}
