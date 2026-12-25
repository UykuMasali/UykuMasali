// Vercel Serverless Function — Gemini API anahtarını sunucuda güvenle saklar.
import { buildStoryPrompt, parseAndValidateStoryJson } from '../src/services/storyPrompts';
import type { StoryInput } from '../src/types/story';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Sadece POST istekleri desteklenir.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY tanımlı değil. Demo modu kullanılabilir.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const input: StoryInput = {
      cocukAdi: String(body?.cocukAdi || '').trim().slice(0, 40),
      yas: Math.min(8, Math.max(3, Number(body?.yas) || 5)),
      gununOlayi: String(body?.gununOlayi || '').trim().slice(0, 240),
      tema: ['uzay', 'orman', 'deniz', 'bulut'].includes(body?.tema) ? body.tema : 'uzay',
    };

    if (!input.cocukAdi || !input.gununOlayi) {
      return res.status(400).json({ error: 'Çocuğun adı ve günün olayı zorunludur.' });
    }

    const prompt = buildStoryPrompt(input);

    const geminiRes = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.95,
          topP: 0.95,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_LOW_AND_ABOVE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_LOW_AND_ABOVE' },
        ],
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(502).json({ error: `Gemini API hatası: ${errText.slice(0, 200)}` });
    }

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return res.status(502).json({ error: 'Gemini boş yanıt döndürdü.' });
    }

    const story = parseAndValidateStoryJson(rawText);
    return res.status(200).json({ story });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Beklenmeyen sunucu hatası.' });
  }
}
