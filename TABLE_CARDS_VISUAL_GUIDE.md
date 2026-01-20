# 🎨 MASA KARTLARI - GÖRSEL REHBER & ÖZELLİKLER

## 📺 GÖRSEL TASARIM

### 1. DURUM GÖRSELLERI

#### Boş Masa (Empty - Slate)
```
┌──────────────────────────┐
│     Slate Gray BG        │
│   ┌──────────────────┐   │
│   │       24         │   │
│   │   (Masa Num.)    │   │
│   │        ⊕         │   │
│   │   (Plus İkonu)   │   │
│   └──────────────────┘   │
│                          │
│    Boş Masa              │
│ Müşteri bekliyor         │
│                          │
│   Shadow: Hafif          │
│  Hover: Scale 1.05       │
└──────────────────────────┘

Renk Kodu: #94A3B8 → #64748B (Slate)
Kullanım: Müşteri bekleme masaları
```

#### Rezerve Masa (Reserved - Blue)
```
┌──────────────────────────┐
│      Blue BG             │
│   ┌──────────────────┐   │
│   │       18         │   │
│   │   (Masa Num.)    │   │
│   │        ⏳        │   │
│   │ (Hourglass İkonu)│   │
│   └──────────────────┘   │
│                          │
│      TOPLAM              │
│      35.50 ₺             │
│                          │
│   🕐 0dk (yeni)          │
│                          │
└──────────────────────────┘

Renk Kodu: #60A5FA → #3B82F6 (Blue)
Kullanım: Yeni sipariş alan masalar
```

#### İşlem Yapılan (In Progress - Amber)
```
┌──────────────────────────────┐
│      Amber BG                │
│   ┌──────────────────┐   [~] │
│   │       12         │   [~] │
│   │   (Masa Num.)    │   [~] │
│   │        🍽️       │   [~] │  
│   │ (Servis Tabağı)  │       │
│   │   (Pulse Ring)   │       │
│   └──────────────────┘       │
│                              │
│       TOPLAM                 │
│       150.00 ₺               │
│                              │
│   🕐 1s 45dk                 │
│                              │
└──────────────────────────────┘

Renk Kodu: #FBBF24 → #F59E0B (Amber)
Kullanım: Müşteri yemek yiyen masalar
Efekt: Pulse ring döner, animasyonlu saat
```

#### Ödeme Bekleyen (Payment - Red/Orange)
```
┌──────────────────────────────┐
│   Red/Orange BG (Pulsing)    │  [pulse shadow]
│   ┌──────────────────┐   🔴  │  [pulse]
│   │        3         │   🔴  │  [pulse]
│   │   (Masa Num.)    │   🔴  │
│   │        💵       │       │
│   │ (Dollar İkonu)   │       │
│   │  (Pulse Ring)    │       │
│   └──────────────────┘       │
│                              │
│       TOPLAM                 │
│      1250.50 ₺               │
│                              │
│   🕐 45s 30dk                │
│                              │
│ 🔔 ÖDEME BEKLİYOR            │
│   (Titreyen Badge)           │
└──────────────────────────────┘

Renk Kodu: #EF4444 → #F97316 (Red/Orange)
Kullanım: Ödeme yapacak masalar
Efekt: Pulsating shadow, titreyen badge
```

---

## 🎬 ANİMASYON DETAYLARİ

### ENTRY ANIMASYONU (Sayfa Yükleme)
```
Frame 0:    Opacity: 0    Y: 20px
            ├─────────────────→ (Fade In + Slide Up)
Frame 400:  Opacity: 1    Y: 0px ✓
```
**Efekt:** Masalar sayfaya teker teker, yukarı kayarak gelir  
**Süresi:** 400 millisaniye  
**Easing:** EaseOut (hızlıdan yavaşa)

