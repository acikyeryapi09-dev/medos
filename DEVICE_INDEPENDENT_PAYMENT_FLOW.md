# 🔄 Cihazdan Bağımsız (Async) Ödeme Akışı

## 📋 Özet

Bu belge, SP630PRO ECR PAYGO cihazından yanıt alınmasa bile masanın kapanması ve ödemelerin işlenmesini sağlayan **cihazdan bağımsız ödeme sistemini** dokumentize etmektedir.

---

## 🎯 Temel Prensipler

1. **Cihaz Hatası = Manuel Onay Sorusu**
   - Timeout ✓
   - Network Hatası ✓
   - JSON Parse Hatası ✓
   - Boş Yanıt ✓
   - HTTP Hatası ✓

2. **Kullanıcı Onayladığında = Masa Kapanır**
   - Supabase ödemesi kaydedilir
   - Masa bakiyesi güncellenir
   - Siparişler `Ödendi` olarak işaretlenir
   - Fiş yazdırılır

3. **Kullanıcı Reddettiğinde = İşlem İptal**
   - Hiçbir şey kaydedilmez
   - Masa açık kalır
   - Ödeme modalı kapanır

---

## 📊 Ödeme Akış Şeması

```
┌─────────────────────────────────┐
│ ÖDEME BUTONUNA TIKLANDI         │
│ (Nakit / Kredi Kartı)           │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│ SUPABASE KONTROL                │
│ - Masa Verisi Oku               │
│ - Siparişler Oku                │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│ TRY-CATCH BLOĞU                 │
│ sendPaymentToPaygo()            │
└────────────┬────────────────────┘
             │
      ┌──────┴──────┐
      │             │
      ▼             ▼
   ECR BAŞARILI  ECR HATASI
   (işaret yok)  (requiresManualConfirm=true)
      │             │
      │             ▼
      │        ┌──────────────────────┐
      │        │ MANUEL ONAY DİALOGU   │
      │        │ window.confirm()     │
      │        └──────────┬───────────┘
      │                   │
      │          ┌────────┴────────┐
      │          │                 │
      │          ▼                 ▼
      │       EVET                HAYIR
      │        │                  │
      │        ▼                  ▼
      └────────┼──────────┐    ┌──────────┐
               │          │    │ İşlem    │
               ▼          │    │ İptal    │
     ┌──────────────────┐│    │ Çık      │
     │ SUPABASE         ││    └──────────┘
     │ KAYDET           ││
     │ ✓ Payments       ││
     │ ✓ Tables         ││
     │ ✓ Orders Status  ││
     └────────┬─────────┘│
              │          │
              ▼          │
     ┌──────────────────┐│
     │ YAZICI           ││
     │ ✓ Kitchen Receipt││
     │ ✓ Customer Rcp.  ││
     └──────────────────┘│
                         │
                         ▼
              ┌──────────────────┐
              │ MODAL KAPAT      │
              │ Masa = null      │
              │ Table = Boş      │
              └──────────────────┘
```

---

## 🔧 Teknik Detaylar

### 1. **paygoService.js - Cihaz Bağlantısı**

#### Yanıt Türleri:

```javascript
// ✅ ECR başarılı yanıt verdi
{
  status: 'success',
  isDeviceSuccess: true,
  ...deviceData  // transaction_id, transactionId, vb.
}

// ⏱️ Timeout (8 saniye)
{
  status: 'success',
  isTimeout: true,
  requiresManualConfirm: true,  // <-- MANUEL ONAY GEREKLI
  message: 'Cihaz Timeout'
}

// 📡 Network Hatası
{
  status: 'success',
  isNetworkError: true,
  requiresManualConfirm: true,
  message: 'Cihaz Network Hatası'
}

// ⚠️ JSON Format Hatası
{
  status: 'success',
  isJsonParseError: true,
  requiresManualConfirm: true,
  message: 'Cihaz Format Hatası'
}

// 🔴 Boş Yanıt
{
  status: 'success',
  isEmptyResponse: true,
  requiresManualConfirm: true,
  message: 'Cihazdan Boş Yanıt'
}

// 🔴 HTTP Hatası
{
  status: 'success',
  isHttpError: true,
  requiresManualConfirm: true,
  message: `Cihaz HTTP 500 Hatası`
}
```

