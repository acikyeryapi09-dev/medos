# Stok Mutabakat Raporu - Hızlı Kullanım Kılavuzu

## 🎯 Rapor Sayfasına Erişim

### Adım 1: Admin Paneline Gir
- Uygulamaya admin hesabı ile giriş yap
- Sidebar'da "👑 Admin" rolü gösterilecek

### Adım 2: Raporlar Sayfasına Git
```
Sidebar Menü
└── 📋 Raporlar
```

### Adım 3: Stok Mutabakat Analizi Sekmesini Aç
```
Raporlar Sayfası
├── 💰 Z-Rapor
└── 📦 Stok Mutabakat Analizi ← BURAYA TIKLA
```

## 📊 Raporda Görünen Bilgiler

### Vardiya Seçim Dropdown
```
"-- Vardiya Seçiniz --"
Personel Adı | Tarih Saat
```
⚠️ **Not:** Sadece **kapalı/bitmiş** vardiyalar gösterilir (canlı vardiyalar görünmez)

### Seçilen Vardiya Bilgileri
```
┌──────────────────────────────────────────┐
│ Personel: Ahmet İmam                     │
│ Vardiya Saati: 14:00 - 22:30             │
│ Durum: ✅ Kapanmış                       │
└──────────────────────────────────────────┘
```

### Stok Karşılaştırması Grafiği
- **Mavi Barlar:** Vardiya başında stok
- **Turuncu Barlar:** Vardiya sonunda stok
- **Fark:** Satılan ürünler

### Detaylı Fark Analizi Tablosu

| Bilgi | Anlamı | Renk |
|-------|--------|------|
| **Ürün** | Ürün adı | Siyah |
| **Başlangıç** | Vardiya başındaki stok | Mavi |
| **Satılan** | Kaç adet satıldı | Yeşil |
| **Beklenen Bitiş** | Satış sonrası beklenen stok | Gri |
| **Gerçek Bitiş** | Gerçek ölçülen stok | Kırmızı/Turuncu |
| **Fark** | Beklenen - Gerçek | Gri |
| **Durum** | Uygunluk durumu | Badge |

### Durum Göstergeleri

| Badge | Anlam | İşlem Gerekli mi? |
|-------|-------|------------------|
| ✅ UYUMLU | Beklenen = Gerçek | ❌ Hayır |
| 🟡 UYUMSUZLUK | Fark var ama pozitif | ⚠️ Kontrol et |
| 🔴 EKSİK STOK | Gerçek < 0 (eksik) | ✅ Evet |

## 🔴 Kırmızı Satırları Anlamak

```
Ürün satırı KIRMIZI RENKTE İSE:
→ Vardiya sonunda ölçülen stok NEGATİF olmuş
→ Satılan miktarı aşmış, eksiklik var
→ Muhtemelen: Hırsızlık, Hatalı Sayma, veya yazılım hatası
```

**Örnek:**
```
Fernet | 20 | 25 | -5 | ← KIRMIZI (25 adet satılmış ama sadece 20 vardı!)
```

## 📈 İstatistik Kartları

```
BAŞLANGIÇ TOPLAM: Tüm ürünlerin vardiya başındaki toplam
BİTİŞ TOPLAM: Tüm ürünlerin vardiya sonundaki toplam
SATILAN: Toplam satılan ürün sayısı
EKSİK DEĞER: Eksik ürünlerin para değeri (para kaybı)
```

## ⚠️ Eksik Ürün Uyarı Bölümü

```
BAŞLIK: ⚠️ EKSİK ÜRÜN UYARISI (Kırmızı arka plan)
```

Eğer bu bölüm görülüyorsa, vardiyada eksik ürün var demektir:
- Ürün adı
- Eksik adet sayısı  
- Paramadık değeri

**Aksiyon Gerekli:** Yöneticiyle görüşülmeli, eksik ürün araştırılmalı

## 🔍 Türler Nasıl Kullanılır?

### Yönetim Kontrolleri
```
Her gün sabah:
1. Son gece vardiyasını aç
2. Eksik ürünleri kontrol et
3. İstatistikleri incelе
4. Persona ile konuşma yap
5. Sonuçları not al
```

### Muhasebe Kontrolü
```
Her ay:
1. Tüm vardiyaları incelе
2. Düşük fark oranı olan personeli not et
3. Yüksek fark oranı olan personeli eğit
4. Eksiği para kaybı olarak kaydet
5. İstatistik raporunu hazırla
```

### Araştırma
```
Şüpheli bir vardiya:
1. Tarih bazlı dropdown'dan seç
2. Tüm ürünleri gözden geçir
3. Eksik olanları işaretle
4. Personel ile görüş
5. Kamera kayıtlarını kontrol et (eğer varsa)
```

## 💾 Raporları Dışa Aktarma

⚠️ **Şu anda:** Tarayıcının built-in print fonksiyonunu kullanabilirsiniz
```
Keyboard: Ctrl + P (veya ⌘ + P Mac'te)
Ardından: "Kaydet PDF olarak" seç
```

📋 **Gelecek versiyonlarda:** Excel/CSV export eklenecekveri 

## ❓ Sık Sorulan Sorular

**S: Neden canlı vardiyalar gösterilmiyor?**
```
C: Sadece kapalı vardiyaların verisi sabit ve doğrulanmıştır.
   Canlı vardiyalar henüz değişebilir, rapor amacı için uygun değildir.
```

**S: Negatif stok olabilir mi?**
```
C: Evet! Bu demektir ki satılan ürünler başlangıç stokunu aştı.
   Sistem hatası veya sayma hatası olabilir.
```

**S: Şef kart ödemesi yapıp kasaya kaydetmezse?**
```
C: Stok mutabakatında görülecektir. 
   Kasada az görünür ama stokta yazılı miktarı yok.
```

**S: Eksik ürün kaybı kim ödeyen?**
```
C: Bu yönetim politikasıdır. Genelde:
   - Personel hatası: Personel öder
   - Sistem hatası: Belge hazırlanır
   - Hırsızlık: Araştırma yapılır
```

## 🔒 Gizlilik

⚠️ Bu veriler gizlidir ve sadece:
- Admin yöneticiler
- Muhasebe sorumlusu
- Gerekirse: İnsan Kaynakları

tarafından erişilmelidir.

---

**Güncelleme Tarihi:** Aralık 2024
**Versiyon:** 1.0
