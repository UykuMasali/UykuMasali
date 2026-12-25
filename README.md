# YıldızMasal — Kişiselleştirilmiş Uyku Masalı Üretici (Web + PWA + Mobil)

Ebeveynin sadece **3 bilgi** (çocuğun adı & yaşı, günün küçük olayı, tema) girerek **5 sayfalık, sakinleştirici ve sesli okunan** özgün uyku masalı oluşturabileceği gece dostu hikaye kitabı uygulaması.

## Özellikler
- **Gece Dostu Tasarım:** Koyu lacivert (`#0B1026`) / sıcak sarı (`#F6C453`) palet, kırpışan yıldızlı arka plan ve tek dokunuşla **Sıcak Gece Işığı** filtresi.
- **Yaşa Özel Masal Motoru (Gemini API):** 3–4 yaş (kısa & ritmik), 5–6 yaş (akıcı & sıcak) ve 7–8 yaş (zengin & empatik) için otomatik cümle uzunluğu ayarı ve `{ baslik, altBaslik, sayfalar[] }` JSON çıktısı.
- **Anında Çalışan Demo Modu:** Gemini API anahtarı henüz girilmemişken bile **4 Yaş** ve **7 Yaş** farkını gösteren kişiselleştirilmiş uyku masalları üretir.
- **Sesli Okuma (Web Speech API):** Tek dokunuşla **Sesli Oku / Durdur**, Türkçe ses seçimi, sakin okuma hızı ayarı ve **otomatik sayfa çevirme**.
- **Web + Mobil Deneyim:** Telefonlarda sağa/sola kaydırarak sayfa çevirme (swipe), klavye ok tuşları, **PWA** (“Ana Ekrana Ekle”) ve **Capacitor** ile Android/iOS derleme desteği.
- **Gelir Modeli & Arşiv:** İlk 2 masal ücretsiz, Pro abonelik önizlemesi (99 TL / ay · \$4.99 / ay), yerel masal arşivi ve **A5 Yazdırılabilir PDF Kitapçık**.

## Kurulum ve Çalıştırma
```bash
npm install
npm run dev
```

## Gemini API Bağlantısı
1. **Önerilen (Vercel Sunucu Tarafı):** Vercel panelinde `GEMINI_API_KEY` ortam değişkenini ekleyin. `api/generate-story.ts` anahtarı güvenli biçimde sunucuda kullanır.
2. **Hızlı Test (Tarayıcı):** Uygulama içindeki **Ayarlar (Dişli)** ikonuna tıklayıp kendi Gemini API anahtarınızı girebilirsiniz (yalnızca cihazınızda saklanır).

## Vercel'e Yayınlama
1. Projeyi GitHub'a yükleyin ve Vercel'e bağlayın.
2. Environment Variables bölümüne `GEMINI_API_KEY` ekleyin.
3. Deploy butonuna basın (`vercel.json` hazır).

## Mobil Uygulama (Android / iOS)
Capacitor yapılandırması (`capacitor.config.ts`) hazırdır:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npm run cap:android   # Android Studio projesini oluşturur
npm run cap:ios       # Xcode projesini oluşturur
```
