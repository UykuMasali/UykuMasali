// Tamamen bağımsız (self-contained) Vercel Serverless Function.
// ../src import'ları ESM ortamında FUNCTION_INVOCATION_FAILED hatasına yol açtığı için
// prompt ve JSON doğrulama bu dosya içine alındı.

// En hızlı ve canlıda doğrulanan model ilk sırada
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash'];

const THEME_LABELS: Record<string, { label: string; shortDesc: string }> = {
  uzay: { label: 'Uzay', shortDesc: 'Yıldızlar ve uyuyan gezegenler' },
  orman: { label: 'Büyülü Orman', shortDesc: 'Ateşböcekleri ve fısıldayan ağaçlar' },
  deniz: { label: 'Deniz Altı', shortDesc: 'İnci mercanlar ve sakin dalgalar' },
  bulut: { label: 'Bulut Krallığı', shortDesc: 'Pamuk yastıklar ve ay ışığı' },
  dinozor: { label: 'Dinozor Vadisi', shortDesc: 'Nazik devler ve ılık vadiler' },
  sato: { label: 'Masal Şatosu', shortDesc: 'Fenerli kuleler ve yıldızlı avlular' },
  tren: { label: 'Rüya Treni', shortDesc: 'Altın vagonlar ve sakin dağlar' },
  ciftlik: { label: 'Çiftlikte Gece', shortDesc: 'Yumuşak koyunlar ve ılık yıldızlar' },
};

const CREATIVE_SEEDS = [
  'Yumuşak bir fener ışığı ve neşeli ama sakin bir yan karakter olsun.',
  'Gecenin rengini kadife moru ve sıcak altın sarısı gibi betimle.',
  'Masalda minik bir müzik sesi (rüzgar çanı, ninni veya dalga fısıltısı) yer alsın.',
  'Çocuğun günün olayına gönderme yapan küçük, sembolik bir hediye veya hatıra bulunsun.',
  'Yolculuk tamamen huzurlu, yavaş tempolu ve hayal gücü yüksek olsun.',
  'Hayvan veya doğa dostları birbirine fısıldayarak iyi geceler dilesin.',
  'Hikayede çocuğun yaşadığı olayı hatırlatan küçük, sevimli bir benzetme kullan.',
  'Ilık bir rüzgar veya yıldız yağmuru eşliğinde sakinleşen bir sahne kur.',
];

function getAgeGuidelines(yas: number): string {
  if (yas <= 4) {
    return [
      'Hedef yaş: 3-4 yaş (okul öncesi).',
      'Her sayfada 3-4 sıcak, kısa, ritmik ve somut cümle kur (olayı tek cümlede geçiştirme!).',
      'Yumuşak tekrarlar kullan (örneğin "pırıl pırıl", "mışıl mışıl", "yavaş yavaş").',
      'Soyut metaforlardan kaçın; günün olayını sevimli bir benzetme ve sıcak duygularla anlat.',
    ].join('\n');
  }
  if (yas <= 6) {
    return [
      'Hedef yaş: 5-6 yaş (anaokulu).',
      'Her sayfada 4-6 akıcı, betimleyici ve hayal gücünü besleyen cümle kur.',
      'Günün olayını yüzeysel geçme: çocuğun ne hissettiğini, neyi başardığını veya neyi merak ettiğini tema dünyası içindeki olaylarla adım adım işle.',
      'Diyaloglar sıcak, samimi ve gerçekçi olsun; tempo 4. sayfadan itibaren yavaşlasın.',
    ].join('\n');
  }
  return [
    'Hedef yaş: 7-8 yaş (ilkokul başlangıcı).',
    'Her sayfada 5-7 zengin, edebi ama akıcı, duygusal derinliği olan cümle kur.',
    'Çocuğun yaşadığı durumu (cesaret, paylaşma, hayal kırıklığı, yeni bir deneyim, gurur vb.) tema dünyasının içine örgülü gerçek bir hikaye akışıyla (giriş, karşılaşma, dönüm noktası, kabullenme, uyku) anlat.',
    '4. sayfadan itibaren uyku ritüeli hissi artsın, 5. sayfa huzurlu bir uykuya geçiş olsun.',
  ].join('\n');
}