### HOVER ANIMASYONU (Fare Üzerine)
```
Normal State:
  Scale: 1.0
  Shadow: Normal (shadow-xl)
  ↓
Hover State:
  Scale: 1.05 (+5%)
  Shadow: Derin (shadow-2xl)
  ↓
  Duration: 300ms (Spring stiffness: 300)
```
**Efekt:** Kart hafifçe büyür, gölge derinleşir  
**Başladığında:** Mouse üzerine gelindiğinde  
**Bittiğinde:** Mouse çekilince geri döner

### TAP ANIMASYONU (Tıklama)
```
Tap State:
  Scale: 0.95 (-5%)
  Duration: 100ms
  ↓
  (Tıklanma bitince Hover state'e döner)
```
**Efekt:** Kart tıklandığında hafifçe içe doğru basılır  
**Geri Dönüş:** Tık bitince hızlıca original boyuta döner

### PULSE ANIMASYONU (Ödeme Bekleyen)
```
0%:  Box-Shadow: 0 0 0 0 rgba(244, 114, 14, 0.4)
     ├─────────────────────────→
50%: Box-Shadow: (aynı, max durumda)
     ├─────────────────────────→
100%: Box-Shadow: 0 0 0 10px rgba(244, 114, 14, 0)
      ↻ (Başa döner, sonsuz loop)
```
**Efekt:** Turuncu gölge dışarı doğru yayılır, sonra kaybolur  
**Süresi:** 2 saniye (loop)  
**Kullanım:** Ödeme bekleyen masalar (balance >= 200)

### SHIMMER ANIMASYONU (Tüm Kartlar)
```
0ms:   background-position: -1000px 0
       ├─────────────────────────────→ (Beyaz gradient soldan sağa)
1500ms: background-position: 0px 0
       ├─────────────────────────────→
3000ms: background-position: 1000px 0
        ↻ (Başa döner, sonsuz loop)
```
**Efekt:** Hafif beyaz gradient kartın üzerinde soldan sağa kaymaca  
**Süresi:** 3 saniye (loop)  
**Amaç:** Glassmorphism efektini güçlendir

### İKON ANİMASYONLARI

#### Masa Numarası Dairesi
```
Initial:  Scale: 0
Animate:  Scale: 1
Type:     Spring (stiffness: 200)
Delay:    0.1s
Efekt:    Pop çıkar gibi görünür
```

#### Zamanlandırıcı İkonu
```
Duration: 2 saniye
Animate:  0° → 360° → 0° (sonsuz)
Efekt:    Saat ikonu döner
```

#### Ödeme Badge İkonu
```
Duration: 1 saniye
Animate:  Scale(1) → Scale(1.2) → Scale(1) (sonsuz)
Efekt:    Para ikonu titrer, dikkat çeker
```

#### Sağ Alt Durum İkonu
```
Initial:  Scale: 0
Animate:  Scale: 1
Type:     Spring (stiffness: 250)
Delay:    0.2s
Efekt:    Yavaş yavaş belirir, pop gibi
```

---

## 🌈 RENK PALETLERİ

### Boş Masa (Slate)
```
Ana Renk:        #E2E8F0 (Slate-300)
Gradient Son:    #475569 (Slate-700)
Sınır:           #64748B (Slate-600)
Text:            #334155 (Slate-800)
Opacity:         80% (hafif soluk)
```

### Rezerve Masa (Blue)
```
Ana Renk:        #60A5FA (Blue-400)
Gradient Son:    #2563EB (Blue-600)
Sınır:           #1E40AF (Blue-800)
Text:            #FFFFFF (White)
Opacity:         95% (canlı)
```

### İşlem Yapılan (Amber)
```
Ana Renk:        #FBBF24 (Amber-400)
Gradient Son:    #D97706 (Amber-600)
Sınır:           #92400E (Amber-900)
Text:            #FFFFFF (White)
Opacity:         95% (canlı)
Efekt:           Pulse ring (beyaz daire titrer)
```

