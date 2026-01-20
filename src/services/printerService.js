/**
 * AFANDA 892E Termal Yazıcı Entegrasyonu Servisi
 * 
 * Bu servis, AFANDA 892E ETH/USB termal yazıcısıyla iletişim kurmak için gerekli fonksiyonları sağlar.
 * POS ödeme işlemi tamamlandıktan sonra mutfak ve müşteri fiş bilgisini yazdırır.
 */

/**
 * AFANDA 892E yazıcısına fiş yazdırma komutu gönderir
 * @param {Object} receiptData - Fiş bilgileri
 * @param {number} receiptData.tableId - Masa numarası
 * @param {string} receiptData.tableName - Masa adı
 * @param {Array} receiptData.items - Ürün listesi [{name, qty, price}]
 * @param {number} receiptData.totalAmount - Toplam tutar
 * @param {string} receiptData.paymentType - Ödeme tipi ('KART' veya 'NAKIT')
 * @param {string} receiptData.type - Fiş türü ('kitchen' veya 'customer')
 * @returns {Promise<Object>} - Yazıcı yanıtı
 */
export const printReceipt = async (receiptData) => {
  // ❌ YAZICI KAPATILMIŞ - VITE_PRINTER_ENABLED=false
  const PRINTER_ENABLED = import.meta.env.VITE_PRINTER_ENABLED === 'true';
  
  if (!PRINTER_ENABLED) {
    // ⚡ OPTIMIZASYON: Offline mod'da sessiz
    return {
      status: 'success',
      message: 'Yazıcı Offline',
      isPrinterOffline: true
    };
  }

  const PRINTER_URL = '/printer'; // vite.config.js üzerinden yönlendirilen proxy
  
  const {
    tableId,
    tableName,
    items = [],
    totalAmount,
    paymentType = 'NAKIT',
    type = 'kitchen' // 'kitchen' = mutfak, 'customer' = müşteri
  } = receiptData;

  try {
    // ⚡ OPTIMIZASYON: Debug log kaldırıldı (console I/O overhead azaldı)

    // ESC/POS komutlarıyla fiş formatı oluştur
    const receiptContent = generateReceiptContent(
      tableId,
      tableName,
      items,
      totalAmount,
      paymentType,
      type
    );

    const response = await fetch(PRINTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        content: receiptContent,
        paper_width: 58, // 58mm termal kağıt
        copy_count: 1,
        cut_paper: true // Kağıdı kes
      })
    });

    console.log('📥 Yazıcı yanıtı - Status:', response.status);

    // Yazıcı da boş yanıt dönebilir
    const text = await response.text();
    
    if (!text && response.ok) {
      console.log('✅ Fiş başarıyla yazdırıldı');
      return { status: 'success', message: 'Fis basarili sekilde yazdirildi' };
    }

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errorData = JSON.parse(text);
        errorMessage = errorData.message || errorMessage;
      } catch (e) {
        // JSON parse hatası, sadece status mesajını kullan
      }
      throw new Error(errorMessage);
    }

    const data = JSON.parse(text);
    console.log('✅ Yazıcı Yanıtı:', data);
    return data;

  } catch (error) {
    console.error('❌ Yazıcı Bağlantı Hatası:', error.message);
    throw error;
  }
};

/**
 * Fiş içeriğini profesyonel formatta oluşturur
 * @private
 */
function generateReceiptContent(tableId, tableName, items, totalAmount, paymentType, type) {
  const now = new Date();
  const timeStr = now.toLocaleString('tr-TR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  // ESC/POS komutları
  const commands = [];
  
  // Başlangıç
  commands.push('\x1B\x40'); // ESC @ (yazıcıyı sıfırla)
  
  // Yazı stili: Kalın ve ortalı
  commands.push('\x1B\x45\x01'); // ESC E 1 (kalın)
  commands.push('\x1B\x61\x01'); // ESC a 1 (ortalı)
  
  // Başlık
  if (type === 'kitchen') {
    commands.push('MUTFAK FISKI\n');
  } else {
    commands.push('MUSTERI FISKI\n');
  }
  
  commands.push('\x1B\x45\x00'); // ESC E 0 (kalın kapat)
  commands.push('=====================================\n');
  
  // Masa bilgileri
  commands.push(`Masa: ${tableName} (${tableId})\n`);
  commands.push(`Tarih/Saat: ${timeStr}\n`);
  commands.push('=====================================\n\n');
  
  // Ürünler
  commands.push('URUN LISTESI\n');
  commands.push('-------------------------------------\n');
  
  items.forEach(item => {
    const itemTotal = (item.price * item.qty).toFixed(2);
    // Format: "Urun Adi        Qty  Fiyat"
    const line = formatItemLine(item.name, item.qty, itemTotal);
    commands.push(line + '\n');
  });
  
  commands.push('-------------------------------------\n\n');
  
  // Toplam
  commands.push('\x1B\x45\x01'); // ESC E 1 (kalın)
  commands.push('\x1B\x61\x02'); // ESC a 2 (sağa hizala)
  commands.push(`TOPLAM: ${totalAmount.toFixed(2)} TRY\n`);
  commands.push('\x1B\x45\x00'); // ESC E 0 (kalın kapat)
  commands.push('\x1B\x61\x01'); // ESC a 1 (ortalı)
  
  // Ödeme türü
  commands.push(`\n${paymentType === 'KART' ? 'ODEMEK: KREDI KARTI' : 'ODEMEK: NAKIT'}\n\n`);
  
  // Ayırıcı
  commands.push('=====================================\n');
  commands.push('Tesekkur ederiz!\n');
  commands.push('=====================================\n\n\n');
  
  // Kağıdı kes
  commands.push('\x1D\x56\x00'); // ESC V 0 (tam kesim)
  
  return commands.join('');
}

/**
 * Fiş satırını biçimlendirir (Ürün Adı - Qty - Fiyat)
 * @private
 */
function formatItemLine(name, qty, price) {
  const maxNameLength = 30;
  const truncatedName = name.length > maxNameLength 
    ? name.substring(0, maxNameLength - 3) + '...' 
    : name;
  
  // Sağ tarafta qty ve price
  const qtyPrice = `${qty}x ${price} TRY`;
  const spacing = ' '.repeat(Math.max(1, 58 - truncatedName.length - qtyPrice.length));
  
  return truncatedName + spacing + qtyPrice;
}

/**
 * Yazıcının bağlantı durumunu kontrol eder
 * @returns {Promise<boolean>} - true: yazıcı bağlı, false: yazıcı bağlı değil
 */
export const checkPrinterConnection = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch('/printer/status', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response.ok;
    } catch (err) {
      clearTimeout(timeoutId);
      return false;
    }
  } catch (err) {
    return false;
  }
};

/**
 * Yazıcıyı test et (test fiş yazdır)
 * @returns {Promise<Object>} - Yazıcı yanıtı
 */
export const testPrinter = async () => {
  return printReceipt({
    tableId: 0,
    tableName: 'TEST',
    items: [
      { name: 'Cay', qty: 1, price: 5.00 },
      { name: 'Kahve', qty: 2, price: 10.00 }
    ],
    totalAmount: 25.00,
    paymentType: 'NAKIT',
    type: 'customer'
  });
};
