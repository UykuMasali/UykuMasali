import { GeminiStoryPayload, StoryInput, StoryPage } from '../types/story';
import { THEME_MAP } from '../data/themes';

export function getAgeGuidelines(yas: number): string {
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

const CREATIVE_SEEDS = [
  'Yumuşak bir fener ışığı ve neşeli ama sakin bir yan karakter olsun.',
  'Gecenin rengini kadife moru ve sıcak altın sarısı gibi betimle.',
  'Masalda minik bir müzik sesi (rüzgar çanı, ninni veya dalga fısıltısı) yer alsın.',
  'Çocuğun günün olayına gönderme yapan küçük, sembolik bir hediye/hatıra bulunsun.',
  'Yolculuk tamamen huzurlu, yavaş tempolu ve hayal gücü yüksek olsun.',
  'Hayvan veya doğa dostları birbirine fısıldayarak iyi geceler dilesin.',
];

export function buildStoryPrompt(input: StoryInput): string {
  const theme = THEME_MAP[input.tema];
  const randomSeed = CREATIVE_SEEDS[Math.floor(Math.random() * CREATIVE_SEEDS.length)];
  const uniqueCode = `${Date.now().toString(36)}-${Math.floor(Math.random() * 9999)}`;

  return `Sen çocuk gelişimi konusunda uzman, sevgi dolu bir Türkçe uyku masalı yazarısın.
Aşağıdaki bilgilere göre ÖNCEKİLERDEN TAMAMEN FARKLI, özgün, sakinleştirici ve uykuya geçişi kolaylaştıran 5 sayfalık bir masal yaz:

- Çocuğun Adı: ${input.cocukAdi}
- Yaşı: ${input.yas}
- Günün Olayı: ${input.gununOlayi}
- Tema: ${theme.label} (${theme.shortDesc})
- Özgünlük Notu: ${randomSeed} (Çeşitlilik kodu: ${uniqueCode})

Yaş Grubuna Özel Yazım Kuralları:
${getAgeGuidelines(input.yas)}

Güvenlik ve Uyku Kuralları:
1. Kesinlikle korku, şiddet, karanlık tehdit, canavar, kaybolma paniği veya yüksek tempolu gerilim OLMASIN.
2. Günün olayını eleştirmeden, çocuğun kendini güvende, anlaşılmış ve gururlu hissedeceği şekilde dönüştür.
3. 5. (son) sayfa mutlaka yavaş nefes alma, esneme, yumuşak yatak/yıldız ışığı ve huzurlu bir uyku sahnesiyle bitsin.
4. Dil ve Türkçe Gramer Kuralları (ÇOK ÖNEMLİ):
   - Sadece kusursuz, akıcı, doğal ve TDK kurallarına uygun TÜRKÇE kullan. Kesinlikle İngilizce veya yabancı kelime karıştırma.
   - İngilizceden çevrilmiş gibi duran yapay ifadelerden kaçın; sıcak ve doğal konuşulan Türkçe cümleler kur.
   - Özel isimlere gelen eklerde ünlü uyumuna, ünsüz yumuşamasına ve kaynaştırma harflerine (y, s, ş, n) kusursuz dikkat et (ör. "Ela'nın", "Ela'ya", "Mert'in", "Defne'yle", "Yusuf'un", "Ali'nin").
   - Sesli okumaya uygun noktalama kullan: uzun iç içe cümleler yerine kısa, nefes alınabilen cümleler yaz; virgül ve noktaları doğru yerleştir.
   - Sayıları yazıyla yaz (ör. "5 yaşındaki" yerine "beş yaşındaki", "3 kez" yerine "üç kez").
   - Metin içinde emoji, parantez veya yıldız (*) gibi işaretler kullanma.
5. Çıktıyı SADECE aşağıdaki JSON formatında ver, başka hiçbir açıklama ekleme:

{
  "baslik": "Masalın sıcak ve masalsı başlığı",
  "altBaslik": "Kısa tek cümlelik uyku notu",
  "sayfalar": [
    {
      "sayfaNo": 1,
      "baslik": "Kısa sayfa başlığı",
      "metin": "Sayfa metni...",
      "resimEmojisi": "Tek uygun emoji",
      "sahneNotu": "Bu sayfanın 3-5 kelimelik huzurlu görsel betimlemesi"
    }
  ]
}

"sayfalar" dizisi tam olarak 5 öğe içermelidir (sayfaNo: 1..5).`;
}

export function parseAndValidateStoryJson(rawText: string): GeminiStoryPayload {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<GeminiStoryPayload>;

  if (!parsed || typeof parsed.baslik !== 'string' || !Array.isArray(parsed.sayfalar)) {
    throw new Error('Geçersiz masal JSON yapısı döndü.');
  }

  const pages: StoryPage[] = parsed.sayfalar.slice(0, 5).map((p, index) => ({
    sayfaNo: index + 1,
    baslik: typeof p.baslik === 'string' && p.baslik.trim() ? p.baslik.trim() : `Sayfa ${index + 1}`,
    metin: typeof p.metin === 'string' ? p.metin.trim() : '',
    resimEmojisi: typeof p.resimEmojisi === 'string' && p.resimEmojisi.trim() ? p.resimEmojisi.trim() : '🌙',
    sahneNotu: typeof p.sahneNotu === 'string' ? p.sahneNotu.trim() : 'Gece ışığı ve huzurlu yıldızlar',
  }));

  if (pages.length === 0 || pages.some((p) => !p.metin)) {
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