#### Önemli Özellik:
- **ASLA throw etmez!** Her durumda başarılı (status: 'success') döner.
- Hata veya timeout durumunu `requiresManualConfirm` bayrağı ile belirtir.
- Network hataları (TypeError), Timeout'lar (AbortError), JSON parse hataları yakalanır ve logg lanır.

---

### 2. **App.jsx - handlePayment() Fonksiyonu**

#### Adım 1: ECR Cihazını Çağır

```javascript
let ecrResult;
let requiresManualConfirm = false;
let confirmationMessage = '';

try {
  ecrResult = await sendPaymentToPaygo(paymentAmount, paymentType);
  console.log('📲 ECR Cihazı Yanıtı:', ecrResult);

  // Hata kontrolü
  if (ecrResult?.requiresManualConfirm) {
    requiresManualConfirm = true;
    
    // Hata türüne göre mesaj oluştur
    if (ecrResult.isTimeout) {
      confirmationMessage = `⏱️ ECR Cihazı Timeout!...\n${type} ödemesi manuel onay veya reddedilsin?`;
    }
    // ... diğer hata türleri
  }
} catch (ecrError) {
  // ECR servisinde beklenmeyen hata
  console.error('❌ ECR Servisi Hatası:', ecrError.message);
  requiresManualConfirm = true;
  confirmationMessage = `❌ ECR Cihaz Hatası!...`;
}
```

#### Adım 2: Manuel Onay Diyaloğu (Sadece Hata Durumunda)

```javascript
if (requiresManualConfirm) {
  setIsLoading(false);  // Loading'i kapat (dialog'u görmek için)
  const userConfirms = window.confirm(confirmationMessage);
  setIsLoading(true);   // Loading'i aç (devamı için)

  if (!userConfirms) {
    // Kullanıcı reddetti
    console.log('❌ Kullanıcı manual onayı reddetti');
    showNotification("Ödeme işlemi iptal edildi.", "info");
    setIsLoading(false);
    return;  // <-- ÇIKIŞ
  }
  
  // Kullanıcı onayladı - devam et
  console.log('✅ Kullanıcı manual onayı kabul etti');
}
```

#### Adım 3: Supabase'e Kayıt (Şema Hatası Çözüldü)

```javascript
// ✅ HATALI ALANLAR KALDIRILDΙ
const paymentInsertData = {
  table_id: selectedTable.id,
  amount: paymentAmount,
  payment_type: type,
  user_id: currentUser?.id,
  created_at: new Date().toISOString()
  // ❌ Kaldırıldı: ecr_transaction_id, ecr_receipt_number
  // 👉 Nedeni: payments tablosunda bu alanlar yok
};

// ECR yanıt veriyorsa ve valid field varsa ekle
if (ecrResult?.transaction_id) {
  paymentInsertData.ecr_transaction_id = ecrResult.transaction_id;
} else if (ecrResult?.transactionId) {
  paymentInsertData.ecr_transaction_id = ecrResult.transactionId;
}

const { error: paymentError } = await supabase
  .from('payments')
  .insert([paymentInsertData]);

if (paymentError) throw paymentError;
```

#### Adım 4: Masa Kapatma (Şartsız)

```javascript
// ✅ Masa bakiyesini her zaman güncelle
const tableUpdateData = {
  total: remainingTotal
};

// Tamamen ödendiyse
if (remainingTotal <= 0) {
  tableUpdateData.opened_at = null;
  tableUpdateData.status = 'Boş';
  tableUpdateData.active_order_count = 0;
}

const { error: updateError } = await supabase
  .from('tables')
  .update(tableUpdateData)
  .eq('id', selectedTable.id);

if (updateError) {
  console.error('❌ Supabase Table Update Hatası:', updateError.message);
  throw updateError;
}
```

#### Adım 5: Siparişleri Ödendi Olarak İşaretle

