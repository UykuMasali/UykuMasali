import { Capacitor } from '@capacitor/core';
import { Story, StoryInput, StoryPage, StoryThemeId } from '../types/story';
import { THEME_MAP } from '../data/themes';
import { buildStoryPrompt, parseAndValidateStoryJson } from './storyPrompts';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent';

const API_BASE_URL = Capacitor.isNativePlatform()
  ? 'https://uyku-masali.vercel.app'
  : '';

const LAST_TITLE_KEY = 'yildizmasal_last_titles_v1';

function createStoryId(): string {
  return `masal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeEvent(eventText: string): string {
  const trimmed = eventText.trim().replace(/\.+$/, '');
  if (!trimmed) return 'yeni şeyler deneyimledi';
  return trimmed.charAt(0).toLocaleLowerCase('tr-TR') + trimmed.slice(1);
}

function pickRandom<T>(items: T[], exclude?: (item: T) => boolean): T {
  const pool = exclude ? items.filter((item) => !exclude(item)) : items;
  const source = pool.length > 0 ? pool : items;
  return source[Math.floor(Math.random() * source.length)];
}

function loadRecentTitles(): string[] {
  try {
    const raw = localStorage.getItem(LAST_TITLE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function rememberTitle(title: string): void {
  try {
    const next = [title, ...loadRecentTitles().filter((t) => t !== title)].slice(0, 8);
    localStorage.setItem(LAST_TITLE_KEY, JSON.stringify(next));
  } catch {
    // sessizce yoksay
  }
}

interface ThemeVariations {
  titles: Array<(name: string) => string>;
  companions: Array<{ name: string; emoji: string; sound: string }>;
  places: Array<{ name: string; emoji: string; scene: string }>;
  openings: Array<(name: string, place: string) => string>;
  reflections: Array<(name: string, companion: string, eventClean: string) => string>;
  middles: Array<(companion: string, place: string, sound: string) => string>;
  breathings: Array<(name: string) => string>;
  endings: Array<(name: string, companion: string) => string>;
}

const THEME_VARIATIONS: Record<StoryThemeId, ThemeVariations> = {
  uzay: {
    titles: [
      (n) => `${n} ve Uykucu Yıldız`,
      (n) => `${n}’in Ay Işığı Gemisi`,
      (n) => `${n} ve Gümüş Kuyruklu Yıldız`,
      (n) => `${n}’in Gece Galaksisi`,
      (n) => `${n} ile Uyuyan Gezegenler`,
      (n) => `${n} ve Yıldız Tozu Yastığı`,
    ],
    companions: [
      { name: 'minik kuyruklu yıldız', emoji: '🌠', sound: 'yumuşak bir çın sesi' },
      { name: 'Gümüş Ay Tavşanı', emoji: '🐇', sound: 'tatlı bir ninni mırıltısı' },
      { name: 'uykucu küçük astronot kedi', emoji: '🐱', sound: 'huzurlu bir mırlama' },
      { name: 'sarı fenerli yıldız kuşu', emoji: '🕊️', sound: 'rüzgar çanı gibi bir melodi' },
      { name: 'nebula kelebeği', emoji: '🦋', sound: 'ipeksi kanat fısıltısı' },
      { name: 'kadife halkalı Satürn dostu', emoji: '🪐', sound: 'derin ve sakin bir uğultu' },
    ],
    places: [
      { name: 'pamuk bulutlu Ay bahçesi', emoji: '🌙', scene: 'Ay ışığında parlayan sakin bahçe' },
      { name: 'altın halkalı uyku gezegeni', emoji: '🪐', scene: 'Altın halkalar arasında huzur' },
      { name: 'yıldız tozundan yumuşak gemi', emoji: '🚀', scene: 'Yıldızların arasında süzülen gemi' },
      { name: 'mor ve lacivert rüya bulutsusu', emoji: '🌌', scene: 'Sıcak renkli gece bulutsusu' },
      { name: 'parlayan minik uydu köşkü', emoji: '⭐', scene: 'Gökyüzünde sessiz ışık köşkü' },
    ],
    openings: [
      (n, p) => `Gece olduğunda gökyüzü kadife bir laciverte büründü. ${n} pencereden bakınca ${p} usulca göz kırptı. Günün tüm yorgunluğu geride kalmış, sıcak bir uyku saati başlamıştı.`,
      (n, p) => `Odanın ışıkları kısıldığında tavan ${p} gibi yumuşacık bir parıltıyla doldu. ${n} gülümseyerek yorganına biraz daha sarıldı. Yıldızlar bu akşam onun için özel bir yol çizmişti.`,
      (n, p) => `Akşamın en sakin anında, ${n} derin bir sessizliğin içinde ${p} hayal etti. Uzaklarda ne bir gürültü ne de bir acele vardı; sadece sıcak sarı bir ay ışığı odayı ısıtıyordu.`,
    ],
    reflections: [
      (n, c, ev) => `Tam o sırada ${c} yanına süzüldü. ${n} bugün ${ev}; bunu kalbinde güzel bir anı gibi taşıyordu. "${n}, bugün büyümek için çok güzel bir adım attın, şimdi dinlenmeyi hak ettin," diye fısıldadı.`,
      (n, c, ev) => `${c} sıcacık gülümseyerek ${n}’e yaklaştı. Bugün ${ev} ama artık her şey sakin ve güvendeydi. "Yıldızlar da bazen yorulur ve gece ışığını kısıp dinlenir," dedi şefkatle.`,
      (n, c, ev) => `${n} ile ${c} yan yana oturdu. Bugün ${ev} diye biraz düşündükten sonra kalbi hafifledi. "${c}, sen de çok naziksin," dedi ${n} gülümseyerek.`,
    ],
    middles: [
      (c, p, s) => `Birlikte ${p} üzerinden yavaşça geçtiler. Her taraftan ${s} yükseliyor, gökyüzü beşik gibi usulca sallanıyordu. Yıldızlar tek tek ışıklarını biraz daha kıstı.`,
      (c, p, s) => `${c} yol boyunca ${s} çıkardı ve bütün gezegenler esnemeye başladı. ${p} içinde zaman sanki pamuk kadar hafif ve yavaştı.`,
      (c, p, s) => `Gökyüzünün sakin köşesinde ${s} duyuluyordu. ${p} her şeyi yumuşacık bir örtü gibi sarmış, tüm evren uykuya hazırlanmıştı.`,
    ],
    breathings: [
      (n) => `${n} burnundan derin ve sakin bir nefes aldı, yavaşça verdi. Omuzları gevşedi, göz kapakları tatlı bir ağırlıkla kapandı.`,
      (n) => `Yıldız ışığı ${n}’in alnını usulca okşadı. ${n} "huuu" diye uzun bir nefes verdi; içindeki her düşünce küçük bir yıldız gibi uzağa süzüldü.`,
      (n) => `${n} içinden üçe kadar sayarak nefes aldı ve yumuşacık bıraktı. Nefesi sakin bir melodiye, yatağı ise sıcacık bir buluta dönüştü.`,
    ],
    endings: [
      (n, c) => `${c} son bir kez göz kırpıp iyi geceler diledi. ${n} şimdi sıcak yatağında, güvende ve mutlu. İyi geceler ${n}, mışıl mışıl uyu.`,
      (n, c) => `Yıldızlar sabaha kadar ${n}’e yumuşak ışık tutacak. ${c} da kendi bulutuna kıvrılıp uyudu. Tatlı rüyalar sevgili ${n}.`,
      (n, c) => `Bütün galaksi şimdi derin bir uykuda. ${n} yorganının altında gülümseyerek uyudu; ${c} uzaktan ona ninnisini fısıldamaya devam etti.`,
    ],
  },
  orman: {
    titles: [
      (n) => `${n} ve Ateşböceği`,
      (n) => `${n}’in Fısıldayan Ormanı`,
      (n) => `${n} ile Uykulu Baykuş`,
      (n) => `${n}’in Yosun Yastığı`,
      (n) => `${n} ve Altın Yaprak`,
      (n) => `${n}’in Gece Patikası`,
    ],
    companions: [
      { name: 'minik sarı ateşböceği', emoji: '✨', sound: 'ince bir yaprak hışırtısı' },
      { name: 'tombul yavru baykuş', emoji: '🦉', sound: 'yumuşak bir huu huu ninnisi' },
      { name: 'bilge orman kaplumbağası', emoji: '🐢', sound: 'sakin bir dere şırıltısı' },
      { name: 'pofuduk sincap dostu', emoji: '🐿️', sound: 'tatlı bir esinti sesi' },
      { name: 'minik kirpi', emoji: '🦔', sound: 'ılık yağmur damlası ritmi' },
      { name: 'gece kelebeği', emoji: '🦋', sound: 'kadife bir rüzgar fısıltısı' },
    ],
    places: [
      { name: 'yosunlarla kaplı sakin çamlık', emoji: '🌲', scene: 'Ay ışığında dingin çam ormanı' },
      { name: 'altın fener çiçekli patika', emoji: '🌼', scene: 'Sarı fener çiçekleri ve huzur' },
      { name: 'dere kenarındaki uyku kayası', emoji: '🍃', scene: 'Şırıldayan dere ve yumuşak yapraklar' },
      { name: 'dev meşe ağacının sıcak gölgesi', emoji: '🌳', scene: 'Güvenli ve sakin meşe dalı' },
    ],
    openings: [
      (n, p) => `Güneş tepelerin arkasına saklanınca orman altın rengi yumuşak bir ışığa büründü. ${n} kendini ${p} içinde hayal etti. Toprak taze çam kokuyor, her yer güven veriyordu.`,
      (n, p) => `Akşam serinliği yaprakları usulca sallarken ${n}’in gözünde ${p} canlandı. Kuşlar çoktan yuvalarına dönmüş, orman tatlı bir uyku sessizliğine girmişti.`,
      (n, p) => `Gece yavaşça indiğinde ${p} minik ışıklarla aydınlandı. ${n} o ışıkları takip ederken içindeki tüm telaş yaprak gibi uçup gitti.`,
    ],
    reflections: [
      (n, c, ev) => `${c} yanına gelip oturdu. ${n} bugün ${ev}; dostu ona sevgiyle baktı. "Her ağaç yavaş yavaş büyür, sen de bugün çok güzel bir adım attın," diye fısıldadı.`,
      (n, c, ev) => `Yumuşacık yosunların üzerinde ${c} ile sohbet ettiler. Bugün ${ev} diye aklından geçince ${c}, "Şimdi kalbini dinlendirme vakti, her şey yolunda," dedi.`,
      (n, c, ev) => `${n} ile ${c} el ele dinlendi. Bugün ${ev} ama ormanın sıcak sessizliği her anıyı tatlı ve hafif bir rüyaya çeviriyordu.`,
    ],
    middles: [
      (c, p, s) => `Birlikte ${p} boyunca ağır ağır yürüdüler. Etrafa ${s} yayılıyor, ağaç dalları ninnili bir beşik gibi sallanıyordu.`,
      (c, p, s) => `${c} ile oturup ${s} dinlediler. Bütün orman canlıları esnemeye başlamış, ${p} sıcacık bir uyku battaniyesi gibi sakinleşmişti.`,
      (c, p, s) => `Yaprakların arasından ${s} duyuluyordu. ${p} içinde ne bir gürültü ne de bir korku vardı; sadece yumuşak bir akşam huzuru kalmıştı.`,
    ],
    breathings: [
      (n) => `${n} mis gibi çam kokusunu derin bir nefesle içine çekti ve yavaşça bıraktı. Elleri ve omuzları tamamen gevşedi.`,
      (n) => `${n} burnundan sakin bir nefes aldı, yavaşça verdi. İçindeki bütün düşünceler dere suyunda süzülen yapraklar gibi uzaklaştı.`,
      (n) => `Göz kapakları ağırlaşırken ${n} üç kez derin nefes aldı. Kalbi sakin, yüzü gülümser ve içi huzur doluydu.`,
    ],
    endings: [
      (n, c) => `Bütün orman şimdi uyudu. ${c} da yuvasına çekilip ${n}’e iyi geceler diledi. Mışıl mışıl uyu sevgili ${n}.`,
      (n, c) => `${n} sıcak yorganına sarıldı; dışarıda ${c} ona tatlı rüyalar gönderdi. İyi geceler ${n}.`,
      (n, c) => `Yıldızlar ağaç tepelerinde parlıyor. ${n} güvende, sıcak ve mutlu; ${c} sabaha kadar huzurla nöbet tutuyor.`,
    ],
  },
  deniz: {
    titles: [
      (n) => `${n} ve Uykucu Balina`,
      (n) => `${n}’in Sakin İnci Denizi`,
      (n) => `${n} ile Bilge Kaplumbağa`,
      (n) => `${n}’in Dalga Ninnisi`,
      (n) => `${n} ve Parlayan Deniz Kabuğu`,
    ],
    companions: [
      { name: 'nazik dev mavi balina', emoji: '🐋', sound: 'derin ve rahatlatıcı bir şarkı' },
      { name: 'bilge deniz kaplumbağası', emoji: '🐢', sound: 'yumuşak bir dalga fısıltısı' },
      { name: 'minik inci denizatı', emoji: '🫧', sound: 'baloncuk gibi hafif bir tını' },
      { name: 'pırıl pırıl deniz yıldızı', emoji: '⭐', sound: 'sakin bir sahil esintisi' },
    ],
    places: [
      { name: 'sakin mavi mercan koyu', emoji: '🌊', scene: 'Ay ışığında parlayan sakin koy' },
      { name: 'inci ışıklı deniz kabuğu evi', emoji: '🐚', scene: 'Sıcak ışıklı deniz kabuğu' },
      { name: 'yavaş sallanan dalga beşiği', emoji: '🫧', scene: 'Beşik gibi sallanan yumuşak sular' },
    ],
    openings: [
      (n, p) => `Ay ışığı denizin üzerine gümüş bir yol çizdi. ${n} gözlerini kapattığında ${p} usulca belirdi. Su ılık, berrak ve çok sakindi.`,
      (n, p) => `Akşam dalgaları kıyıya hafifçe dokunurken ${n} kendini ${p} içinde hayal etti. Günün bütün sesleri derin bir huzura dönüşmüştü.`,
    ],
    reflections: [
      (n, c, ev) => `${c} yumuşacık bir gülümsemeyle yaklaştı. ${n} bugün ${ev}; "Tıpkı sakin dalgalar gibi senin de dinlenmeye hakkın var," dedi.`,
      (n, c, ev) => `Birlikte suyun üzerinde süzüldüler. Bugün ${ev} ama ${c} her şeyin ne kadar güvenli ve güzel olduğunu hatırlattı.`,
    ],
    middles: [
      (c, p, s) => `${p} boyunca ${s} yayıldı. Balıklar yavaş yavaş mercanların arasına saklanıp uykuya daldı.`,
      (c, p, s) => `${c} ile birlikte ${s} dinlediler. Dalgalar tüm denizi bir beşik gibi usulca salladı.`,
    ],
    breathings: [
      (n) => `${n} derin bir nefes aldı, yavaşça bıraktı. Tüm düşünceler küçük birer su baloncuğu gibi yukarı süzülüp kayboldu.`,
      (n) => `${n} sakin dalgaların ritmine uyarak üç kez derin nefes aldı. Omuzları tamamen rahatladı ve gözleri ağırlaştı.`,
    ],
    endings: [
      (n, c) => `Şimdi ${n} sıcacık yatağında. ${c} uzaktan ona son bir iyi geceler fısıldadı. Mışıl mışıl uyu ${n}.`,
      (n, c) => `Deniz uyudu, dalgalar sustu. ${n} da ${c} gibi tatlı rüyalara daldı. İyi geceler.`,
    ],
  },
  bulut: {
    titles: [
      (n) => `${n} ve Pamuk Bulut`,
      (n) => `${n}’in Bulut Krallığı`,
      (n) => `${n} ile Ay Yastığı`,
      (n) => `${n}’in Gökkuşağı Rüyası`,
    ],
    companions: [
      { name: 'tombul pamuk bulut', emoji: '☁️', sound: 'yumuşacık bir esinti ninnisi' },
      { name: 'minik beyaz güvercin', emoji: '🕊️', sound: 'sakin bir kanat fısıltısı' },
      { name: 'sıcak ışıklı yıldız perisi', emoji: '🌟', sound: 'tatlı bir çıngırak melodisi' },
    ],
    places: [
      { name: 'pamuk yastıklı bulut bahçesi', emoji: '☁️', scene: 'Gökyüzünde yumuşacık yastıklar' },
      { name: 'ay ışığından sıcacık köprü', emoji: '🌙', scene: 'Sarı ışıkla parlayan bulut köprü' },
      { name: 'uyuyan gökkuşağı tepesi', emoji: '🌈', scene: 'Pastel renkli sakin tepe' },
    ],
    openings: [
      (n, p) => `Gece olduğunda ${n} kendini ${p} üzerinde hayal etti. Altındaki her şey yastık kadar yumuşak, etrafı ay ışığı kadar sıcaktı.`,
      (n, p) => `Yıldızlar ışıklarını yakarken ${p} yavaşça ${n}’in penceresine yaklaştı. Tatlı bir uyku yolculuğu başlamıştı.`,
    ],
    reflections: [
      (n, c, ev) => `${c} gelip ${n}’in yanına kıvrıldı. Bugün ${ev}; "Bugün harikaydın, şimdi pamuk gibi hafif olma vakti," diye fısıldadı.`,
      (n, c, ev) => `${n} ile ${c} yan yana gökyüzünü izledi. Bugün ${ev} ama artık kalbi sıcacık ve huzur doluydu.`,
    ],
    middles: [
      (c, p, s) => `${p} üzerinde süzülürken ${s} duyuluyordu. Tüm bulutlar esneyerek yorgan gibi birbirine sokuldu.`,
      (c, p, s) => `${c} ile birlikte ${s} dinlediler. Gökyüzündeki her şey tüy kadar hafif ve sessizdi.`,
    ],
    breathings: [
      (n) => `${n} derin bir nefes aldı, yavaşça verdi. Vücudu bir bulut kadar hafifledi, gözleri tatlı bir uykuyla kapandı.`,
      (n) => `${n} burnundan yumuşak bir nefes alıp bıraktı. Tüm yorgunluk sıcak bir esintiyle uçup gitti.`,
    ],
    endings: [
      (n, c) => `Şimdi ${n} sıcacık yatağında, ${c} da penceresinde nöbette. İyi geceler ${n}, tatlı rüyalar.`,
      (n, c) => `Pamuk bulutlar sabaha kadar ${n}’i sarıp ısıtacak. ${c} iyi geceler diledi, mışıl mışıl uyu.`,
    ],
  },
  dinozor: {
    titles: [
      (n) => `${n} ve Uykulu Dinozor`,
      (n) => `${n}’in Nazik Devler Vadisi`,
      (n) => `${n} ile Minik Brontozor`,
      (n) => `${n}’in Yıldızlı Dinozor Kampı`,
    ],
    companions: [
      { name: 'uzun boyunlu nazik dinozor', emoji: '🦕', sound: 'yumuşak yaprak çiğneme sesi' },
      { name: 'minik yeşil yavru dinozor', emoji: '🦖', sound: 'tatlı ve sakin bir esneme' },
      { name: 'sıcak kanatlı vadi kuşu', emoji: '🦤', sound: 'ılık bir akşam melodisi' },
    ],
    places: [
      { name: 'ılık eğrelti otlu vadi', emoji: '🌿', scene: 'Ay ışığında dingin dinozor vadisi' },
      { name: 'sarı yıldızlı göl kenarı', emoji: '🏞️', scene: 'Göl üzerinde parlayan yıldızlar' },
      { name: 'yumuşak yosunlu dinlenme tepesi', emoji: '🦕', scene: 'Huzurla uyuyan nazik devler' },
    ],
    openings: [
      (n, p) => `Güneş tepelerin ardından inerken ${n} kendini ${p} içinde buldu. Hava ılıktı ve tüm dev dostlar çoktan uykuya hazırlanmıştı.`,
      (n, p) => `Gece yıldızları belirdiğinde ${p} altın gibi parladı. ${n} yavaşça gülümsedi ve günün yorgunluğunu geride bıraktı.`,
    ],
    reflections: [
      (n, c, ev) => `${c} kocaman ama şefkatli gözleriyle ${n}’e baktı. Bugün ${ev}; "Bazen devler bile dinlenmek ister, bugün harika bir iş çıkardın," dedi.`,
      (n, c, ev) => `${n} ile ${c} yan yana oturdu. Bugün ${ev} diye hatırlayınca kalbi sıcacık ve cesur hissetti.`,
    ],
    middles: [
      (c, p, s) => `${p} boyunca ${s} yayıldı. Tüm dinozorlar yumuşacık otların üzerine kıvrılıp esnedi.`,
      (c, p, s) => `${c} ağır adımlarla ilerlerken ${s} ninni gibi duyuluyordu. Vadide sadece derin bir huzur vardı.`,
    ],
    breathings: [
      (n) => `${n} burnundan derin bir nefes aldı, yavaşça verdi. İçindeki her heyecan sakinleşip yumuşadı.`,
      (n) => `${n} vadi esintisiyle birlikte üç kez derin nefes aldı. Göz kapakları tatlıca ağırlaştı.`,
    ],
    endings: [
      (n, c) => `Şimdi ${n} sıcacık yatağında. ${c} uzaktan ona iyi geceler fısıldadı. Mışıl mışıl uyu ${n}.`,
      (n, c) => `Bütün vadi derin uykuda. ${c} ve yıldızlar sabaha kadar ${n}’i koruyacak.`,
    ],
  },
  sato: {
    titles: [
      (n) => `${n}’in Yıldızlı Şatosu`,
      (n) => `${n} ve Fenerli Kule`,
      (n) => `${n} ile Uyuyan Unicorn`,
      (n) => `${n}’in Masal Avlusu`,
    ],
    companions: [
      { name: 'gümüş yeleli unicorn', emoji: '🦄', sound: 'ince bir kristal çınlaması' },
      { name: 'sarı pelerinli küçük baykuş', emoji: '🦉', sound: 'tatlı bir gece şarkısı' },
      { name: 'ışıklı küçük peri dostu', emoji: '🧚', sound: 'yumuşak bir melodi fısıltısı' },
    ],
    places: [
      { name: 'fenerli yıldız kulesi', emoji: '🏰', scene: 'Sıcak fener ışıklı sakin şato' },
      { name: 'ay ışıklı gül avlusu', emoji: '🌙', scene: 'Parıldayan sakin şato avlusu' },
      { name: 'kadife perdeli uyku odası', emoji: '🕯️', scene: 'Huzurlu ve sıcak şato odası' },
    ],
    openings: [
      (n, p) => `Şatonun pencerelerinde sarı fenerler yanarken ${n} kendini ${p} içinde hayal etti. Her şey sakin, ılık ve masal gibiydi.`,
      (n, p) => `Gece olduğunda ${p} gümüş yıldızlarla süslendi. ${n}’i en huzurlu uyku saati karşıladı.`,
    ],
    reflections: [
      (n, c, ev) => `${c} zarifçe yanına geldi. Bugün ${ev}; "Senin gibi cesur ve nazik bir kalp şimdi huzurla dinlenmeli," diye fısıldadı.`,
      (n, c, ev) => `${n} ile ${c} pencereden yıldızlara baktı. Bugün ${ev} ama artık bütün gün güvenle tamamlanmıştı.`,
    ],
    middles: [
      (c, p, s) => `${p} içinde ${s} yankılandı. Şatonun bütün kuleleri ışıklarını kısıp uykuya hazırlandı.`,
      (c, p, s) => `${c} ile birlikte ${s} dinlediler. Yıldızlar avlunun üzerinde sessizce dans ediyordu.`,
    ],
    breathings: [
      (n) => `${n} derin bir nefes aldı, yavaşça bıraktı. Yumuşacık yastığına başını yasladı.`,
      (n) => `Fener ışığı sönerken ${n} üç kez sakin nefes aldı ve omuzlarını tamamen gevşetti.`,
    ],
    endings: [
      (n, c) => `Şimdi ${n} sıcacık yatağında, ${c} da kapıda nöbette. İyi geceler ${n}, tatlı rüyalar.`,
      (n, c) => `Masal şatosu derin bir uykuya daldı. ${n} sabaha kadar huzurla uyuyacak.`,
    ],
  },
  tren: {
    titles: [
      (n) => `${n}’in Rüya Treni`,
      (n) => `${n} ve Altın Vagon`,
      (n) => `${n} ile Gece Ekspresi`,
      (n) => `${n}’in Yıldızlı Yolculuğu`,
    ],
    companions: [
      { name: 'güler yüzlü kondüktör ayı', emoji: '🧸', sound: 'yumuşak bir çuf çuf ritmi' },
      { name: 'sarı şapkalı küçük tilki', emoji: '🦊', sound: 'sakin rayların tıkırtısı' },
      { name: 'uykulu vagon kedisi', emoji: '🐱', sound: 'huzurlu bir mırlama' },
    ],
    places: [
      { name: 'altın lambalı sıcak vagon', emoji: '🚂', scene: 'Yıldızların altında süzülen rüya treni' },
      { name: 'uyuyan karlı dağ vadisi', emoji: '🏔️', scene: 'Ay ışığında sakin dağ manzarası' },
      { name: 'yıldız köprüsü istasyonu', emoji: '🌌', scene: 'Gece göğünde ışıklı istasyon' },
    ],
    openings: [
      (n, p) => `Akşamın en sakin saatinde ${n} kendini ${p} içinde buldu. Tren hiçbir yere acele etmeden yumuşacık raylarda süzülüyordu.`,
      (n, p) => `Dışarıda yıldızlar akarken ${p} sıcacık bir ışıkla parladı. ${n} pencereden geceyi izleyip gülümsedi.`,
    ],
    reflections: [
      (n, c, ev) => `${c} biletini kontrol eder gibi göz kırptı. Bugün ${ev}; "Bu yolculukta en güzel yer dinlenme durağıdır," dedi.`,
      (n, c, ev) => `${n} ile ${c} yan yana oturdu. Bugün ${ev} diye aklından geçince kalbi tüy gibi hafifledi.`,
    ],
    middles: [
      (c, p, s) => `Tren ${p} boyunca ilerlerken ${s} ninni gibi duyuluyordu. Tüm yolcular çoktan esnemeye başlamıştı.`,
      (c, p, s) => `${c} pencereleri usulca örttü; dışarıdan gelen ${s} herkesi tatlı bir uykuya çağırıyordu.`,
    ],
    breathings: [
      (n) => `${n} trenin sakin ritmine uyarak derin bir nefes aldı ve yavaşça verdi. Göz kapakları ağırlaştı.`,
      (n) => `${n} yumuşacık koltuğuna yaslandı, üç kez sakin nefes aldı ve tamamen gevşedi.`,
    ],
    endings: [
      (n, c) => `Rüya treni usulca ${n}’in yatağına vardı. ${c} iyi geceler diledi; mışıl mışıl uyu ${n}.`,
      (n, c) => `Yıldızlı raylar sabaha kadar sessiz kalacak. ${n} sıcacık yorganında tatlı rüyalara daldı.`,
    ],
  },
  ciftlik: {
    titles: [
      (n) => `${n} ve Pamuk Koyunlar`,
      (n) => `${n}’in Sakin Çiftliği`,
      (n) => `${n} ile Uykulu Kuzu`,
      (n) => `${n}’in Ay Işıklı Bahçesi`,
    ],
    companions: [
      { name: 'yumuşacık beyaz kuzu', emoji: '🐑', sound: 'tatlı bir melodi ve cırcır böceği sesi' },
      { name: 'pofuduk çiftlik köpeği', emoji: '🐶', sound: 'sakin bir nefes ve rüzgar hışırtısı' },
      { name: 'sarı kanatlı küçük civciv', emoji: '🐥', sound: 'yumuşak bir cik cik ninnisi' },
    ],
    places: [
      { name: 'ılık saman kokulu küçük ahır', emoji: '🏡', scene: 'Ay ışığında huzurlu çiftlik' },
      { name: 'altın başaklı uyku tarlası', emoji: '🌾', scene: 'Rüzgarda sallanan sakin başaklar' },
      { name: 'yıldızlı bahçe çiti', emoji: '🌙', scene: 'Yıldızların altında uyuyan kuzular' },
    ],
    openings: [
      (n, p) => `Güneş batıp çiftlik sessizleştiğinde ${n} kendini ${p} içinde hayal etti. Hava ılık, gökyüzü yıldızlarla doluydu.`,
      (n, p) => `Cırcır böcekleri ninniye başladığında ${p} huzurlu bir ışığa büründü. ${n} derin bir rahatlama hissetti.`,
    ],
    reflections: [
      (n, c, ev) => `${c} gelip ${n}’in yanına sokuldu. Bugün ${ev}; "Çok güzel bir gün geçirdin, şimdi mışıl mışıl dinlenme vakti," dedi.`,
      (n, c, ev) => `${n} ile ${c} yıldızları saydı. Bugün ${ev} ama artık her şey sakin ve güvendeydi.`,
    ],
    middles: [
      (c, p, s) => `${p} boyunca ${s} duyuluyordu. Koyunlar tek tek yumuşacık gözlerini kapatıp uykuya daldı.`,
      (c, p, s) => `${c} ile oturup ${s} dinlediler. Çiftlikteki her canlı sıcacık yuvasında dinleniyordu.`,
    ],
    breathings: [
      (n) => `${n} temiz akşam havasını derin bir nefesle içine çekti ve yavaşça verdi. Omuzları yumuşadı.`,
      (n) => `${n} üç tane pamuk koyun sayarak sakin nefes aldı. Gözleri tatlı bir uykuyla kapandı.`,
    ],
    endings: [
      (n, c) => `Şimdi ${n} sıcacık yatağında, ${c} da kendi yuvasında uyudu. İyi geceler ${n}.`,
      (n, c) => `Bütün çiftlik şimdi derin uykuda. Yıldızlar sabaha kadar ${n}’e tatlı rüyalar getirecek.`,
    ],
  },
};

function shortenForYoung(text: string): string {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  return sentences.slice(0, 2).join(' ');
}

function buildPersonalizedDemoStory(input: StoryInput): Story {
  const name = input.cocukAdi.trim() || 'Küçük Yıldız';
  const age = input.yas;
  const eventClean = normalizeEvent(input.gununOlayi);
  const theme = THEME_MAP[input.tema];
  const vars = THEME_VARIATIONS[input.tema] || THEME_VARIATIONS.uzay;
  const recentTitles = loadRecentTitles();

  const titleFn = pickRandom(vars.titles, (fn) => recentTitles.includes(fn(name)));
  const baslik = titleFn(name);
  rememberTitle(baslik);

  const companion = pickRandom(vars.companions);
  const place = pickRandom(vars.places);
  const openingRaw = pickRandom(vars.openings)(name, place.name);
  const reflectionRaw = pickRandom(vars.reflections)(name, companion.name, eventClean);
  const middleRaw = pickRandom(vars.middles)(companion.name, place.name, companion.sound);
  const breathingRaw = pickRandom(vars.breathings)(name);
  const endingRaw = pickRandom(vars.endings)(name, companion.name);

  const isYoung = age <= 4;

  const sayfalar: StoryPage[] = [
    {
      sayfaNo: 1,
      baslik: 'Sayfa 1',
      metin: isYoung ? shortenForYoung(openingRaw) : openingRaw,
      resimEmojisi: place.emoji,
      sahneNotu: place.scene,
    },
    {
      sayfaNo: 2,
      baslik: 'Sayfa 2',
      metin: isYoung ? shortenForYoung(reflectionRaw) : reflectionRaw,
      resimEmojisi: companion.emoji,
      sahneNotu: `${name} ve ${companion.name}`,
    },
    {
      sayfaNo: 3,
      baslik: 'Sayfa 3',
      metin: isYoung ? shortenForYoung(middleRaw) : middleRaw,
      resimEmojisi: theme.ambientEmojis[2] || '✨',
      sahneNotu: `${place.name} içinde sakin yolculuk`,
    },
    {
      sayfaNo: 4,
      baslik: 'Sayfa 4',
      metin: isYoung ? shortenForYoung(breathingRaw) : breathingRaw,
      resimEmojisi: '🌙',
      sahneNotu: 'Derin nefes ve gevşeyen omuzlar',
    },
    {
      sayfaNo: 5,
      baslik: 'Sayfa 5',
      metin: isYoung ? shortenForYoung(endingRaw) : endingRaw,
      resimEmojisi: '😴',
      sahneNotu: 'Sıcacık yatakta huzurlu uyku',
    },
  ];

  return {
    id: createStoryId(),
    baslik,
    altBaslik: `${name} için ${theme.label.toLocaleLowerCase('tr-TR')} temalı ${age} yaş uyku masalı`,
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
 * 3) Anahtar yoksa ya da bağlantı sağlanamazsa zengin çeşitlilikli yerleşik masal motoru çalışır.
 */
export async function generateBedtimeStory(
  input: StoryInput,
  clientApiKey?: string
): Promise<{ story: Story; warning?: string }> {
  const prompt = buildStoryPrompt(input);

  // 1) Sunucu tarafı Vercel API (üretimde ve APK'da API anahtarını sunucuda gizli tutar)
  let serverError = '';
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22000);
    const serverRes = await fetch(`${API_BASE_URL}/api/generate-story`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(input),
    }).finally(() => window.clearTimeout(timeoutId));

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
      serverError = 'Sunucu eksik masal yanıtı döndürdü.';
    } else {
      const errJson = await serverRes.json().catch(() => null);
      serverError = errJson?.error || `Sunucu hatası (${serverRes.status})`;
    }
  } catch (err) {
    serverError = err instanceof Error ? err.message : 'Sunucuya bağlanılamadı.';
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

  // 3) Zengin Çeşitlilikli Yerleşik Masal Motoru (Gemini API başarısızsa net uyarı göster)
  await new Promise((resolve) => setTimeout(resolve, 450));
  return {
    story: buildPersonalizedDemoStory(input),
    warning: serverError
      ? `Yapay zeka servisi yerine yerleşik masal motoru kullanıldı: ${serverError}`
      : 'Yapay zeka bağlantısı için Ayarlar veya Vercel ortam değişkenlerinde GEMINI_API_KEY tanımlı olmalıdır.',
  };
}