### Ödeme Bekleyen (Red/Orange)
```
Ana Renk:        #EF4444 (Red-500)
Gradient Son:    #EA580C (Orange-600)
Sınır:           #7C2D12 (Orange-900)
Text:            #FFFFFF (White)
Opacity:         95% (çok canlı)
Efekt:           Pulsating shadow (kırmızı aura titrer)
```

---

## 📱 EKRAN BOYUTLARINDA GÖRÜNTÜ

### Desktop (1920x1080)
```
┌─ 4 Sütunlu Grid
│
├─ [Masa 1] [Masa 2] [Masa 3] [Masa 4]
│
├─ [Masa 5] [Masa 6] [Masa 7] [Masa 8]
│
└─ [Seçili Masa]  (2x2 boyutu)
   └─ [Full Payment Panel]
```
- Masa kartları büyük
- Hover efektleri keskin
- Gölgeler derin
- Animasyonlar hızlı (60fps)

### Tablet (768x1024)
```
┌─ 3 Sütunlu Grid (landscape) / 2 Sütunlu (portrait)
│
├─ [Masa 1] [Masa 2] [Masa 3]
│
├─ [Masa 4] [Masa 5] [Masa 6]
│
└─ [Seçili Masa]
   └─ [Payment Panel - Scroll]
```
- Orta boyutlu kartlar
- Touch-friendly (45x45px tap area)
- Hover'da scale: 1.03
- Swipe gesture desteği

### Mobil (375x812)
```
┌─ 2 Sütunlu Grid (landscape) / 1 Sütunlu (portrait)
│
├─ [Masa]
│ [Masa]
│
├─ [Masa]
│ [Masa]
│
└─ [Seçili Masa - Full Screen]
   └─ [Payment Panel]
```
- Küçük kartlar, büyük hitbox
- Tap animasyonu 100ms
- Swipe gesture daha duyarlı
- Hafif gölgeler (perf)

---

## 🎯 ÖZELLİKLERİN İŞLEVİ

### 1. Glassmorphism Background
```
Neden?   Profesyonel, modern görünüm
Nasıl?   backdrop-filter: blur(10px) + bg-white/10
Efekt?   Yumuşak, saydam, ışık geçiriyor
```

### 2. Durum Bazlı Renkler
```
Neden?   Masa durumunu hiçbir yazı okumadan anlarsın
Nasıl?   Balance değerine göre renk seçilir
Efekt?   Gözle kolay ayırt, sezgisel
```

### 3. Zamanlandırıcı
```
Nedir?   Masa kaç dakıdır dolu gösterisi
Neden?   Yönetici kaç dakıdır masa doluysa bilsin
Nasıl?   opened_at zamanından itibaren hesapla
```

### 4. Puls Efekti
```
Nedir?   Ödeme bekleyen masalar titreşir
Neden?   Yönetici ödeme yapılması gereken masaları görsün
Nasıl?   Turuncu gölge dışarı genişler, tekrar daralır
```

### 5. İkonlar
```
⊕      Boş masa       (Plus işareti)
⏳      Rezerve masa   (Kum saati)
🍽️      Dolu masa      (Servis tabağı)
💵      Ödeme bekleniyor (Para işareti)
```

---

## 💻 KEYBOARD NAVIGATION

```
Tab:        Masa kartları arasında gezinme
Enter:      Seçili masayı aç
Esc:        Seçili masayı kapat
Delete:     Boş masayı sil (admin)
```

---

## 👆 TOUCH GESTURES

```
Tap:        Masayı seç / Detayları gör
Long Tap:   (Opsiyonal) Menü aç
Swipe Left: Boş masa silme (geçirmek)
Swipe Right: Silme iptal et
```

---

## ⚡ PERFORMANS ÖZELLIKLERI

```
60fps              Smooth animasyonlar
GPU Accelerated    Transform kullanarak hızlı
Memoized          Gereksiz re-render yok
Lazy Loaded       Görünür alanı dışında ağır
Touch Optimized   300ms tap, 60ms hover
```