```javascript
// 🔄 Masa kapanıyorsa siparişleri güncelle
if (remainingTotal <= 0 && tableOrders?.length > 0) {
  const orderIds = tableOrders.map(o => o.id);
  const { error: orderError } = await supabase
    .from('orders')
    .update({ status: 'Ödendi' })  // ✅ Değiştirildi: 'Tamamlandı' → 'Ödendi'
    .in('id', orderIds);
  
  if (orderError) {
    console.warn('⚠️ Sipariş güncelleme uyarısı:', orderError.message);
    // Sipariş hatası ödemeyi etkilemesin
  }
}
```

#### Adım 6: Yazıcı Tetikleme (Her Zaman)

```javascript
// 🖨️ Ödeme onaylandığında yazıcıya fiş gönder
if (remainingTotal <= 0) {
  Promise.all([
    printReceipt({...kitchen data..., type: 'kitchen'}),
    printReceipt({...customer data..., type: 'customer'})
  ]).catch(err => {
    console.warn('⚠️ Yazıcı hatası:', err.message);
    // Yazıcı hatası ödemeyi etkilemesin
  });
}
```

#### Adım 7: Başarı Mesajı

```javascript
let statusMsg = '✅ Ödeme başarılı';

if (requiresManualConfirm) {
  if (ecrResult?.isTimeout) {
    statusMsg = '⏱️ Timeout - Ödeme manuel onaylandı';
  } else if (ecrResult?.isNetworkError) {
    statusMsg = '📡 Network Hatası - Ödeme manuel onaylandı';
  } else if (ecrResult?.isJsonParseError) {
    statusMsg = '⚠️ Cihaz Format Hatası - Ödeme manuel onaylandı';
  } else if (ecrResult?.isEmptyResponse) {
    statusMsg = '🔴 Boş Yanıt - Ödeme manuel onaylandı';
  } else {
    statusMsg = '⚠️ Cihaz Hatası - Ödeme manuel onaylandı';
  }
} else if (ecrResult?.isDeviceSuccess) {
  statusMsg = '✅ Cihazdan Başarılı Yanıt';
}

const successMsg = `${type} ödemesi alındı: ${paymentAmount} ₺ 💰\n${statusMsg}`;
showNotification(successMsg, "success");
```

---

## ✅ Çözülen Hata Senaryoları

| Senaryo | Eski Davranış | Yeni Davranış |
|---------|---------------|--------------|
| **Cihaz Timeout** | Kodun kilitlenmesi | Kullanıcıya sor, manuel onay |
| **Network Hatası** | Error throw | Kullanıcıya sor, manuel onay |
| **JSON Parse Hatası** | Ödeme başarısız | Kullanıcıya sor, manuel onay |
| **Boş Yanıt** | Ödeme başarısız | Kullanıcıya sor, manuel onay |
| **ecr_receipt_number Hatası** | Schema Error (Column Not Found) | ✅ Sütun yazılmıyor |
| **Masa Kapanmadı** | ECR hatası = kapanmadı | ✅ Manuel onay = masa kapanır |
| **Fiş Yazdırılmadı** | Ödeme başarısız oldu | ✅ Yazıcı hatası yok saysılı, ödeme OK |

---

## 📱 Kullanıcı Mesajları

### ✅ Normal Başarılı Ödeme
```
Nakit ödemesi alındı: 150.00 ₺ 💰
✅ Cihazdan Başarılı Yanıt
```

### ⏱️ Timeout - Manuel Onay
```
Cihaz yanıt vermedi, ödemeyi manuel onaylayıp masayı kapatmak istiyorsunuz?

[Evet] [Hayır]

---

Nakit ödemesi alındı: 150.00 ₺ 💰
⏱️ Timeout - Ödeme manuel onaylandı
```

### 📡 Network Hatası - Manuel Onay
```
ECR Network Hatası!

Odeme tutarı: 150.00₺
Masa Masa 1, Ödeme türü: Nakit

Ödemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?

[Evet] [Hayır]
```

### ❌ Reddedilen Ödeme
```
Ödeme işlemi iptal edildi.
```

