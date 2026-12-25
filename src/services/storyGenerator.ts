import { Story, StoryInput, StoryPage } from '../types/story';
import { THEME_MAP } from '../data/themes';
import { buildStoryPrompt, parseAndValidateStoryJson } from './storyPrompts';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

function createStoryId(): string {
  return `masal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Günün olayından küçük, doğal bir ifade çıkarır (demo modu için).
 */
function normalizeEvent(eventText: string): string {
  const trimmed = eventText.trim().replace(/\.+$/, '');
  if (!trimmed) return 'yeni şeyler deneyimledi';
  return trimmed.charAt(0).toLocaleLowerCase('tr-TR') + trimmed.slice(1);
}

/**
 * Gemini API anahtarı henüz girilmediğinde bile 3-4, 5-6 ve 7-8 yaş farkını
 * gerçekçi biçimde gösteren sıcak, kişiselleştirilmiş uyku masalı üreticisi.
 */
function buildPersonalizedDemoStory(input: StoryInput): Story {
  const name = input.cocukAdi.trim() || 'Küçük Yıldız';
  const age = input.yas;
  const eventClean = normalizeEvent(input.gununOlayi);
  const theme = THEME_MAP[input.tema];

  const isYoung = age <= 4;
  const isMid = age >= 5 && age <= 6;

  let baslik = '';
  let altBaslik = '';
  let sayfalar: StoryPage[] = [];

  if (input.tema === 'uzay') {
    baslik = isYoung
      ? `${name} ve Uykucu Yıldız`
      : `${name}’in Ay Işığı Gemisi`;
    altBaslik = `${name} için sakin yıldızlar arasında ${age} yaş uyku masalı`;

    sayfalar = isYoung
      ? [
          {
            sayfaNo: 1,
            baslik: 'Sarı Pırıltı',
            metin: `Gece oldu, gökyüzü laciverte boyandı. Küçük ${name} pencereden baktı. Pırıl pırıl bir yıldız ona göz kırptı.`,
            resimEmojisi: '🌟',
            sahneNotu: 'Pencerede gülümseyen sarı yıldız',
          },
          {
            sayfaNo: 2,
            baslik: 'Yumuşak Gemi',
            metin: `${name} yumuşacık bir yıldız yastığına oturdu. Bugün ${eventClean}. Yıldız, "Aferin sana, burası çok rahat," dedi.`,
            resimEmojisi: '🚀',
            sahneNotu: 'Pamuk gibi bulutlarda uzay gemisi',
          },
          {
            sayfaNo: 3,
            baslik: 'Sessiz Gezegen',
            metin: 'Minik gezegenler yavaş yavaş döndü. Herkes fısıldayarak konuştu. Şşş, yıldızlar da dinleniyor.',
            resimEmojisi: '🪐',
            sahneNotu: 'Yavaş dönen uyku gezegeni',
          },
          {
            sayfaNo: 4,
            baslik: 'Ay Dede Ninni Söylüyor',
            metin: `Ay Dede sarı ışığını örttü. ${name} derin bir nefes aldı, hımm... Göz kapakları ağırlaştı.`,
            resimEmojisi: '🌙',
            sahneNotu: 'Sıcak sarı ışıklı Ay Dede',
          },
          {
            sayfaNo: 5,
            baslik: 'Mışıl Mışıl Uyku',
            metin: `Şimdi ${name} sıcak yatağında. Yıldızlar yukarıdan bekçi oldu. İyi geceler ${name}, mışıl mışıl uyu.`,
            resimEmojisi: '😴',
            sahneNotu: 'Yıldızların altında huzurlu uyku',
          },
        ]
      : isMid
      ? [
          {
            sayfaNo: 1,
            baslik: 'Gümüş Pencere',
            metin: `Oda sessizleştiğinde, ${name}’in tavanında küçük bir altın ışık belirdi. Bu ışık, uzaklardaki Sakin Yıldız’ın selamıydı. Gece, günün bütün yorgunluğunu pamuk gibi toplamaya başlamıştı.`,
            resimEmojisi: '✨',
            sahneNotu: 'Tavanda süzülen altın ışık',
          },
          {
            sayfaNo: 2,
            baslik: 'Günün Küçük İzi',
            metin: `${name} hayalinde yıldız tozundan bir gemiye bindi. Bugün ${eventClean} ama şimdi kalbi sıcacık ve hafifti. Gemi onu hiçbir yere acele etmeden, yumuşacık bir yolculuğa çıkardı.`,
            resimEmojisi: '🚀',
            sahneNotu: 'Yıldız tozuyla parlayan gemi',
          },
          {
            sayfaNo: 3,
            baslik: 'Kadife Satürn',
            metin: 'Pencereden mor ve altın halkaları olan uykulu bir gezegen göründü. Halkalarından sakin bir ninni sesi geliyordu. Her şey o kadar yavaştı ki, zaman bile esnemeye başladı.',
            resimEmojisi: '🪐',
            sahneNotu: 'Altın halkalı sakin gezegen',
          },
          {
            sayfaNo: 4,
            baslik: 'Işık Battaniyesi',
            metin: `Ay Dede, ${name}’in omuzlarına görünmez bir ışık battaniyesi örttü. ${name} burnundan derin bir nefes aldı ve yavaşça verdi. İçindeki her düşünce bir balon gibi uçup gitti.`,
            resimEmojisi: '🌙',
            sahneNotu: 'Omuzları saran sıcak ay ışığı',
          },
          {
            sayfaNo: 5,
            baslik: 'Rüya İstasyonu',
            metin: `Gemi usulca ${name}’in sıcak yatağına indi. Yıldızlar tek tek ışıklarını biraz daha kıstı. İyi geceler sevgili ${name}, sabaha kadar en tatlı rüyalar seninle olsun.`,
            resimEmojisi: '😴',
            sahneNotu: 'Kısık yıldızlar ve derin uyku',
          },
        ]
      : [
          {
            sayfaNo: 1,
            baslik: 'Gökyüzünün Çağrısı',
            metin: `Akşam serinliği pencereden içeri süzüldüğünde, ${name} derin lacivert gökyüzündeki binlerce yıldızı izliyordu. Günün bütün sesleri yavaş yavaş azalmış, evin içinde huzurlu bir sessizlik kalmıştı. Tam o sırada, her zamankinden daha yumuşak parlayan bir yıldız ona doğru yaklaştı. Bu, sadece uyku vaktini bilen çocukların görebildiği Ay Işığı Gemisi’nin işaretiydi.`,
            resimEmojisi: '✨',
            sahneNotu: 'Derin lacivert gökte parlayan yıldız',
          },
          {
            sayfaNo: 2,
            baslik: 'Cesur Kalbin Yolculuğu',
            metin: `${name} gözlerini hafifçe kapattı ve kendini yıldız ışığından dokunmuş rahat bir koltukta buldu. Bugün ${eventClean}; bu deneyim kalbinde küçük ama parlak bir iz bırakmıştı. Geminin nazik kaptanı olan Gümüş Ay, "Büyümek bazen küçük adımlar atmaktır, ama sen bu akşam dinlenmeyi fazlasıyla hak ettin," diye fısıldadı.`,
            resimEmojisi: '🚀',
            sahneNotu: 'Ay ışığından yumuşak koltuk',
          },
          {
            sayfaNo: 3,
            baslik: 'Ninni Çalan Halkalar',
            metin: 'Gemi sessizce süzülerek altın halkaları olan dev bir gezegenin yanından geçti. Halkalar birbirine değdikçe uzaklardan gelen bir rüzgar çanı gibi dinlendirici sesler çıkarıyordu. Uzayda ne bir acele ne de bir gürültü vardı. Her yıldız kendi ritminde yavaşça yanıp sönüyor, tüm galaksi uykuya hazırlanıyordu.',
            resimEmojisi: '🪐',
            sahneNotu: 'Rüzgar çanı gibi çınlayan halkalar',
          },
          {
            sayfaNo: 4,
            baslik: 'Yavaşlayan Nefesler',
            metin: `Dönüş yolunda ${name} derin ve yumuşak bir nefes aldı. İçinden üçe kadar sayıp nefesini yavaşça bırakırken omuzlarının gevşediğini hissetti. Bugün yaşadığı her şey artık güvenli bir anıya dönüşmüş, zihnindeki tüm pencereler tatlı bir gece esintisiyle kapanmıştı. Yıldız ışığı göz kapaklarını usulca okşuyordu.`,
            resimEmojisi: '🌙',
            sahneNotu: 'Yıldız ışığı altında derin nefes',
          },
          {
            sayfaNo: 5,
            baslik: 'Yıldızların Altında Huzur',
            metin: `Ay Işığı Gemisi hiçbir ses çıkarmadan ${name}’in yumuşak yatağına kondu. Ay Dede son bir kez ışığını biraz daha kısıp odaya sıcak bir sarı renk bıraktı. ${name} yorganına sarıldı, gülümsedi ve kendini güvenli rüyalara bıraktı. İyi geceler cesur ${name}, sabaha kadar mışıl mışıl uyu.`,
            resimEmojisi: '😴',
            sahneNotu: 'Sarı gece ışığında huzurlu uyku',
          },
        ];
  } else if (input.tema === 'orman') {
    baslik = isYoung
      ? `${name} ve Ateşböceği`
      : `${name}’in Fısıldayan Ormanı`;
    altBaslik = `${name} için ateşböcekleri ışığında ${age} yaş uyku masalı`;

    sayfalar = isYoung
      ? [
          {
            sayfaNo: 1,
            baslik: 'Minik Işık',
            metin: `Akşam oldu, orman uyudu. Küçük ${name} yeşil yosunlara baktı. Minik bir ateşböceği "Fıt, fıt" diye parladı.`,
            resimEmojisi: '🌲',
            sahneNotu: 'Gece ormanında parlayan minik ışık',
          },
          {
            sayfaNo: 2,
            baslik: 'Yumuşak Kalp',
            metin: `Tatlı sincap geldi, ${name}’in yanına oturdu. Bugün ${eventClean}. Sincap, "Olsun, sen çok iyi bir çocuksun," dedi.`,
            resimEmojisi: '🐿️',
            sahneNotu: 'Yosunlarda oturan sevimli sincap',
          },
          {
            sayfaNo: 3,
            baslik: 'Baykuşun Şarkısı',
            metin: 'Ağacın dalında tombul bir baykuş vardı. "Huu huu, iyi geceler," dedi yavaşça. Yapraklar hışır hışır sallandı.',
            resimEmojisi: '🦉',
            sahneNotu: 'Dalda esneyen sevimli baykuş',
          },
          {
            sayfaNo: 4,
            baslik: 'Yosun Yastık',
            metin: `Ateşböcekleri sarı bir örtü oldu. ${name} derin bir nefes aldı, yavaşça verdi. Gözleri usulca kapandı.`,
            resimEmojisi: '✨',
            sahneNotu: 'Sarı ateşböceği örtüsü',
          },
          {
            sayfaNo: 5,
            baslik: 'Tatlı Uykular',
            metin: `Orman sustu, kuşlar uyudu. ${name} da sıcak yatağında uyudu. İyi geceler ${name}, mışıl mışıl uyu.`,
            resimEmojisi: '💤',
            sahneNotu: 'Ay ışığında uyuyan büyülü orman',
          },
        ]
      : isMid
      ? [
          {
            sayfaNo: 1,
            baslik: 'Fener Çiçeği',
            metin: `Güneş ağaçların arkasına saklandığında, büyülü orman altın rengi küçük fenerlerle aydınlandı. ${name} yumuşak yosunların üzerinde yürürken ayakkabıları hiç ses çıkarmıyordu. Akşam rüzgarı yapraklara tatlı bir ninni fısıldamaya başlamıştı.`,
            resimEmojisi: '🌲',
            sahneNotu: 'Altın fenerli sakin orman',
          },
          {
            sayfaNo: 2,
            baslik: 'Günün Küçük Öyküsü',
            metin: `Dere kenarındaki bilge kaplumbağa, ${name}’e yer açtı. Bugün ${eventClean} ama orman ona hiçbir acele etmeden dinlenmeyi öğretiyordu. "Her çiçek kendi zamanında açar, her çocuk da yavaş yavaş öğrenir," dedi kaplumbağa gülümseyerek.`,
            resimEmojisi: '🐢',
            sahneNotu: 'Dere kenarında gülümseyen kaplumbağa',
          },
          {
            sayfaNo: 3,
            baslik: 'Uykulu Baykuş',
            metin: 'Yüksek meşe ağacının dalında yumuşacık tüylü bir baykuş gerindi. Kanatlarını yavaşça kapatıp etrafı izledi. "Şşş, ağaçlar bile artık uyku moduna geçti," diye fısıldadı tatlı bir sesle.',
            resimEmojisi: '🦉',
            sahneNotu: 'Meşe dalında dinlenen baykuş',
          },
          {
            sayfaNo: 4,
            baslik: 'Ateşböceği Battaniyesi',
            metin: `Yüzlerce ateşböceği, ${name}’in etrafında yavaşça dans ederek ılık bir ışık çemberi çizdi. ${name} derin bir nefes alıp verdi. Omuzları rahatladı, kalbi yumuşacık bir huzurla doldu.`,
            resimEmojisi: '✨',
            sahneNotu: 'Sarı ışık çemberi çizen ateşböcekleri',
          },
          {
            sayfaNo: 5,
            baslik: 'Ormanın İyi Geceleri',
            metin: `Bütün orman şimdi derin bir uykudaydı. ${name} sıcak yatağına döndüğünde ateşböceğinin bir tanesi penceresinde ona son kez göz kırptı. İyi geceler sevgili ${name}, sabaha kadar tatlı rüyalar.`,
            resimEmojisi: '💤',
            sahneNotu: 'Pencerede göz kırpan ateşböceği',
          },
        ]
      : [
          {
            sayfaNo: 1,
            baslik: 'Altın Yaprakların Saati',
            metin: `Gün batımının son sıcak tonları ağaç tepelerine yayıldığında, ${name} kendini sessiz ve güvenli bir orman patikasında hayal etti. Toprak taze yağmur ve çam yaprağı kokuyor, rüzgar dalların arasından bir ninni gibi süzülüyordu. Her adımda günün karmaşası geride kalıyor, yerini berrak ve dingin bir akşam alıyordu.`,
            resimEmojisi: '🌲',
            sahneNotu: 'Gün batımında sakin orman patikası',
          },
          {
            sayfaNo: 2,
            baslik: 'Bilge Çam Ağacı',
            metin: `${name} yaşlı ama çok şefkatli bir çam ağacının gölgesine yaslandı. Bugün ${eventClean}; bu anı şimdi rüzgarın hafifliğiyle yumuşamıştı. Yaşlı ağaç yapraklarını hışırdatarak, "Duygularımız da mevsimler gibidir; gelir, bize bir şey öğretir ve sakinleşir," diye fısıldadı.`,
            resimEmojisi: '🍃',
            sahneNotu: 'Şefkatli çam ağacının gölgesi',
          },
          {
            sayfaNo: 3,
            baslik: 'Ateşböceği Fenerleri',
            metin: 'Karanlık iyice yumuşadığında, çimenlerin arasından minik altın ışıklar yükseldi. Ateşböcekleri sanki bir orkestra gibi ağır ağır dans ediyor, ormanın her köşesine sıcak bir sarı parıltı bırakıyordu. Uzakta bir dere şırıldıyor, dalların üzerinde uyuyan kuşlar tüy tüy ısınıyordu.',
            resimEmojisi: '✨',
            sahneNotu: 'Altın ışıklarla dans eden ateşböcekleri',
          },
          {
            sayfaNo: 4,
            baslik: 'Yumuşayan Nefes',
            metin: `${name} çam kokulu havayı derin bir nefesle içine çekti ve yavaşça bıraktı. Elleri, omuzları ve kaşları birer birer gevşedi. Gece gökyüzü ağaçların arasından kadife bir perde gibi görünüyordu; her şey güvendeydi ve düşünülmesi gereken hiçbir şey kalmamıştı.`,
            resimEmojisi: '🦉',
            sahneNotu: 'Kadife gökyüzüne bakan sakin orman',
          },
          {
            sayfaNo: 5,
            baslik: 'Huzurlu Uyku',
            metin: `Ormanın sessiz melodisi ${name}’i usulca yatağına taşıdı. Yorganı bir yosun battaniyesi kadar yumuşak, yastığı bir bulut kadar hafifti. İyi geceler sevgili ${name}, sabaha kadar en huzurlu rüyalar seninle olsun.`,
            resimEmojisi: '😴',
            sahneNotu: 'Sıcak yorganın altında derin uyku',
          },
        ];
  } else {
    // Deniz veya Bulut temaları için dinamik sakin uyku masalı
    const isSea = input.tema === 'deniz';
    baslik = isYoung
      ? `${name} ve ${isSea ? 'Uykucu Balina' : 'Pamuk Bulut'}`
      : `${name}’in ${isSea ? 'Sakin İnci Denizi' : 'Ay Işığı Bulutları'}`;
    altBaslik = `${name} için ${theme.label.toLocaleLowerCase('tr-TR')} temalı ${age} yaş uyku masalı`;

    sayfalar = [
      {
        sayfaNo: 1,
        baslik: isSea ? 'Mavi Pırıltı' : 'Pamuk Merdiven',
        metin: isYoung
          ? `Gece oldu, her yer sakinleşti. Küçük ${name} ${isSea ? 'sakin mavi sulara' : 'yumuşacık bulutlara'} baktı. Her şey pırıl pırıl ve çok sıcaktı.`
          : `Akşam çöktüğünde ${name}’in odası ${isSea ? 'deniz kabuklarının yumuşak ışıltısı' : 'pamuk gibi bulutların sıcak gölgesi'} ile doldu. Günün bütün sesleri yavaşça uzaklaşmış, geriye sadece huzurlu bir akşam kalmıştı.`,
        resimEmojisi: isSea ? '🐚' : '☁️',
        sahneNotu: isSea ? 'Parıldayan sakin deniz kabukları' : 'Yumuşacık pamuk bulutlar',
      },
      {
        sayfaNo: 2,
        baslik: 'Günün Küçük Anısı',
        metin: isYoung
          ? `${name} ${isSea ? 'sevimli kaplumbağa' : 'tatlı bir yıldız'} ile tanıştı. Bugün ${eventClean}. Dostu ona, "Aferin sana, şimdi dinlenme vakti," dedi.`
          : `${name} bugün ${eventClean}. ${isSea ? 'Bilge bir deniz kaplumbağası' : 'Sıcak ışıklı bir bulut dostu'} ona gülümseyerek yaklaştı: "Bugün yaptığın her şey çok değerliydi. Şimdi yüreğini dinlendirebilirsin," diye fısıldadı.`,
        resimEmojisi: isSea ? '🐢' : '🌟',
        sahneNotu: isSea ? 'Gülümseyen deniz kaplumbağası' : 'Sıcak ışıklı bulut dostu',
      },
      {
        sayfaNo: 3,
        baslik: isSea ? 'Yavaş Dalgalar' : 'Yastık Köşkü',
        metin: isYoung
          ? `${isSea ? 'Dalgalar şırıl şırıl sallandı.' : 'Bulutlar yavaş yavaş süzüldü.'} Hiç ses yok, sadece yumuşacık bir ninni var.`
          : `${isSea ? 'Büyük ama çok nazik bir balina uzaktan sakin bir şarkı söyledi. Dalgalar beşik gibi hafifçe sallanıyordu.' : 'Gökyüzündeki pamuk bulutlar en yumuşak yastıklara dönüştü. Rüzgar hafif bir ninni eşliğinde onları beşik gibi sallıyordu.'}`,
        resimEmojisi: isSea ? '🐋' : '🕊️',
        sahneNotu: isSea ? 'Beşik gibi sallanan sakin dalgalar' : 'Gökyüzünde süzülen pamuk yastıklar',
      },
      {
        sayfaNo: 4,
        baslik: 'Derin Bir Nefes',
        metin: isYoung
          ? `${name} derin bir nefes aldı. Yavaşça verdi. Gözleri ağırlaştı, esnemeye başladı.`
          : `${name} burnundan derin ve sakin bir nefes aldı, sonra usulca bıraktı. ${isSea ? 'Su baloncukları gibi' : 'Tüy gibi'} tüm düşünceler yukarı süzülüp kayboldu. Omuzları tamamen gevşedi.`,
        resimEmojisi: isSea ? '🫧' : '🌙',
        sahneNotu: 'Derin nefes ve gevşeyen omuzlar',
      },
      {
        sayfaNo: 5,
        baslik: 'Mışıl Mışıl Uyku',
        metin: `Şimdi ${name} sıcak yatağında, güvende ve mutlu. ${isSea ? 'Sakin dalgalar' : 'Pamuk bulutlar'} sabaha kadar onu sarıp koruyacak. İyi geceler ${name}, mışıl mışıl uyu.`,
        resimEmojisi: '😴',
        sahneNotu: 'Sıcacık yatakta huzurlu uyku',
      },
    ];
  }

  return {
    id: createStoryId(),
    baslik,
    altBaslik,
    tema: input.tema,
    cocukAdi: name,
    yas: age,
    gununOlayi: input.gununOlayi.trim() || 'Güzel bir gün geçirdi',
    kaynak: 'demo',
    olusturmaTarihi: new Date().toISOString(),
    sayfalar,
  };
}

/**
 * 1) Önce Vercel serverless endpoint (/api/generate-story) denenir.
 * 2) Ayarlarda veya VITE_GEMINI_API_KEY içinde anahtar varsa doğrudan Gemini API çağrılır.
 * 3) Anahtar yoksa ya da bağlantı sağlanamazsa yaşa özel kişiselleştirilmiş demo masalı üretilir.
 */
export async function generateBedtimeStory(
  input: StoryInput,
  clientApiKey?: string
): Promise<{ story: Story; warning?: string }> {
  const prompt = buildStoryPrompt(input);

  // 1) Sunucu tarafı Vercel API (üretimde API anahtarını gizli tutar)
  try {
    const serverRes = await fetch('/api/generate-story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    if (serverRes.ok) {
      const data = await serverRes.json();
      if (data?.story?.sayfalar?.length === 5) {
        return {
          story: {
            id: createStoryId(),
            baslik: data.story.baslik,
            altBaslik: data.story.altBaslik || `${input.cocukAdi} için özel uyku masalı`,
            tema: input.tema,
            cocukAdi: input.cocukAdi.trim(),
            yas: input.yas,
            gununOlayi: input.gununOlayi.trim(),
            kaynak: 'gemini-api',
            olusturmaTarihi: new Date().toISOString(),
            sayfalar: data.story.sayfalar,
          },
        };
      }
    }
  } catch {
    // Yerel geliştirme ortamında /api route çalışmayabilir; sessizce devam et.
  }

  // 2) İstemci tarafı Gemini API anahtarı (Ayarlar paneli veya .env)
  const resolvedKey = (clientApiKey || import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  if (resolvedKey) {
    try {
      const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(resolvedKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.78,
            topP: 0.9,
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

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Gemini API hatası (${res.status}): ${errBody.slice(0, 140)}`);
      }

      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error('Gemini API boş yanıt döndürdü.');
      }

      const parsed = parseAndValidateStoryJson(rawText);
      return {
        story: {
          id: createStoryId(),
          baslik: parsed.baslik,
          altBaslik: parsed.altBaslik || `${input.cocukAdi} için özel uyku masalı`,
          tema: input.tema,
          cocukAdi: input.cocukAdi.trim(),
          yas: input.yas,
          gununOlayi: input.gununOlayi.trim(),
          kaynak: 'gemini-client',
          olusturmaTarihi: new Date().toISOString(),
          sayfalar: parsed.sayfalar,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bağlantı hatası';
      return {
        story: buildPersonalizedDemoStory(input),
        warning: `Gemini API'ye ulaşılamadığı için yerleşik masal motoru kullanıldı. (${msg})`,
      };
    }
  }

  // 3) Akıllı Yerleşik Demo Modu (hiç anahtar gerekmeden hemen çalışır!)
  await new Promise((resolve) => setTimeout(resolve, 650));
  return {
    story: buildPersonalizedDemoStory(input),
  };
}
