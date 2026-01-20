# 📊 VARDIYA BAŞI-SONU STOK MUTABAKATASI - KÜLLİ UYGULAMA REHBERI

**Tarih:** 17 Ocak 2026  
**Bileşen:** ShiftInventoryComparisonChart + Kategori Filtresi  
**Status:** ✅ PRODUCTION-READY

---

## 🎯 Sistem Özeti

### 📈 Grafik Bileşeni
- **Nerede:** Uygulamada sol sidebar'ın stok durumu altında
- **Ne Gösterir:** Vardiya başı vs. vardiya sonu stok karşılaştırması
- **Kim Kullanır:** Tüm personel + Admin (vardiya kontrolü)

---

## 🛠️ KUR VE BAŞLAT

### 1. Gereksinimler
✅ recharts (zaten kurulu)
✅ App.jsx (bileşen buraya eklendi)
✅ Supabase shifts tablosu (start_inventory, end_inventory JSON)

### 2. Başlatma
```bash
npm run dev
# http://localhost:5173 aç
# Sol sidebar → Stok Durumu widget'ın altında grafiği gör
```

### 3. Test Veri Oluştur
```sql
-- Vardiya başı (open shift)
INSERT INTO shifts (start_time, start_inventory, user_id)
VALUES (
  NOW(),
  '[{"id":1,"name":"Rakı","stock":50,"price":120,"category":"bar"}]'::jsonb,
  'user_id'
);

-- Vardiya sonu (close shift)
UPDATE shifts 
SET end_time = NOW(),
    end_inventory = '[{"id":1,"name":"Rakı","stock":35,"price":120,"category":"bar"}]'::jsonb
WHERE id = 'shift_id';
```

---

## 🎨 GRAFIK ÖZELLIKLERI DETAYLI

### Özellik 1: Yan Yana Sütun Grafiği

```
┌────────────────────────────────────────────────────┐
│  VARDIYA BAŞI-SONU STOK MUTABAKATASI              │
│  📊 Canlı Veri - Vardiya Devam Ediyor   30 Satılan│
├────────────────────────────────────────────────────┤
│ [KATEGORİ] 📊 Tümü  🍸 Bar  ☕ Kafe  🍳 Mutfak   │
├────────────────────────────────────────────────────┤
│                                                    │
│   Rakı        Raki 45      Bira      Kola         │
│   ┌─────┐    ┌─────┐     ┌─────┐    ┌─────┐      │
│ 50│ ■■■ │  30│ ■■  │   100│ ■■■ │  80│ ■■■ │    │
│ 35│ ■■  │  20│ ■   │    70│ ■■  │  75│ ■■  │    │
│   │     │    │     │      │     │    │     │      │
│   └─────┘    └─────┘     └─────┘    └─────┘      │
│     Mavi: Başlangıç    Turuncu: Bitiş             │
│                                                    │
├────────────────────────────────────────────────────┤
│ BAŞLANGIÇ TOPLAM │ BİTİŞ TOPLAM │ SATILAN │ EKSIK │
│     260 adet     │    200 adet  │ 60 adet │ 0 ₺   │
└────────────────────────────────────────────────────┘
```

### Özellik 2: Dinamik Tooltip

Ürün üzerine tıkla/hover et:
```
┌─────────────────────────────────┐
│ 📦 Rakı                          │
│ 📊 Başlangıç: 50 adet            │
│ 📦 Bitiş: 35 adet                │
│ 🛒 Satış: 15 adet                │
│ 🔥 Fire: 0 adet (varsa)          │
│ ⚠️ Eksiklik: 0 adet (varsa)      │
│ ─────────────────────────────── │
│ 💰 Değeri: 1800 ₺ (15×120)      │
└─────────────────────────────────┘
```

### Özellik 3: Kategori Filtreleri

Butunlar:
- 📊 **Tümü** - Bütün ürünleri göster
- 🍸 **Bar** - Bar kategorisindeki ürünler (rakı, bira, etc.)
- ☕ **Kafe** - Kafe kategorisi (kahve, çay, etc.)
- 🍳 **Mutfak** - Mutfak kategorisi (tatlı, atıştırmalık, etc.)

**İşlevi:** Grafik çok karışık ise sadece ilgili kategoriye odaklan

### Özellik 4: Eksik Ürün Uyarıları