function buildStoryPrompt(input: {
  cocukAdi: string;
  yas: number;
  gununOlayi: string;
  tema: string;
}): string {
  const theme = THEME_LABELS[input.tema] || THEME_LABELS.uzay;
  const randomSeed = CREATIVE_SEEDS[Math.floor(Math.random() * CREATIVE_SEEDS.length)];
  const uniqueCode = `${Date.now().toString(36)}-${Math.floor(Math.random() * 99999)}`;

  return `Sen çocuk gelişimi konusunda uzman, sevgi dolu ve usta bir Türkçe uyku masalı yazarısın.
Aşağıdaki bilgilere göre ÖNCEKİLERDEN TAMAMEN FARKLI, doyurucu, duygusal olarak derin ve sakinleştirici 5 sayfalık özgün bir masal yaz:

- Çocuğun Adı: ${input.cocukAdi}
- Yaşı: ${input.yas}
- Günün Olayı: ${input.gununOlayi}
- Tema: ${theme.label} (${theme.shortDesc})
- Özgünlük Notu: ${randomSeed} (Çeşitlilik kodu: ${uniqueCode})

ZORUNLU HİKAYE KURGUSU (Günün olayını asla tek cümleyle geçiştirme!):
Masalın TAMAMI doğrudan "${input.gununOlayi}" deneyimi etrafında ve ${theme.label} dünyası içinde gelişmelidir:
- Sayfa 1 (Giriş & Olayın Yankısı): ${input.cocukAdi} bugün yaşadığı "${input.gununOlayi}" olayının duygusunu ve detaylarını taşıyarak ${theme.label} dünyasına adım atar.
- Sayfa 2 (Temalı Karşılaşma): ${theme.label} dünyasından özgün ve nazik bir karakter/dost ortaya çıkar; o da bu duruma çok benzeyen küçük bir hikaye veya duygu taşır ve ${input.cocukAdi} ile samimi bir diyalog kurar.
- Sayfa 3 (Gelişme & Dönüm Noktası — Hikayenin Kalbi): ${input.gununOlayi} durumunu tema dünyasındaki somut, sıcak ve hayal gücü yüksek bir sahneyle derinleştir. Çocuk burada kendini güçlü, anlaşılmış, sevilen veya çözüm bulmuş hisseder.
- Sayfa 4 (Duygunun Yumuşaması & Rahatlama): Bugünkü olayın tüm heyecanı/zorluğu tatlı bir gurura ve huzura dönüşür; tema dünyasında yavaş bir nefes egzersizi ve sakinleşme başlar.
- Sayfa 5 (Huzurlu Uyku Finali): ${theme.label} dünyasındaki dostlar iyi geceler fısıldar; ${input.cocukAdi} bugünkü anısını kalbinde güzel bir hatıra olarak saklayıp sıcacık yatağında derin ve güvenli bir uykuya dalar.

Yaş Grubuna Özel Yazım Kuralları:
${getAgeGuidelines(input.yas)}

Güvenlik ve Uyku Kuralları:
1. Kesinlikle korku, şiddet, karanlık tehdit, canavar, kaybolma paniği veya yüksek tempolu gerilim OLMASIN.
2. Günün olayını eleştirmeden, çocuğun kendini güvende, anlaşılmış ve gururlu hissedeceği şekilde dönüştür.
3. 5. (son) sayfa mutlaka yavaş nefes alma, esneme, yumuşak yatak/yıldız ışığı ve huzurlu bir uyku sahnesiyle bitsin.
4. Dil ve Türkçe Gramer Kuralları (ÇOK ÖNEMLİ):
   - Sadece kusursuz, akıcı, doğal ve TDK kurallarına uygun TÜRKÇE kullan. Kesinlikle İngilizce veya yabancı kelime karıştırma (ör. "now", "ok" vb. ASLA kullanma).
   - İngilizceden çevrilmiş gibi duran yapay ifadelerden kaçın; sıcak ve doğal konuşulan Türkçe cümleler kur.
   - Özel isimlere gelen eklerde ünlü uyumuna, ünsüz yumuşamasına ve kaynaştırma harflerine (y, s, ş, n) kusursuz dikkat et (ör. "Ela'nın", "Ela'ya", "Mert'in", "Defne'yle", "Yusuf'un", "Ali'nin").
   - Sesli okumaya uygun noktalama kullan: uzun iç içe cümleler yerine kısa, nefes alınabilen cümleler yaz; virgül ve noktaları doğru yerleştir.
   - Sayıları seslendirmenin doğal okuması için yazıyla yaz (ör. "5 yaşındaki" yerine "beş yaşındaki", "3 kez" yerine "üç kez").
   - Metin içinde emoji, parantez veya yıldız (*) gibi işaretler kullanma.
5. Çıktıyı SADECE aşağıdaki JSON formatında ver, başka hiçbir açıklama ekleme:

{
  "baslik": "Masalın sıcak ve masalsı başlığı",
  "altBaslik": "Kısa tek cümlelik uyku notu",
  "sayfalar": [
    {
      "sayfaNo": 1,
      "baslik": "Sayfa 1",
      "metin": "Sayfa metni...",
      "resimEmojisi": "Tek uygun emoji",
      "sahneNotu": "Bu sayfanın 3-5 kelimelik huzurlu görsel betimlemesi"
    }
  ]
}

"sayfalar" dizisi tam olarak 5 öğe içermelidir (sayfaNo: 1..5).`;
}

