// Tamamen bağımsız (self-contained) Vercel Serverless Function.
// ElevenLabs API anahtarını sunucuda gizli tutar ve Web + Android APK'ya MP3 ses döndürür.

function setCors(res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function cleanTextForSpeech(raw: string): string {
  return String(raw || '')
    .normalize('NFC')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[*_#`~[\]()]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);
}

// ElevenLabs ücretsiz planda API üzerinden kesin çalışan çok dilli (Türkçe destekli) yerleşik sesler
const DEFAULT_FEMALE_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL'; // Sarah (sıcak kadın anlatıcı)
const DEFAULT_MALE_VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb'; // George (sıcak erkek anlatıcı)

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

    if (!text) {
      return res.status(400).json({ error: 'Seslendirilecek metin boş.' });
    }

    // Ücretli library voice (402) hatası verirse otomatik olarak ücretsiz çok dilli yerleşik sese geç
    const candidateVoices =
      gender === 'male'
        ? [configuredMaleVoiceId, DEFAULT_MALE_VOICE_ID].filter(Boolean)
        : [configuredFemaleVoiceId, DEFAULT_FEMALE_VOICE_ID].filter(Boolean);

    const uniqueVoices = [...new Set(candidateVoices)];
    let lastStatus = 502;
    let lastError = 'ElevenLabs yanıt vermedi.';

    for (const voiceId of uniqueVoices) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000);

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
          body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.56,
              similarity_boost: 0.82,
              style: 0.25,
              use_speaker_boost: true,
            },
          }),
        }
      ).finally(() => clearTimeout(timeoutId));

      if (ttsRes.ok) {
        const arrayBuffer = await ttsRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('X-Voice-Id', voiceId);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.status(200).send(buffer);
      }

      const errText = await ttsRes.text();
      lastStatus = ttsRes.status === 401 ? 401 : 502;
      lastError = `ElevenLabs (${ttsRes.status}, ${voiceId}): ${errText.slice(0, 160)}`;

      // Sadece kütüphane sesi ücretli (402) veya bulunamadı (404) ise sonraki yerleşik sesi dene
      if (ttsRes.status === 402 || ttsRes.status === 404) {
        continue;
      }
      break;
    }

    return res.status(lastStatus).json({ error: lastError });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Seslendirme oluşturulurken sunucu hatası oluştu.',
    });
  }
}