Eğer bitiş stoğu negatif ise:
```
┌─────────────────────────────────────────────┐
│ ⚠️ Eksik Ürünler Tespit Edildi               │
├─────────────────────────────────────────────┤
│ Rakı                    -5 adet (-600 ₺)    │
│ Şarap                   -2 adet (-400 ₺)    │
│ Bira                    -1 adet (-80 ₺)     │
└─────────────────────────────────────────────┘
```

Anlamı: Kayıtlı stok bitmiş ama satış yapılmış
→ **Fiziksel sayım** gerekli

---

## 📊 VERİ AKIŞ DIYAGRAMI

```
┌─────────────────────────────────────────────────┐
│  Vardiya Açılırken                              │
├─────────────────────────────────────────────────┤
│                                                 │
│  Personel Login → startInventory Kaydedilir   │
│  ├─ inventory tablosundan tüm ürünler         │
│  └─ JSON olarak shifts.start_inventory'ye    │
│                                                 │
└─────────────────────────────────────────────────┘
                      ↓
        ┌─────────────────────────┐
        │  Vardiya Devam Ediyor   │
        │  (Live Data)            │
        │  Grafik: NULL bitiş     │
        └─────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│  Vardiya Kapatılırken                           │
├─────────────────────────────────────────────────┤
│                                                 │
│  Admin: "Vardiyayı Kapat" Tıkla                │
│  ├─ Mevcut stok = end_inventory olarak        │
│  ├─ shifts tablosuna kaydedilir               │
│  └─ end_time = NOW()                          │
│                                                 │
└─────────────────────────────────────────────────┘
                      ↓
        ┌─────────────────────────┐
        │  Vardiya Kapandı        │
        │  (Full Data)            │
        │  Grafik: Start vs End   │
        └─────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│  Grafik Yenilenir                               │
├─────────────────────────────────────────────────┤
│                                                 │
│  fetchData() → shifts tablosunu çek            │
│  → ShiftInventoryComparisonChart render        │
│  → Başlangıç vs Bitiş karşılaştırılır         │
│  → Satılan ve fire miktarları hesaplanır      │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 💾 DATABASE ŞEMASI

### shifts Tablosu
```sql
CREATE TABLE shifts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  
  -- JSON olarak depolanan stok bilgileri
  start_inventory JSONB, -- [{id, name, stock, price, category}, ...]
  end_inventory JSONB,   -- [{id, name, stock, price, category}, ...]
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- JSONB Yapısı Örneği:
-- start_inventory:
-- [
--   {"id": 1, "name": "Rakı", "stock": 50, "price": 120, "category": "bar"},
--   {"id": 2, "name": "Bira", "stock": 100, "price": 25, "category": "bar"},
--   ...
-- ]
```

---

## 🔧 KODSAL KULLANIM

### Bileşeni Entegre Et
```javascript
// App.jsx içinde:
<ShiftInventoryComparisonChart 
  activeShift={activeShift}     // Mevcut açık vardiya
  shifts={shifts}               // Tüm vardiyalar (bitiş için)
  inventory={inventory}         // Güncel stok
/>
```

### Kendi Componentinizde Kullanın
```javascript
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function MyShiftChart({ shiftData }) {
  const chartData = shiftData.startInventory.map(start => {
    const end = shiftData.endInventory.find(e => e.id === start.id);
    return {
      name: start.name,
      başlangıç: start.stock,
      bitiş: end?.stock || 0,
      satış: start.stock - (end?.stock || 0)
    };
  });

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="başlangıç" fill="#3b82f6" />
        <Bar dataKey="bitiş" fill="#f97316" />
      </BarChart>
    </ResponsiveContainer>
  );
}
```

---

## 🎓 ÖRNEK SENARYOLAR

### Senaryo 1: Normal Vardiya
```
Saat 14:00 - Vardiya Başlangıcı
start_inventory: { Rakı: 50, Bira: 100, Kola: 80 }

Saat 22:00 - Vardiya Bitişi
end_inventory: { Rakı: 35, Bira: 70, Kola: 75 }

Grafik Gösterimi:
📊 Satılan: 15+30+5 = 50 adet ✅
🟢 Normal - Tüm stoklar tutarlı
```

### Senaryo 2: Eksik Stok Durumu
```
Saat 14:00 - Vardiya Başlangıcı
start_inventory: { Rakı: 50 }

Saat 22:00 - Vardiya Bitişi
end_inventory: { Rakı: -5 }  // Negatif! 

Grafik Gösterimi:
⚠️ Eksik Ürün: 1 adet
🔴 Uyarı: Rakı -5 adet eksik (-600 ₺)
→ Fiziksel sayım yapılması gerekir
```

### Senaryo 3: Kategori Filtreleme
```
Grafik: Tümü seçili → 25 ürün gösterilir (karışık)