---

## 🎬 USERflow EXAMPLE

### Senaryo 1: Masa Seçme
```
1. Sayfa yükleniyor
   ├─ Masalar entry animasyonu ile ekrana gelir
   └─ Slide up + fade in (400ms)

2. Yönetici masa 5'i görmek istiyor
   ├─ Mouse: Masa 5'in üzerine gelir
   ├─ Efekt: Kart 1.05x büyür, gölge artar (300ms)
   └─ Cursor pointer olur

3. Yönetici masaya tıklıyor
   ├─ Efekt: Kart 0.95x küçülür (100ms)
   ├─ Masa detayları seçili görünüme geçer (2x2 boyut)
   └─ Payment panel yüklenir

4. Yönetici "Seç" butonunu tıklıyor
   ├─ Efekt: Payment panel açılır
   └─ Masa detayları gösterilir
```

### Senaryo 2: Ödeme Bekleniyor
```
1. Müşteri yemek yedi, ödeme alındı
   ├─ Balance: 1250.50 ₺
   └─ Status: Payment

2. Sistem otomatik olarak
   ├─ Rengi Red/Orange'e çevirir
   ├─ Pulsating shadow eklenir
   └─ ÖDEME BEKLİYOR badge'i gösterilir

3. Gölge animasyonu başlar
   ├─ Turuncu ışık dışarı yayılır (0ms)
   ├─ 2 saniyede tekrar daralır
   └─ Sonsuz loop (Yönetici ödeyi alana kadar)

4. Yönetici ödemeyi alıyor, masayı boşaltıyor
   ├─ Balance: 0 ₺
   └─ Renk Slate'e, efektler durur
```

### Senaryo 3: Mobil Cihazda
```
1. Yönetici mobil cihazdan sisteme bağlanıyor
   ├─ 1-2 sütunlu grid
   └─ Kartlar portraytte 1x1

2. Masaya tap ediyor
   ├─ Efekt: Scale 0.95 (100ms - hızlı)
   └─ Detaylar full screen açılır

3. Swipe left yapıyor (boş masa silme)
   ├─ Kartlar sola 80px kaydırılır
   ├─ Arka tarafta delete butonu belirir
   └─ Swipe right ile iptal edilir
```

---

## 🎨 CUSTOMIZATION EXAMPLES

### Renkler Değiştirmek
```javascript
// src/App.jsx içinde getTableStatusStyle() fonksiyonu

// Mevcut: Red/Orange
// Yeni: Purple/Pink
return {
  bg: 'from-purple-500 to-pink-500',
  border: 'border-purple-600',
  // ...
}
```

### Animasyon Hızını Değiştirmek
```javascript
// containerVariants
transition: { duration: 0.6 } // 400ms → 600ms daha yavaş

// cardVariants hover
transition: { duration: 0.5, type: "spring", stiffness: 200 }
// Daha yavaş, daha "yumuşak" spring
```

### İkonları Değiştirmek
```javascript
import { Pizza } from "lucide-react"; // Yeni icon

// UtensilsCrossed yerine Pizza kulllan
const TableStatusIcon = () => {
  return <Pizza size={32} />;
}
```

---

## ✅ QUALITY CHECKLIST

- [x] Glassmorphism efekti görünüyor
- [x] 4 durum rengi doğru
- [x] Entry animasyonu smooth
- [x] Hover scale çalışıyor
- [x] Tap efekti hissediliyor
- [x] Puls animasyonu ödeme masalarda
- [x] Zamanlandırıcı doğru hesaplıyor
- [x] İkonlar uygun gösterildi
- [x] Mobilde responsive
- [x] 60fps stable (desktop)
- [x] Hiçbir hata yok
- [x] Touch gestures çalışıyor

---

🎨 **Masa kartları artık profesyonel, canlı ve keyifli bir arayüze dönüştürülmüştür!**