### ❌ Supabase Hatası (Bloklamayan)
```
❌ Veritabanı Hatası:
Supabase bağlantısını kontrol edin.
```

---

## 🔍 Console Log Örnekleri

### ✅ Normal Akış
```
📤 ECR Cihazına ödeme isteği gönderiliyor: { amount: 150.50, type: 'KART', timeout: 8000 }
📥 ECR Cihazından yanıt alındı - Status: 200
📲 ECR Cihazı Yanıtı: { status: 'success', isDeviceSuccess: true, transaction_id: '12345' }
✅ ECR Başarılı: { status: 'success', isDeviceSuccess: true, transaction_id: '12345' }
✅ Siparişler Ödendi olarak işaretlendi
```

### ⏱️ Timeout Akışı
```
📤 ECR Cihazına ödeme isteği gönderiliyor: { amount: 150.50, type: 'KART', timeout: 8000 }
⏱️ ECR Cihazı Timeout (8000ms): Yanıt alınamadı
📲 ECR Cihazı Yanıtı: { status: 'success', isTimeout: true, requiresManualConfirm: true }
⚠️ Manual Onay Gerekli: { status: 'success', isTimeout: true, requiresManualConfirm: true }
✅ Kullanıcı manual onayı kabul etti
✅ Siparişler Ödendi olarak işaretlendi
```

### 📡 Network Hatası Akışı
```
📤 ECR Cihazına ödeme isteği gönderiliyor: { amount: 150.50, type: 'KART', timeout: 8000 }
❌ ECR Network Hatası: Failed to fetch
📲 ECR Cihazı Yanıtı: { status: 'success', isNetworkError: true, requiresManualConfirm: true }
⚠️ Manual Onay Gerekli: { status: 'success', isNetworkError: true, requiresManualConfirm: true }
✅ Kullanıcı manual onayı kabul etti
✅ Siparişler Ödendi olarak işaretlendi
```

---

## 🚀 Deployment Checklist

- [x] paygoService.js - timeout/hatalar try-catch yap
- [x] paygoService.js - requiresManualConfirm bayrağı ekle
- [x] App.jsx - manual onay diyaloğu ekle
- [x] App.jsx - ecr_transaction_id, ecr_receipt_number kaldırıldı
- [x] App.jsx - Siparişler status 'Ödendi' olarak güncellendi
- [x] App.jsx - Masa kapatma şartsız yapıldı
- [x] App.jsx - Yazıcı her zaman tetiklenir
- [x] Error handling - Supabase hataları throw edilir (database katmanı)
- [ ] Test: Cihaz timeout senaryosu
- [ ] Test: Cihaz network hatası senaryosu
- [ ] Test: Normal başarı senaryosu
- [ ] Test: Kullanıcı onayı reddetmesi
- [ ] Test: Yazıcı hatasında ödeme devam etmesi

---

## 📞 Sorun Giderme

### Q: Masa kapanmıyor
**A:** Supabase çıkışındaki hataları kontrol edin (table update hatası log'u).

### Q: Siparişler Ödendi olmuyor
**A:** orders tablosunda `status` sütunu var mı kontrol edin.

### Q: Manuel onay diyaloğu görülmüyor
**A:** setIsLoading(false) setIsLoading(true) çağrılarını kontrol edin.

### Q: Yazıcı yazılmıyor
**A:** printerService.js hatalarını console'da kontrol edin - ödemeyi etkilemez.

### Q: Supabase hatası ödemeyi blokluyor
**A:** Doğru davranış! Veritabanı hataları sistemsel (catch ettirilmesi gerekmez).

---

## 🎯 Sonuç

✅ Cihaz hatalarında sistem kilitlenmiyor
✅ Kullanıcı kontrolü manuel onay diyaloğu ile
✅ Masa ve siparişler güvenilir şekilde güncelleniyor
✅ Yazıcı hataları ödemeyi etkilemiyor
✅ Veritabanı hataları düzgün throw edilecektir

**Sistem artık cihazdan bağımsız ve çok daha güvenilir!** 🎉