Kullanıcı: 🍸 Bar tıkla → 8 ürün gösterilir
- Sadece bar ürünleri (rakı, bira, şarap, etc.)
- Daha okunaklı grafik
- Hızlı karar almaya yardımcı
```

---

## ⚙️ ÖZELLEŞTIRME

### Renkleri Değiştir
```javascript
// ShiftInventoryComparisonChart içinde:

// Başlangıç sütunü yeşil yap
<Bar dataKey="başlangıç" fill="#10b981" />  // Eski: #3b82f6

// Bitiş sütunü pembe yap
<Bar dataKey="bitiş" fill="#ec4899" />      // Eski: #f97316
```

### Tooltip Mesajını Değiştir
```javascript
// Tooltip içinde:
labelFormatter={(label) => `🍷 ${label}`}  // Eski: 📦

// content property'sini özelleştir
content={({ active, payload }) => {
  if (active && payload) {
    // Kendi özel HTML'ini yaz
    return <div>Özel Bilgi: {payload[0].value}</div>;
  }
}}
```

### Grafik Yüksekliğini Değiştir
```javascript
// responsive container'da:
<ResponsiveContainer width="100%" height={500}>  // Eski: 400
  {/* Chart */}
</ResponsiveContainer>
```

### Kategori İkonlarını Ekle
```javascript
// Kategori butonlarında:
const categoryEmojis = {
  all: '📊',
  bar: '🍸',
  cafe: '☕',
  kitchen: '🍳',
  other: '🏪'
};
```

---

## 🐛 SORUN GİDERME

### Sorun: Grafik Gösterilmiyor
**Çözüm:**
1. activeShift null mı kontrol et
2. startInventory var mı kontrol et
3. Browser console'da hata var mı bak

```javascript
// Debug:
console.log('activeShift:', activeShift);
console.log('startInventory:', activeShift?.startInventory);
```

### Sorun: Bitiş Stoğu Boş
**Çözüm:**
- Vardiya henüz kapatılmamış mı?
- end_inventory NULL ise bitiş stoğu gösterilmez

```javascript
const isShiftActive = !currentShiftData?.end_time;
// true ise: Vardiya açık, bitiş verisi yok
// false ise: Vardiya kapalı, bitiş verisi var
```

### Sorun: Kategori Filtreleri Çıkmıyor
**Çözüm:**
- inventory'deki tüm ürünlerin category alanı var mı?
- Eğer eksikse: `kategori: startItem.category || 'other'`

### Sorun: Tooltip'de Türkçe Karakterler Görünmüyor
**Çözüm:**
```javascript
// HTML'de charset ekle:
<meta charset="UTF-8" />
```

---

## 🚀 İLERİ ÖZELLİKLER (Gelecek)

### Feature 1: Vardiya Kıyaslaması
```javascript
// Geçmiş 5 vardiyanın satış ortalaması
const previousShifts = shifts.slice(0, 5);
const avgSales = previousShifts.reduce((sum, s) => {
  // Hesapla
}, 0) / 5;

// Güncel vardiya vs ortalama karşılaştır
const variance = currentSales - avgSales;
```

### Feature 2: Fire/Atık Raporunu
```javascript
// Verilen ürün vs satılan ürün
const waste = verilen - satılan - fire;
const wastePercent = (waste / verilen) * 100;

if (wastePercent > 5) {
  // Uyarı: %5'ten fazla atık
}
```

### Feature 3: Export to PDF
```javascript
import html2pdf from 'html2pdf.js';

const exportToPDF = () => {
  const element = document.getElementById('shift-chart');
  html2pdf().set({ margin: 10 }).from(element).save('Vardiya_Raporu.pdf');
};
```

---

## 📞 İLETİŞİM & DESTEK

**Sorular:** [App.jsx #397](App.jsx#L397)  
**Bug Raporu:** Browser Console → Network → Hata Detayları  
**Özellik İsteği:** Vardiya raporunun başında "Tavsiyeler" bölümü ekle

---

## ✅ KONTROL LİSTESİ

- [x] Grafik gösterilir
- [x] Tooltip çalışır
- [x] Kategori filtresi çalışır
- [x] Eksik ürün uyarısı gösterilir
- [x] İstatistikler doğru hesaplanır
- [x] Responsive tasarım
- [x] Vardiya durumu gösterilir (Açık/Kapanmış)

**Status:** ✅ **READY FOR PRODUCTION**