const THEME_FALLBACK_EMOJIS: Record<string, string[]> = {
  uzay: ['🌙', '🚀', '🪐', '✨', '😴'],
  orman: ['🌲', '🦉', '✨', '🍃', '💤'],
  deniz: ['🌊', '🐋', '🐢', '🫧', '🌙'],
  bulut: ['☁️', '🌟', '🕊️', '🌈', '😴'],
  dinozor: ['🦕', '🌿', '💎', '⭐', '😴'],
  sato: ['🏰', '🦄', '🕯️', '✨', '🌙'],
  tren: ['🚂', '🏔️', '🌌', '✨', '😴'],
  ciftlik: ['🐑', '🌾', '🏡', '🌙', '💤'],
};

function sanitizeEmoji(value: any, tema: string, index: number): string {
  const fallbacks = THEME_FALLBACK_EMOJIS[tema] || THEME_FALLBACK_EMOJIS.uzay;
  if (typeof value !== 'string') return fallbacks[index % fallbacks.length];
  const trimmed = value.trim();
  // Eğer metin/harf içeriyorsa veya çok uzunsa gerçek bir emojiyle değiştir
  if (!trimmed || trimmed.length > 6 || /[a-zA-ZçğıİöşüÇĞİÖŞÜ]/.test(trimmed)) {
    return fallbacks[index % fallbacks.length];
  }
  return trimmed;
}

function parseAndValidateStoryJson(rawText: string, tema = 'uzay') {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const parsed = JSON.parse(cleaned);

  if (!parsed || typeof parsed.baslik !== 'string' || !Array.isArray(parsed.sayfalar)) {
    throw new Error('Geçersiz masal JSON yapısı döndü.');
  }

  const pages = parsed.sayfalar.slice(0, 5).map((p: any, index: number) => ({
    sayfaNo: index + 1,
    baslik: typeof p?.baslik === 'string' && p.baslik.trim() ? p.baslik.trim() : `Sayfa ${index + 1}`,
    metin: typeof p?.metin === 'string' ? p.metin.trim() : '',
    resimEmojisi: sanitizeEmoji(p?.resimEmojisi, tema, index),
    sahneNotu:
      typeof p?.sahneNotu === 'string' && p.sahneNotu.trim()
        ? p.sahneNotu.trim()
        : 'Gece ışığı ve huzurlu yıldızlar',
  }));

  if (pages.length === 0 || pages.some((p: any) => !p.metin)) {
    throw new Error('Masal sayfaları eksik oluşturuldu.');
  }

  return {
    baslik: parsed.baslik.trim(),
    altBaslik:
      typeof parsed.altBaslik === 'string' && parsed.altBaslik.trim()
        ? parsed.altBaslik.trim()
        : 'Tatlı rüyalara uzanan sakin bir yolculuk',
    sayfalar: pages,
  };
}

function setCors(res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req: any, res: any) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Sadece POST istekleri desteklenir.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY Vercel Environment Variables içinde tanımlı değil.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const input = {
      cocukAdi: String(body?.cocukAdi || '').trim().slice(0, 40),
      yas: Math.min(8, Math.max(3, Number(body?.yas) || 5)),
      gununOlayi: String(body?.gununOlayi || '').trim().slice(0, 260),
      tema: ['uzay', 'orman', 'deniz', 'bulut', 'dinozor', 'sato', 'tren', 'ciftlik'].includes(body?.tema)
        ? body.tema
        : 'uzay',
    };

    if (!input.cocukAdi || !input.gununOlayi) {
      return res.status(400).json({ error: 'Çocuğun adı ve günün olayı zorunludur.' });
    }

    const prompt = buildStoryPrompt(input);
    const errors: string[] = [];

    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    for (const model of GEMINI_MODELS) {
      // 503 (geçici yoğunluk) veya 429 durumunda aynı modeli kısa bekleme ile 1 kez daha dene
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 14000);
          const geminiRes = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.95,
                topP: 0.95,
                maxOutputTokens: 4096,
                responseMimeType: 'application/json',
              },
            }),
          }).finally(() => clearTimeout(timeoutId));

          if (!geminiRes.ok) {
            const errText = await geminiRes.text();
            errors.push(`${model}#${attempt} (${geminiRes.status}): ${errText.slice(0, 120)}`);
            if ((geminiRes.status === 503 || geminiRes.status === 429) && attempt === 1) {
              await wait(900);
              continue;
            }
            break;
          }

          const data = await geminiRes.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!rawText) {
            errors.push(`${model}#${attempt}: Boş yanıt`);
            break;
          }

          const story = parseAndValidateStoryJson(rawText, input.tema);
          return res.status(200).json({ story, model });
        } catch (modelErr: any) {
          errors.push(`${model}#${attempt}: ${modelErr?.message || 'Hata'}`);
          if (attempt === 1) {
            await wait(700);
            continue;
          }
          break;
        }
      }
    }

    return res.status(502).json({ error: errors.join(' | ') });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Beklenmeyen sunucu hatası.' });
  }
}
