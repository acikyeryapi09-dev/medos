# 🖨️ AFANDA 892E Termal Yazıcı + SP630PRO ECR Entegrasyonu Rehberi

## ✅ Yazılım Ayarları (Tamamlandı)

### 1. **src/services/paygoService.js**
- ✅ SP630PRO PAYGO ödeme isteği yapısı (`total_amount`, `payment_type`, `department_id`)
- ✅ Boş response yönetimi (HTTP 200 + boş yanıt = başarılı)
- ✅ Hata yönetimi (HTTP 500, JSON parse hatası)

### 2. **src/services/printerService.js** (YENİ)
- ✅ `printReceipt()` - AFANDA 892E'ye fiş gönderir
- ✅ `checkPrinterConnection()` - Yazıcı bağlantı durumu
- ✅ `testPrinter()` - Test fiş yazdırır
- ✅ ESC/POS komutları (kalın, ortalı, satır kesimi)
- ✅ Fiş format: Masa, Ürünler, Toplam, Ödeme Türü

### 3. **App.jsx** (GÜNCELLENMIŞ)
- ✅ `sendPaymentToPaygo()` - POS ödeme işlemi
- ✅ `printReceipt()` - Ödeme başarılı → Mutfak + Müşteri fiş
- ✅ Masa kapatma: `active_order_count = 0`
- ✅ Geliştirilmiş hata mesajları

### 4. **vite.config.js** (GÜNCELLENMIŞ)
```javascript
// SP630PRO POS - Port 8080
'/paygo': 'http://192.168.1.100:8080'

// AFANDA 892E - Port 9100 (Standart LPR port)
'/printer': 'http://192.168.1.101:9100'
```

---

## 🛠️ DONANIM AYARLARI (YAPMANIZ GEREKENLERI)

### **SP630PRO POS Cihazı**

#### 1️⃣ IP Adresini Sabitleyin
```
Ana Menü → Sistem Ayarları → Ağ Yapılandırması
IP Adresi: 192.168.1.100 (veya kullanılabilir sabit IP)
Port: 8080
```

#### 2️⃣ Çalışma Modunu Ayarlayın
```
Ana Menü → Sistem Ayarları → Çalışma Modu → Sürekli
(Enerji Tasarrufu modundaysa cihaz yanıt vermez)
```

#### 3️⃣ Department ID'yi Kontrol Edin
```
Ana Menü → Departmanlar
Departman 1'in aktif ve KDV oranı doğru olduğundan emin olun
```

#### 4️⃣ Test Et
```
Ana Menü → Cihaz Testleri → Ağ Bağlantısı
192.168.1.1 (Gateway) ping teste tabi tutun
```

---

### **AFANDA 892E Termal Yazıcı**

#### 1️⃣ IP Adresini Öğrenin
```
Yazıcı KAPATILIYKEN:
1. "Feed" tuşuna BASILI TUTUN
2. Cihazı AÇIN
3. Test sayfası basacak
4. Test sayfasında IP adresini bulun

Örnek: IP = 192.168.1.101
```

#### 2️⃣ Ethernet Bağlantısını Kontrol Edin
```
Yazıcının arkasındaki RJ45 Ethernet portuna router'a bağlı olduğundan emin olun
Yeşil LED: Bağlantı başarılı
Yanıp sönen LED: Veri aktarımı
```

#### 3️⃣ Yazıcı Ayarlarını Kontrol Edin
```
Menu → İletişim Ayarları
├─ Ethernet: Aktif
├─ IP Adresi: 192.168.1.101 (veya DHCP ile otomatik)
├─ Port: 9100 (Standart LPR)
└─ Kağıt Genişliği: 58mm (Standart)

Menu → Yazıcı Ayarları
├─ Yazdırma Yoğunluğu: Normal
└─ Kağıt Sonu Otomatik Kesimi: Açık
```

#### 4️⃣ Test Yazdırma
```
Menu → Test Yazdırma → Konfigürasyon Bilgileri
Kağıt üzerine yazıcı ayarları basacak
IP adresini ve bağlantı durumunu kontrol edin
```

---

## 📋 .env.local Dosyası

Aşağıdaki değişkenleri `.env.local` dosyasına ekleyin/güncelleyin:

```env
# Supabase (Mevcut)
VITE_SUPABASE_URL=https://sdwlctntivuqqxqfkfra.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# SP630PRO ECR PAYGO (Mevcut)
VITE_ECR_IP=http://192.168.1.100:8080
VITE_ECR_ENABLED=true

# AFANDA 892E Termal Yazıcı (YENİ)
VITE_PRINTER_IP=http://192.168.1.101:9100
VITE_PRINTER_ENABLED=true
```

---

## 🔍 Sorun Giderme

### ❌ POS Cihazı Yanıt Vermiyor (HTTP Timeout)
```
1. Cihazın IP adresini ping et: ping 192.168.1.100
2. Port açık mı kontrol et: telnet 192.168.1.100 8080
3. Çalışma Modunu kontrol et: Sürekli olmalı
4. Cihaz güvenlik duvarı: Portlar açık olmalı
```

### ❌ Yazıcı Fiş Yazdırmıyor
```
1. Yazıcının IP'sini kontrol et: Yazıcı test sayfası
2. Ethernet bağlantısını kontrol et: Yeşil LED açık olmalı
3. Port 9100 açık mı: telnet 192.168.1.101 9100
4. Kağıt var mı: Kağıt sensörü kontrol et
5. Yazıcı firmware güncel mi: Üretici web panelinden kontrol et
```

### ⚠️ Ödeme başarılı ama fiş yazdırılmadı
```
Yazıcı hatası ödeme başarısını etkilemez.
Konsol (F12 → Console) hatayı göreceksiniz.
Yazıcı ayarlarını kontrol edin ve "Yenile" butonuyla yeniden deneyin.
```

### 💥 HTTP 500 Hatası
```
SP630PRO Çözüm:
1. department_id = 1 olduğundan emin olun
2. Cihaz firmware'ini güncelleyin
3. Cihazı yeniden başlatın
```

---

## ✨ Entegrasyon Akışı

```
1. Kullanıcı "Ödeme Al" butonuna tıklar
   ↓
2. App.jsx → sendPaymentToPaygo() çağrılır
   ↓
3. SP630PRO POS: Ödeme işlemi yapılır
   ↓
4a. ✅ Ödeme Başarılı
   ├─ Supabase payments tablosuna kayıt
   ├─ Masa (table) kapatılır: active_order_count = 0
   ├─ printReceipt() → Mutfak fiş
   ├─ printReceipt() → Müşteri fiş
   └─ Kullanıcıya başarı mesajı
   
4b. ❌ Ödeme Hatası
   └─ Detaylı hata mesajı gösterilir
```

---

## 📞 Teknik Destek

- **SP630PRO Üretici**: Newland Digital Technology
- **AFANDA 892E Üretici**: AFANDA Electronics
- **POS Sistemi**: Medos Restaurant POS (React + Vite)

Son Güncelleme: 17 Ocak 2026
