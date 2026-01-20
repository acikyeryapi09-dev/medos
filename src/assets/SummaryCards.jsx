import React, { useState, useEffect, useRef, useCallback, useMemo, Suspense } from "react";
import { motion } from "framer-motion";
import {
  LayoutGrid, GlassWater, Anchor, LogOut,
  CreditCard, Banknote, Waves, Settings,
  PlusCircle, Trash2, Users, Clock,
  ClipboardList, Sparkles, Trophy, Zap, CheckCircle2, XCircle,
  Edit, Save, X, UserPlus, Package, Eye, EyeOff,
  AlertTriangle, Activity, BarChart3, Printer, PieChart as PieChartIcon, TrendingUp,
  UtensilsCrossed, Plus, Hourglass, DollarSign
} from "lucide-react";
import { supabase } from "../supabaseClient";
import { sendPaymentToPaygo } from "../services/paygoService";
import { printReceipt } from "../services/printerService";
import { ErrorBoundary } from "../components/ErrorBoundary";
import {
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, AreaChart, Area
} from 'recharts';

// ============= CUSTOM HOOKS =============

function useDeviceDetect() {
  const [isTouchDevice, setIsTouchDevice] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia("(pointer:coarse)").matches : false));
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 768 : false));

  useEffect(() => {
    const mql = (typeof window !== 'undefined' && window.matchMedia) ? window.matchMedia("(pointer:coarse)") : null;
    const handleChange = () => setIsTouchDevice(mql ? mql.matches : false);
    if (mql) {
      if (typeof mql.addEventListener === 'function') mql.addEventListener('change', handleChange);
      else if (typeof mql.addListener === 'function') mql.addListener(handleChange);
    }

    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', checkMobile);

    return () => {
      if (mql) {
        if (typeof mql.removeEventListener === 'function') mql.removeEventListener('change', handleChange);
        else if (typeof mql.removeListener === 'function') mql.removeListener(handleChange);
      }
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  return { isTouchDevice, isMobile };
}

function useSwipeGesture(onSwipe) {
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const minSwipeDistance = 50;

  const handleTouchStart = useCallback((e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  }, []);

  const handleTouchMove = useCallback((e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    if (isLeftSwipe || isRightSwipe) {
      onSwipe(isLeftSwipe ? 'left' : 'right', distance);
    }
  }, [touchStart, touchEnd, onSwipe, minSwipeDistance]);

  return {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd
  };
}

function usePointerDrag(onDrag) {
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const elementRef = useRef(null);

  const handlePointerDown = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
    setStartPos({ x: e.clientX, y: e.clientY });
    if (elementRef.current) {
      elementRef.current.setPointerCapture(e.pointerId);
    }
  }, []);

  const handlePointerMove = useCallback((e) => {
    if (!isDragging) return;
    e.preventDefault();
    const deltaX = e.clientX - startPos.x;
    const deltaY = e.clientY - startPos.y;
    onDrag({ deltaX, deltaY, x: e.clientX, y: e.clientY });
  }, [isDragging, startPos, onDrag]);

  const handlePointerUp = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    if (elementRef.current) {
      elementRef.current.releasePointerCapture(e.pointerId);
    }
  }, []);

  return {
    ref: elementRef,
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    isDragging
  };
}

function useLongPress(callback, duration = 500) {
  const timeout = useRef(null);
  const [isLongPressing, setIsLongPressing] = useState(false);

  const start = useCallback((e) => {
    e.preventDefault();
    setIsLongPressing(false);
    timeout.current = setTimeout(() => {
      setIsLongPressing(true);
      callback(e);
    }, duration);
  }, [callback, duration]);

  const clear = useCallback(() => {
    if (timeout.current) {
      clearTimeout(timeout.current);
      timeout.current = null;
    }
    setIsLongPressing(false);
  }, []);

  return {
    onPointerDown: start,
    onPointerUp: clear,
    onPointerLeave: clear,
    isLongPressing
  };
}

function useDoubleTap(onDoubleTap, delay = 300) {
  const [lastTap, setLastTap] = useState(0);

  const handleTap = useCallback((e) => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTap;
    if (timeSinceLastTap < delay && timeSinceLastTap > 0) {
      e.preventDefault();
      onDoubleTap(e);
      setLastTap(0);
    } else {
      setLastTap(now);
    }
  }, [lastTap, delay, onDoubleTap]);

  return { onClick: handleTap };
}

// ============= CANLI STOK TAKİP WIDGET =============

function LiveStockMonitor({ activeShift, inventory }) {
  const [isMinimized, setIsMinimized] = useState(false);

  if (!activeShift) return null;

  const stockChanges = (activeShift?.startInventory || []).map(startItem => {
    const currentItem = inventory.find(i => i.id === startItem.id);
    const sold = startItem.stock - (currentItem?.stock || 0);
    const percentageSold = startItem.stock > 0
      ? Math.round((sold / startItem.stock) * 100)
      : 0;

    return {
      ...startItem,
      current: currentItem?.stock || 0,
      sold: sold,
      percentageSold: percentageSold,
      revenue: sold * startItem.price,
      status: currentItem?.stock === 0
        ? 'empty'
        : currentItem?.stock < 10
          ? 'critical'
          : sold > 0
            ? 'selling'
            : 'idle'
    };
  });

  const topSelling = [...stockChanges]
    .filter(i => i.sold > 0)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 3);

  const criticalStock = stockChanges.filter(i => i.status === 'critical' || i.status === 'empty');
  const totalRevenue = (stockChanges || []).reduce((sum, item) => sum + item.revenue, 0);

  if (isMinimized) {
    return (
      <button
        onClick={() => setIsMinimized(false)}
        className="fixed bottom-8 right-8 z-30 bg-gradient-to-r from-purple-600 to-purple-500 text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-all duration-300 animate-bounce">
        <Activity size={24} />
        {criticalStock.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center animate-pulse">
            {criticalStock.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed bottom-8 right-8 z-30 max-w-sm">
      <div className="bg-white rounded-[2.5rem] shadow-2xl border-4 border-purple-100 overflow-hidden animate-slideUp">
        <div className="bg-gradient-to-r from-purple-600 to-purple-500 p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity size={20} className="animate-pulse" />
              <span className="font-black text-sm uppercase">Canlı Takip</span>
            </div>
            <button
              onClick={() => setIsMinimized(true)}
              className="text-xs bg-white/20 px-3 py-1 rounded-full hover:bg-white/30 transition-colors">
              Küçült
            </button>
          </div>
          <div className="text-3xl font-black italic">
            {totalRevenue.toFixed(0)} ₺
          </div>
          <div className="text-[10px] opacity-75">Vardiya Cirosu</div>
        </div>

        {criticalStock.length > 0 && (
          <div className="p-4 bg-rose-50 border-b-2 border-rose-100">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={16} className="text-rose-600 animate-bounce" />
              <span className="text-xs font-black text-rose-600 uppercase">
                ⚠️ {criticalStock.length} Ürün Kritik
              </span>
            </div>
            <div className="space-y-2">
              {criticalStock.slice(0, 3).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 truncate">{item.name}</span>
                  <span className={`font-black px-2 py-1 rounded-full ${item.status === 'empty'
                    ? 'bg-rose-200 text-rose-700'
                    : 'bg-orange-200 text-orange-700'
                    }`}>
                    {item.current === 0 ? 'BİTTİ' : `${item.current} kaldı`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {topSelling.length > 0 && (
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Trophy size={16} className="text-yellow-600" />
              <span className="text-xs font-black text-slate-600 uppercase">
                🔥 Çok Satanlar
              </span>
            </div>
            <div className="space-y-3">
              {topSelling.map((item, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-slate-300">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-xs text-slate-700 truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-emerald-600 font-black text-sm">
                      {item.sold} adet
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${idx === 0
                          ? 'bg-gradient-to-r from-yellow-400 to-orange-500'
                          : idx === 1
                            ? 'bg-gradient-to-r from-cyan-400 to-blue-500'
                            : 'bg-gradient-to-r from-emerald-400 to-green-500'
                          }`}
                        style={{ width: `${item.percentageSold}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 min-w-[35px]">
                      {item.percentageSold}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center mt-1">
                    <span className="text-[10px] text-slate-400">
                      Kalan: {item.current}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600">
                      +{item.revenue.toFixed(0)} ₺
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {topSelling.length === 0 && criticalStock.length === 0 && (
          <div className="p-8 text-center">
            <BarChart3 size={32} className="mx-auto text-slate-200 mb-2" />
            <p className="text-xs text-slate-300 font-bold">
              Henüz satış yok
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============= SIDEBAR STOK ÖZETİ =============

function StockSummaryWidget({ activeShift, inventory }) {
  if (!activeShift) return null;

  const lowStockCount = inventory.filter(i => i.stock > 0 && i.stock < 10).length;
  const outOfStockCount = inventory.filter(i => i.stock === 0).length;
  const totalItems = inventory.length;

  return (
    <div className="p-6 bg-slate-800/50 rounded-[2rem] backdrop-blur mb-4">
      <div className="flex items-center gap-2 mb-4">
        <Package className="text-cyan-400" size={20} />
        <span className="text-[10px] uppercase font-black text-slate-400">
          Stok Durumu
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
            <span className="text-xs text-slate-400">Normal</span>
          </div>
          <span className="text-lg font-black text-emerald-400">
            {totalItems - lowStockCount - outOfStockCount}
          </span>
        </div>

        {lowStockCount > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-slate-400">Azalıyor</span>
            </div>
            <span className="text-lg font-black text-orange-400">
              {lowStockCount}
            </span>
          </div>
        )}

        {outOfStockCount > 0 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-slate-400">Tükendi</span>
            </div>
            <span className="text-lg font-black text-rose-400 animate-bounce">
              {outOfStockCount}
            </span>
          </div>
        )}
      </div>

      {(lowStockCount > 0 || outOfStockCount > 0) && (
        <div className="mt-4 pt-4 border-t border-slate-700">
          <p className="text-[10px] text-yellow-400 font-bold text-center animate-pulse">
            ⚠️ Stok kontrolü yapın!
          </p>
        </div>
      )}
    </div>
  );
}

// 📊 VARDIYA BAŞI-SONU STOK MUTABAKATASI GRAFİĞİ
// ============= NEWLAND SP630PRO ECR CİHAZ ENTEGRASYONU =============

/**
 * Newland SP630PRO ECR Cihazına ödeme bilgilerini gönderir
 * @param {number} amount - Ödeme tutarı
 * @param {string} paymentType - Ödeme türü ('nakit' veya 'kart')
 * @param {object} orderDetails - Sipariş detayları
 */
const _sendPaymentToECR = async (amount, paymentType, orderDetails = {}) => {
  try {
    const ecrIP = import.meta.env.VITE_ECR_IP;
    const ecrEnabled = import.meta.env.VITE_ECR_ENABLED === 'true';

    if (!ecrEnabled || !ecrIP) {
      console.warn('ECR cihazı devre dışı veya yapılandırılmadı');
      return { success: false, message: 'ECR cihazı yapılandırılmadı' };
    }

    // SP630PRO PAYGO formatında ödeme isteği
    const paymentPayload = {
      transactionType: 'SALE', // Satış işlemi
      amount: Math.round(amount * 100), // Tutarı cent cinsine dönüştür
      amountCurrency: 'TRY',
      paymentMethod: paymentType.toUpperCase() === 'NAKIT' ? 'CASH' : 'CARD',
      orderId: orderDetails.orderId || `ORDER_${Date.now()}`,
      terminalId: 'POS001',
      merchantId: 'MEDOS',
      orderDescription: orderDetails.description || 'Masa Hesabı',
      timeout: 60,
      // Adisyon detayları
      lineItems: (orderDetails.items || []).map(item => ({
        description: item.name,
        quantity: item.qty || 1,
        unitPrice: Math.round(item.price * 100),
        totalPrice: Math.round(item.price * item.qty * 100),
        departmentCode: item.departmentCode || '01', // Varsayılan departman
        taxCode: item.taxCode || '01' // Varsayılan KDV oranı
      }))
    };

    // ECR cihazına istek gönder
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    
    let response;
    try {
      response = await fetch(`${ecrIP}/api/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(paymentPayload),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      throw new Error(`ECR yanıt kodu: ${response.status}`);
    }

    const result = await response.json();

    return {
      success: result.status === 'SUCCESS' || result.approved === true,
      message: result.message || 'İşlem Başarılı',
      transactionId: result.transactionId,
      receiptNumber: result.receiptNumber,
      response: result
    };
  } catch (error) {
    console.error('ECR ödeme hatası:', error);
    let errorMsg = 'Cihazla iletişim kurulamadı';
    
    if (error.name === 'AbortError') {
      errorMsg = 'ECR cihazı timeout (15s)';
    } else if (error.message.includes('Failed to fetch')) {
      errorMsg = 'ECR IP adresi yanlış veya cihaz offline';
    } else if (error.message.includes('CORS')) {
      errorMsg = 'CORS hatası - cihaz konfigürasyonu kontrol edin';
    }
    
    return {
      success: false,
      message: errorMsg,
      error: error
    };
  }
};

/**
 * ECR Cihazından Z-Raporu alır
 */
const getECRZReport = async () => {
  try {
    const ecrIP = import.meta.env.VITE_ECR_IP;
    const ecrEnabled = import.meta.env.VITE_ECR_ENABLED === 'true';

    if (!ecrEnabled || !ecrIP) {
      return { success: false, message: 'ECR cihazı yapılandırılmadı' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    
    let response;
    try {
      response = await fetch(`${ecrIP}/api/zreport`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      throw new Error(`ECR Z-Raporu hatası: ${response.status}`);
    }

    const result = await response.json();
    return {
      success: true,
      data: result,
      message: 'Z-Raporu alındı'
    };
  } catch (error) {
    console.error('Z-Raporu hatası:', error);
    let errorMsg = 'Z-Raporu alınamadı';
    if (error.name === 'AbortError') {
      errorMsg = 'Z-Raporu timeout';
    } else if (error.message.includes('Failed to fetch')) {
      errorMsg = 'Cihaza bağlanılamadı';
    }
    return {
      success: false,
      message: errorMsg
    };
  }
};

/**
 * ECR Cihazının bağlantı durumunu kontrol eder
 */
const checkECRConnection = async () => {
  try {
    const ecrIP = import.meta.env.VITE_ECR_IP;
    const ecrEnabled = import.meta.env.VITE_ECR_ENABLED === 'true';

    if (!ecrEnabled || !ecrIP) {
      return { connected: false, status: 'Devre Dışı' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    let response;
    try {
      response = await fetch(`${ecrIP}/api/status`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.ok) {
      const data = await response.json();
      return {
        connected: true,
        status: 'Bağlı',
        deviceInfo: data,
        lastCheck: new Date().toLocaleTimeString('tr-TR')
      };
    }
    return { connected: false, status: 'Cihaz Yanıt Vermedi' };
  } catch (error) {
    return { connected: false, status: 'Bağlantı Hatası', error: error.message };
  }
};

/**
 * Adisyon kalemlerini ECR formatına dönüştürür
 */
const _mapOrdersToECRFormat = (orders, inventory) => {
  const departmentMap = {
    'bar': '01',
    'cafe': '02',
    'kitchen': '02'
  };

  const kdvMap = {
    'bar': '01', // 8% KDV
    'cafe': '02'  // 8% KDV
  };

  return orders.map(order => {
    const inventoryItem = inventory.find(i => i.name === order.item_name);
    return {
      name: order.item_name,
      qty: order.qty || 1,
      price: order.price,
      departmentCode: departmentMap[inventoryItem?.category] || '01',
      taxCode: kdvMap[inventoryItem?.category] || '01'
    };
  });
};

// ============= HELPER FUNCTIONS =============

const aggregateOrders = (orders) => {
  const map = new Map();
  // Sort orders by date descending first so the first order in the list is the latest
  const sortedOrders = [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  sortedOrders.forEach(o => {
    if (!map.has(o.item_name)) {
      map.set(o.item_name, {
        ...o,
        qty: o.qty, // Initialize with this order's qty
        totalPrice: o.price * o.qty,
        orders: [o] // Keep track of individual orders
      });
    } else {
      const existing = map.get(o.item_name);
      existing.qty += o.qty;
      existing.totalPrice += o.price * o.qty;
      existing.orders.push(o);
      // Keep the latest timestamp
      if (new Date(o.created_at) > new Date(existing.created_at)) {
        existing.created_at = o.created_at;
        existing.status = o.status; // Latest order status
      }
    }
  });
  return Array.from(map.values());
};

// ============= PRINT RECEIPT COMPONENT =============

function PrintReceipt({ table, orders, payments: _payments }) {
  // Use the same filtering logic as the table view: orders after table.opened_at
  const activeOrders = (orders || []).filter(o => {
    if (o.table_id !== table.id) return false;
    // Allow 1 second buffer like in the main view
    return !table.opened_at || new Date(o.created_at) >= new Date(new Date(table.opened_at).getTime() - 1000);
  });

  const aggregatedOrders = aggregateOrders(activeOrders);

  const now = new Date().toLocaleString('tr-TR');

  return (
    <div className="print-receipt">
      <h1 style={{ fontWeight: 'bold', textAlign: 'center', marginBottom: '8px' }}>🏖️ Medos İskele Beach Pos</h1>
      <p style={{ textAlign: 'center', fontSize: '10px', marginBottom: '4px' }}>{table.name}</p>
      <p style={{ textAlign: 'center', fontSize: '10px', marginBottom: '12px' }}>{now}</p>

      <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '8px 0' }} />

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', paddingBottom: '4px' }}>Ürün</th>
            <th style={{ textAlign: 'center', paddingBottom: '4px' }}>Ad.</th>
            <th style={{ textAlign: 'right', paddingBottom: '4px' }}>Tutar</th>
          </tr>
        </thead>
        <tbody>
          {aggregatedOrders.map((order, i) => (
            <tr key={i}>
              <td style={{ padding: '2px 0' }}>{order.item_name}</td>
              <td style={{ textAlign: 'center', padding: '2px 0' }}>{order.qty}</td>
              <td style={{ textAlign: 'right', padding: '2px 0' }}>{(order.price * order.qty).toFixed(2)} ₺</td>
            </tr>
          ))}
        </tbody>
      </table>

      <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '8px 0' }} />

      <div className="total-row" style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '14px', marginTop: '8px' }}>
        <span>TOPLAM:</span>
        <span>{table.total.toFixed(2)} ₺</span>
      </div>

      <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '10px' }}>
        Bizi tercih ettiğiniz için teşekkürler!
      </p>
      <p style={{ textAlign: 'center', fontSize: '8px', marginTop: '4px', color: '#666' }}>
        * Bu fiş bilgi amaçlıdır *
      </p>
    </div>
  );
}

// ============= COMPONENTS =============

function StaffCard({ user, onEdit, onDelete }) {
  const [showPin, setShowPin] = useState(false);

  return (
    <div className="bg-white p-6 rounded-[2rem] shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-slate-100 hover:border-cyan-200 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white font-black text-2xl">
            {user.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <div>
            <h3 className="font-black text-lg text-slate-900">{user.name || 'İsimsiz'}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${user.role === 'admin'
                ? 'bg-purple-100 text-purple-600'
                : 'bg-emerald-100 text-emerald-600'
                }`}>
                {user.role === 'admin' ? '👑 Admin' : '👤 Personel'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(user)}
            className="p-2 bg-cyan-50 text-cyan-600 rounded-xl hover:bg-cyan-100 transition-colors">
            <Edit size={18} />
          </button>
          <button
            onClick={() => onDelete(user.id)}
            className="p-2 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-colors">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 p-3 bg-slate-50 rounded-xl">
        <span className="text-xs font-bold text-slate-500">PIN:</span>
        <span className="text-lg font-black tracking-widest text-slate-900">
          {showPin ? user.pin : '••••'}
        </span>
        <button
          onClick={() => setShowPin(!showPin)}
          className="ml-auto text-slate-400 hover:text-slate-600 transition-colors">
          {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

function InventoryCard({ item, onEdit, onDelete }) {
  const stockStatus = item.stock === 0 ? 'empty' : item.stock < 10 ? 'low' : 'good';

  return (
    <div className="bg-white p-6 rounded-[2rem] shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-slate-100 hover:border-cyan-200 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-black text-lg text-slate-900">{item.name}</h3>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${item.category === 'bar'
              ? 'bg-blue-100 text-blue-600'
              : 'bg-orange-100 text-orange-600'
              }`}>
              {item.category === 'bar' ? '🍹 Bar' : '🍽️ Mutfak'}
            </span>
          </div>

          <div className="flex items-center gap-4 mt-3">
            <div className="text-3xl font-black italic text-cyan-600">
              {item.price} ₺
            </div>
            <div className={`px-4 py-2 rounded-xl font-black text-sm ${stockStatus === 'empty'
              ? 'bg-rose-100 text-rose-600'
              : stockStatus === 'low'
                ? 'bg-orange-100 text-orange-600'
                : 'bg-emerald-100 text-emerald-600'
              }`}>
              {stockStatus === 'empty' ? '❌ Stok Yok' : `📦 Stok: ${item.stock}`}
            </div>
          </div>
        </div>

        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(item)}
            className="p-2 bg-cyan-50 text-cyan-600 rounded-xl hover:bg-cyan-100 transition-colors">
            <Edit size={18} />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-2 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-colors">
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ⚡ Masa kartı hesap hesaplama fonksiyonu
function calculateTableBalance(tableId, orders) {
  if (!orders || orders.length === 0) return 0;
  
  // Belirli masa için tüm aktif (ödenmemiş) siparişleri filtrele
  // Status 'Ödendi' değilse (ya da paid=false ise) hesaba ekle
  const tableOrders = orders.filter(order => {
    const isActiveOrder = order.table_id === tableId;
    const isUnpaid = order.status !== 'Ödendi' && (!order.paid || order.paid === false);
    return isActiveOrder && isUnpaid;
  });
  
  // Price * Qty hesapla
  return tableOrders.reduce((sum, order) => {
    const price = parseFloat(order.price) || 0;
    const qty = parseInt(order.qty) || 1;
    return sum + (price * qty);
  }, 0);
}

// ✨ Border rengi dinamik hesapla
function _getTableBorderColor(balance) {
  if (balance === 0) return 'border-slate-300';
  if (balance < 500) return 'border-yellow-400';
  if (balance < 1500) return 'border-orange-500';
  return 'border-red-600';
}

// ============= DURUM İKONLARI =============
const TableStatusIcon = ({ balance, isLoading }) => {
  if (isLoading) return <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity }}><Hourglass className="text-amber-400" size={28} /></motion.div>;
  return balance > 0 ? (
    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
      <UtensilsCrossed className="text-white drop-shadow-lg" size={32} />
    </motion.div>
  ) : (
    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
      <Plus className="text-white drop-shadow-lg" size={32} />
    </motion.div>
  );
};

// ============= DURUM RENGİ ve STİLİ HESAPLA =============
// Restorana özel psikolojik renk sistemi:
// 🟢 Boş (Yeşil) - Güven ve müsaitlik
// 🔴 Dolu (Kırmızı) - Aciliyet ve yoğunluk
// 🟣 Hesap İstendi (Mor) - Kasiyerin dikkatini çekmek
// 🟡 Kirli/Temizleniyor (Sarı) - Hazırlık aşaması
const getTableStatusStyle = (balance) => {
  // Durum 1: Boş Masa (0 ₺) - YEŞİL
  if (balance === 0) {
    return {
      bg: 'from-emerald-400 to-emerald-500',        // Yeşil gradient
      border: 'border-emerald-600',                  // Yeşil sınır
      status: 'empty',                               // Durum kodu
      textColor: 'text-white',                       // Beyaz yazı
      accentColor: 'from-emerald-500 to-emerald-600', // Yeşil aksent
      icon: Plus,                                    // Plus ikonu
      psychologicalMeaning: 'Güven ve müsaitlik'
    };
  } 
  // Durum 2: Dolu Masa (0 < balance < 200 ₺) - KIRMIZI
  else if (balance > 0 && balance < 200) {
    return {
      bg: 'from-red-500 to-red-600',                 // Kırmızı gradient
      border: 'border-red-700',                      // Kırmızı sınır
      status: 'occupied',                            // Durum kodu
      textColor: 'text-white',                       // Beyaz yazı
      accentColor: 'from-red-600 to-red-700',        // Kırmızı aksent
      icon: UtensilsCrossed,                         // Servis tabağı ikonu
      psychologicalMeaning: 'Aciliyet ve yoğunluk'
    };
  } 
  // Durum 3: Hesap İstendi (balance >= 200 ₺) - MOR
  else if (balance >= 200) {
    return {
      bg: 'from-violet-500 to-violet-600',           // Mor gradient
      border: 'border-violet-700',                   // Mor sınır
      status: 'payment-pending',                     // Durum kodu
      textColor: 'text-white',                       // Beyaz yazı
      accentColor: 'from-violet-600 to-violet-700',  // Mor aksent
      icon: DollarSign,                              // Para ikonu
      psychologicalMeaning: 'Kasiyerin dikkatini çek'
    };
  }
};

// ============= KİRLİ/TEMİZLENİYOR DURUMU (Opsiyonel) =============
// table.status === 'dirty' olduğunda kullanılır
const _getDirtyTableStyle = () => {
  return {
    bg: 'from-amber-400 to-amber-500',               // Sarı gradient
    border: 'border-amber-600',                      // Sarı sınır
    status: 'dirty',                                 // Durum kodu
    textColor: 'text-slate-900',                     // Koyu yazı
    accentColor: 'from-amber-500 to-amber-600',      // Sarı aksent
    icon: Hourglass,                                 // Kum saati ikonu
    psychologicalMeaning: 'Hazırlık aşamasında'
  };
};

function SwipeableTableCardInner({ table, onSelect, onDelete, isSelected, isAdmin, paymentNode, orders = [] }) {
  const [offset, setOffset] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [duration, setDuration] = useState("");
  const [isHovered, setIsHovered] = useState(false);

  // 💰 Dinamik hesap hesapla
  const balance = useMemo(() => calculateTableBalance(table.id, orders), [table.id, orders]);
  const statusStyle = useMemo(() => getTableStatusStyle(balance), [balance]);

  useEffect(() => {
    if (!table.opened_at) {
      const t = setTimeout(() => setDuration(""), 0);
      return () => clearTimeout(t);
    }

    const updateDuration = () => {
      const start = new Date(table.opened_at);
      const now = new Date();
      const diffMs = now - start;
      const diffMins = Math.floor(diffMs / 60000);
      const hrs = Math.floor(diffMins / 60)
      const mins = diffMins % 60;
      setDuration(hrs > 0 ? `${hrs}s ${mins}dk` : `${mins}dk`);
    };

    const t = setTimeout(() => updateDuration(), 0);
    const interval = setInterval(updateDuration, 60000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, [table.opened_at]);

  const swipeHandlers = useSwipeGesture((direction) => {
    if (direction === 'left' && isAdmin && balance === 0) {
      setOffset(-80);
      setIsDeleting(true);
    } else if (direction === 'right') {
      setOffset(0);
      setIsDeleting(false);
    }
  });

  const handleDelete = () => {
    onDelete(table.id);
    setOffset(0);
    setIsDeleting(false);
  };

  // ============= ANIMASYON VARIANTLARI =============
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.4, ease: "easeOut" }
    }
  };

  const cardVariants = {
    idle: { scale: 1 },
    hover: { scale: 1.05, transition: { duration: 0.3, type: "spring", stiffness: 300 } },
    tap: { scale: 0.95, transition: { duration: 0.1 } }
  };

  const pulseVariants = {
    pulse: {
      boxShadow: [
        "0 0 0 0 rgba(244, 114, 14, 0.4)",
        "0 0 0 10px rgba(244, 114, 14, 0)"
      ],
      transition: { duration: 2, repeat: Infinity }
    }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className={`relative group transition-all duration-500 ${isSelected ? 'col-span-2 row-span-2 z-20' : ''}`}
    >
      {isDeleting && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-gradient-to-r from-rose-500 to-pink-600 flex items-center justify-end pr-8 rounded-[3rem] z-0 shadow-lg"
        >
          <motion.button
            whileHover={{ scale: 1.2 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleDelete}
            className="text-white"
          >
            <Trash2 size={32} />
          </motion.button>
        </motion.div>
      )}

      <div
        {...swipeHandlers}
        style={{ transform: `translateX(${offset}px)`, transition: 'transform 0.3s' }}
        className="relative z-10 h-full"
      >
        <motion.div
          variants={cardVariants}
          initial="idle"
          whileHover={!isSelected ? "hover" : undefined}
          whileTap={!isSelected ? "tap" : undefined}
          animate={statusStyle.status === 'payment-pending' && !isSelected ? "pulse" : undefined}
          custom={statusStyle.status === 'payment-pending' && !isSelected ? pulseVariants : {}}
          onMouseEnter={() => !isSelected && setIsHovered(true)}
          onMouseLeave={() => !isSelected && setIsHovered(false)}
          onClick={() => !isSelected && onSelect(table)}
          className={`w-full h-full min-h-[12rem] rounded-[3rem] font-black relative overflow-hidden cursor-pointer
          ${!isSelected ? 'shadow-xl hover:shadow-2xl' : 'bg-white rounded-[2rem] shadow-2xl border-4 border-emerald-400 ring-4 ring-emerald-100 p-6'}`}
        >
          {/* ============= GLASSMORPHISM BACKGROUND =============*/}
          {!isSelected && (
            <div
              className={`absolute inset-0 bg-gradient-to-br ${statusStyle.bg} backdrop-blur-md`}
              style={{
                background: `linear-gradient(135deg, var(--color-from), var(--color-to))`,
                opacity: 0.95
              }}
            >
              <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
              <div className="absolute -inset-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-40 animate-shimmer"></div>
            </div>
          )}

          {/* ============= PULSE EFFECT BACKGROUND (Hesap İstendi) =============*/}
          {statusStyle.status === 'payment-pending' && !isSelected && (
            <motion.div
              animate={{
                boxShadow: [
                  "inset 0 0 0 0 rgba(139, 92, 246, 0.4)",
                  "inset 0 0 0 15px rgba(139, 92, 246, 0)"
                ]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0"
            />
          )}

          {/* ============= KART İÇERİĞİ =============*/}
          <div className="relative z-10 w-full h-full flex flex-col items-center justify-center gap-2">
            {isSelected ? (
              // ============= SEÇİLİ MASA GÖRÜNÜMÜ =============
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="w-full h-full flex flex-col"
              >
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <motion.div
                      className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow-lg"
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 200 }}
                    >
                      {table.name.replace('Masa ', '')}
                    </motion.div>
                    <div>
                      <h3 className="text-2xl font-black italic text-slate-800">{table.name}</h3>
                      <p className="text-sm text-slate-500">Detaylar</p>
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onSelect(null)}
                    className="p-3 bg-slate-100 rounded-full text-slate-500 hover:bg-rose-100 hover:text-rose-500 transition-colors shadow-md"
                  >
                    <X size={24} />
                  </motion.button>
                </div>
                {paymentNode}
              </motion.div>
            ) : (
              // ============= NORMAL MASA KARTLARI =============
              <motion.div className="flex flex-col items-center w-full h-full justify-center gap-3">
                {/* MASA NUMARASI DAIRESEL */}
                <motion.div
                  className="relative"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
                >
                  <div className={`w-24 h-24 rounded-full bg-gradient-to-br ${statusStyle.accentColor} shadow-lg flex items-center justify-center border-4 ${statusStyle.border} relative`}>
                    <span className="text-4xl font-black text-white">
                      {table.name.replace('Masa ', '')}
                    </span>
                    
                    {/* PULSE RING */}
                    {(statusStyle.status === 'occupied' || statusStyle.status === 'payment-pending') && (
                      <motion.div
                        className="absolute inset-0 rounded-full border-2 border-white"
                        animate={{ scale: [1, 1.3], opacity: [1, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      />
                    )}
                  </div>

                  {/* DURUM İKONU - SAĞ ALT */}
                  <motion.div
                    className="absolute -bottom-2 -right-2 bg-gradient-to-br from-white to-gray-100 rounded-full p-2 shadow-xl border-2 border-white"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 250, delay: 0.2 }}
                  >
                    <statusStyle.icon className={`${statusStyle.textColor === 'text-white' ? 'text-amber-600' : 'text-slate-600'}`} size={20} />
                  </motion.div>
                </motion.div>

                {/* PARA MİKTARI */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-center"
                >
                  {balance > 0 ? (
                    <>
                      <p className="text-sm font-semibold opacity-80 tracking-wider">TOPLAM</p>
                      <p className="text-3xl font-black tracking-tight">{balance.toFixed(2)} ₺</p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-black opacity-90">Boş Masa</p>
                      <p className="text-sm opacity-70">Müşteri bekliyor</p>
                    </>
                  )}
                </motion.div>

                {/* ZAMANLANDIRICISI */}
                {duration && balance > 0 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    className="flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full text-xs font-bold border border-white/30 shadow-lg"
                  >
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity }}>
                      <Clock size={14} />
                    </motion.div>
                    <span>{duration}</span>
                  </motion.div>
                )}

                {/* PAYMENT WAITING BADGE */}
                {balance >= 200 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex items-center gap-2 bg-gradient-to-r from-violet-500 to-violet-600 px-3 py-1 rounded-full text-xs font-bold text-white shadow-lg border border-violet-700/50"
                  >
                    <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1, repeat: Infinity }}>
                      <CreditCard size={12} />
                    </motion.div>
                    HESAP İSTENDİ
                  </motion.div>
                )}
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>

      {/* ============= DELETE BUTTON (HOVER) =============*/}
      {isAdmin && balance === 0 && !isDeleting && !isSelected && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={isHovered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
          whileHover={{ scale: 1.3, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => onDelete(table.id)}
          className="absolute top-4 right-4 text-slate-400 hover:text-rose-500 shadow-lg z-50"
        >
          <Trash2 size={24} />
        </motion.button>
      )}
    </motion.div>
  );
}

// Memoized component - sadece props değişince re-render
const SwipeableTableCard = React.memo(
  SwipeableTableCardInner,
  (prevProps, nextProps) => {
    // Only re-render if these props change
    return (
      prevProps.table.id === nextProps.table.id &&
      prevProps.table.status === nextProps.table.status &&
      prevProps.table.total === nextProps.table.total &&
      prevProps.isSelected === nextProps.isSelected &&
      prevProps.orders?.length === nextProps.orders?.length
    );
  }
);

function DraggableQuantityControl({ value, onChange, max, min = 1 }) {
  const dragStartValue = useRef(value);

  const dragHandlers = usePointerDrag(({ deltaX }) => {
    const sensitivity = 5;
    const change = Math.floor(deltaX / sensitivity);
    const newValue = Math.max(min, Math.min(max, dragStartValue.current + change));
    if (newValue !== value) {
      onChange(newValue);
    }
  });

  const handlePointerDown = (e) => {
    dragStartValue.current = value;
    dragHandlers.onPointerDown(e);
  };

  return (
    <div className="select-none">
      <div className="flex items-center justify-between mb-4 bg-gradient-to-r from-slate-100 to-cyan-50 p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl lg:rounded-[2rem] font-black text-3xl sm:text-4xl lg:text-6xl italic tracking-tighter border-4 border-cyan-100">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (value > min) onChange(value - 1);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="hover:text-cyan-600 hover:scale-125 transition-all duration-300 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 flex items-center justify-center active:scale-90 touch-none">
          −
        </button>

        <div
          {...dragHandlers}
          onPointerDown={handlePointerDown}
          className={`text-cyan-600 cursor-grab text-2xl sm:text-4xl lg:text-5xl ${dragHandlers.isDragging ? 'cursor-grabbing scale-110' : ''} transition-transform touch-none`}
        >
          {value}
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            if (value < max) onChange(value + 1);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="hover:text-cyan-600 hover:scale-125 transition-all duration-300 w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 flex items-center justify-center active:scale-90 touch-none">
          +
        </button>
      </div>

      <p className="text-center text-[8px] sm:text-xs text-slate-400 font-bold mt-2 sm:mt-3">
        👆 Kaydırarak ayarla veya ± butonlarını kullan
      </p>
    </div>
  );
}

function LongPressMenuItem({ item, onSelect, onQuickAdd }) {
  const longPressHandlers = useLongPress((e) => {
    if (item.stock <= 0) return;
    e.preventDefault();
    if ('vibrate' in navigator) navigator.vibrate(100);
    onQuickAdd(item);
  }, 500);

  const doubleTapHandlers = useDoubleTap((e) => {
    if (item.stock <= 0) return;
    if ('vibrate' in navigator) navigator.vibrate([30, 50]);
    onQuickAdd(item);
  });

  const handleClick = useCallback((e) => {
    if (longPressHandlers.isLongPressing) {
      e.preventDefault();
      return;
    }
    if (item.stock <= 0) return;
    onSelect(item);
  }, [item, onSelect, longPressHandlers.isLongPressing]);

  return (
    <button
      {...longPressHandlers}
      {...doubleTapHandlers}
      onClick={handleClick}
      disabled={item.stock <= 0}
      className={`p-10 rounded-[3rem] shadow-lg hover:shadow-2xl transition-all duration-300 text-center flex flex-col items-center group transform hover:scale-105 hover:-translate-y-2 active:scale-95 select-none
        ${item.stock <= 0 ? 'bg-white opacity-40 cursor-not-allowed grayscale'
          : item.category === 'bar' ? 'bg-cyan-50' : 'bg-white'} 
        `}
    >
      <span className={`text-3xl font-black italic mb-2 tracking-tighter transition-all duration-300 ${item.category === 'bar' ? 'text-orange-500' : 'text-slate-900 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-cyan-600 group-hover:to-blue-600'}`}>
        {item.price} ₺
      </span>
      <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${item.category === 'bar' ? 'text-orange-600' : 'text-slate-400 group-hover:text-cyan-600'}`}>
        {item.name}
      </span>
      <div className={`mt-6 text-[10px] font-black px-5 py-2 rounded-full tracking-widest transition-all duration-300
        ${item.stock <= 0 ? 'bg-rose-100 text-rose-600 animate-pulse' : item.stock < 10 ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'}`}>
        {item.stock <= 0 ? 'TÜKENDİ' : `STOK: ${item.stock}`}
      </div>
      <p className="text-[8px] text-slate-300 mt-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        Basılı tut: Hızlı ekle
      </p>
    </button>
  );
}

function PullToRefresh({ onRefresh, children }) {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startY = useRef(0);
  const threshold = 80;

  const handleTouchStart = (e) => {
    if (window.scrollY === 0) {
      startY.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e) => {
    if (window.scrollY === 0 && startY.current) {
      const currentY = e.touches[0].clientY;
      const distance = Math.max(0, currentY - startY.current);
      setPullDistance(Math.min(distance, threshold * 1.5));
    }
  };

  const handleTouchEnd = async () => {
    if (pullDistance >= threshold) {
      setIsRefreshing(true);
      await onRefresh();
      setTimeout(() => setIsRefreshing(false), 500);
    }
    setPullDistance(0);
    startY.current = 0;
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ transform: `translateY(${pullDistance * 0.5}px)`, transition: pullDistance === 0 ? 'transform 0.3s' : 'none' }}
    >
      {pullDistance > 0 && (
        <div className="flex items-center justify-center h-16 text-cyan-600 font-bold">
          {isRefreshing ? (
            <div className="animate-spin w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full" />
          ) : (
            <span>{pullDistance >= threshold ? '↓ Bırak ve Yenile' : '↓ Yenile için çek'}</span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

const NavBtn = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`lg:w-full flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1 lg:gap-4 p-2 lg:p-5 rounded-lg lg:rounded-[1.5rem] transition-all duration-300 transform hover:scale-105 active:scale-95 min-h-[52px] ${active ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-xl scale-105' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    title={label}>
    {React.cloneElement(icon, { size: 20, className: active ? 'animate-pulse' : '' })}
    <span className="text-[8px] lg:text-[10px] font-black uppercase tracking-[0.2em] hidden lg:block">{label}</span>
  </button>
);

// ============= ECR DONANIM DURUMU GOSTERGESI =============
function ECRStatusIndicator({ status }) {
  if (!status) return null;

  const isConnected = status.connected;
  const lastCheck = status.lastCheck || new Date().toLocaleTimeString('tr-TR');

  return (
    <div className={`p-3 rounded-[1.5rem] text-[10px] font-bold tracking-widest flex items-center gap-2 ${
      isConnected
        ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-300'
        : 'bg-rose-100 text-rose-700 border-2 border-rose-300 animate-pulse'
    }`}>
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-600' : 'bg-rose-600 animate-pulse'}`} />
      <span>ECR: {status.status}</span>
      {isConnected && <span className="text-[8px] opacity-60 ml-auto">{lastCheck}</span>}
    </div>
  );
}

// ============= MAIN APP DEVAMI =============

function AppContent() {
  const [activePage, setActivePage] = useState("login");
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

  const [users, setUsers] = useState([]);
  const [activeShift, setActiveShift] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [shiftReport, setShiftReport] = useState(null);
  const [reportTab, setReportTab] = useState('z-report'); // 'z-report' | 'stock-analysis' | 'detailed-inventory'
  const [selectedAnalysisShift, setSelectedAnalysisShift] = useState(null);

  const [inventory, setInventory] = useState([]);
  const [tables, setTables] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [qty, setQty] = useState(1);

  const [notification, setNotification] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [todaySales, setTodaySales] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [confetti, setConfetti] = useState(false);
  const [showShiftWelcome, setShowShiftWelcome] = useState(false);
  const [dbError, setDbError] = useState(null);

  // ECR Cihazı Durumu
  const [ecrStatus, setEcrStatus] = useState(null);
  const [_ecrCheckInterval, _setEcrCheckInterval] = useState(null);  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [editingInventory, setEditingInventory] = useState(null);
  const [staffForm, setStaffForm] = useState({ name: '', pin: '', role: 'staff' });
  const [inventoryForm, setInventoryForm] = useState({ name: '', price: '', stock: '', category: 'bar' });

  const audioRef = useRef(null);
  const { isTouchDevice } = useDeviceDetect();

  const playSound = (type) => {
    const sounds = {
      success: 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3',
      click: 'https://assets.mixkit.co/active_storage/sfx/2997/2997-preview.mp3',
      error: 'https://assets.mixkit.co/active_storage/sfx/2955/2955-preview.mp3',
      cash: 'https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3'
    };

    if (audioRef.current) {
      audioRef.current.src = sounds[type] || sounds.click;
      audioRef.current.volume = 0.3;
      audioRef.current.play().catch(() => { });
    }
  };

  const vibrate = (pattern = 50) => {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  };

  const showNotification = useCallback((message, type = 'success') => {
    playSound(type);
    vibrate(type === 'success' ? 50 : [30, 50, 30]);
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  }, []);

  // 🔄 Masaları temiz şekilde yenile ve senkronize et
  const refreshTables = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // 1️⃣ Tüm açık masaları al
      const { data: allTables, error: tablesError } = await supabase
        .from('tables')
        .select('id, opened_at')
        .not('opened_at', 'is', null);

      if (tablesError) throw tablesError;

      if (!allTables || allTables.length === 0) {
        setIsLoading(false);
        return;
      }

      // 2️⃣ Her masa için ödenmemiş siparişleri kontrol et
      const { data: allOrders, error: ordersError } = await supabase
        .from('orders')
        .select('id, table_id, status, price, qty')
        .in('table_id', allTables.map(t => t.id));

      if (ordersError) throw ordersError;

      // 3️⃣ Tüm siparişleri ödendi olan masaları tespit et
      const tablesToClose = [];
      const tablesToKeepOpen = [];

      for (const table of allTables) {
        const tableOrders = (allOrders || []).filter(o => o.table_id === table.id);
        const hasUnpaidOrders = tableOrders.some(o => o.status !== 'Ödendi');

        if (!hasUnpaidOrders && tableOrders.length > 0) {
          // Tüm siparişler ödendi
          tablesToClose.push(table.id);
        } else if (tableOrders.length === 0) {
          // Siparişi olmayan açık masa (ghost masa)
          tablesToClose.push(table.id);
        } else {
          tablesToKeepOpen.push(table.id);
        }
      }

      // 4️⃣ Kapatılacak masaları kapat
      if (tablesToClose.length > 0) {
        const { error: closeError } = await supabase
          .from('tables')
          .update({
            opened_at: null,
            total: 0,
            status: 'Boş'
          })
          .in('id', tablesToClose);

        if (closeError) console.warn('⚠️ Masa kapatma uyarısı:', closeError.message);
        if (import.meta.env.DEV) {
          console.log(`🔄 RefreshTables: ${tablesToClose.length} masa kapatıldı`);
        }
      }

      // 5️⃣ Açık kalacak masaların toplam tutarını güncelle
      if (tablesToKeepOpen.length > 0) {
        for (const tableId of tablesToKeepOpen) {
          const tableOrders = (allOrders || []).filter(o => o.table_id === tableId);
          const unpaidOrders = tableOrders.filter(o => o.status !== 'Ödendi');
          const totalAmount = unpaidOrders.reduce((sum, o) => sum + ((o.price || 0) * (o.qty || 1)), 0);

          await supabase
            .from('tables')
            .update({ total: Math.max(0, totalAmount) })
            .eq('id', tableId);
        }
      }

      showNotification('Masalar yenilendi! ✅', 'success');
    } catch (err) {
      console.error('❌ RefreshTables Hatası:', err);
      showNotification('Masalar yenilenemedi: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showNotification]);

  const fetchData = useCallback(async () => {
    try {
      setDbError(null);
      
      // 🔐 SYNCHRONIZATION CHECK: Masaları orders tablosundan senkronize et
      try {
        const { data: allOrders, error: ordersError } = await supabase
          .from('orders')
          .select('id, table_id, status, price, qty');

        if (ordersError) throw ordersError;

        if (allOrders && allOrders.length > 0) {
          // Her masa için: tüm siparişler 'Ödendi' ise masayı kapalı olarak işaretle
          const { data: allTables, error: tablesError } = await supabase
            .from('tables')
            .select('id, opened_at');
          
          if (tablesError) throw tablesError;

          if (allTables && allTables.length > 0) {
            const tablesToClose = [];
            const tablesToUpdate = [];
            
            for (const table of allTables) {
              if (table.opened_at) { // Sadece açık masalar
                const tableOrders = allOrders.filter(o => o.table_id === table.id);
                const hasUnpaid = tableOrders.some(o => o.status !== 'Ödendi');
                
                if (!hasUnpaid && tableOrders.length > 0) {
                  // ✅ Tüm siparişler ödendi - masayı kapat
                  tablesToClose.push(table.id);
                } else if (hasUnpaid) {
                  // Ödenmemiş siparişler var - masanın toplam tutarını recalculate et
                  const unpaidTotal = tableOrders
                    .filter(o => o.status !== 'Ödendi')
                    .reduce((sum, o) => sum + ((o.price || 0) * (o.qty || 1)), 0);
                  
                  tablesToUpdate.push({ id: table.id, total: unpaidTotal });
                }
              }
            }
            
            // Toplu güncelleme - Kapatılacak masalar
            if (tablesToClose.length > 0) {
              const { error: closeErr } = await supabase
                .from('tables')
                .update({ opened_at: null, total: 0, status: 'Boş' })
                .in('id', tablesToClose);
              
              if (closeErr) console.warn('⚠️ Masa kapatma uyarısı:', closeErr.message);
            }

            // Toplu güncelleme - Açık kalacak masaların tutarı
            if (tablesToUpdate.length > 0) {
              for (const tableUpdate of tablesToUpdate) {
                await supabase
                  .from('tables')
                  .update({ total: tableUpdate.total })
                  .eq('id', tableUpdate.id);
              }
            }
              
            if (import.meta.env.DEV) {
              console.log(`🔐 Senkronizasyon: ${tablesToClose.length} masa kapatıldı, ${tablesToUpdate.length} masa güncellendi`);
            }
          }
        }
      } catch (syncErr) {
        // Senkronizasyon hatası kritik değil, devam et
        console.warn('⚠️ Senkronizasyon uyarısı:', syncErr.message);
      }
      
      // ⚡ OPTIMIZASYON: Promise.all ile paralel sorgular (3x daha hızlı)
      const [invRes, tblsRes, usrsRes, shiftsRes, ordersRes, paymentsRes] = await Promise.all([
        supabase.from('inventory').select('*').order('id'),
        supabase.from('tables').select('*').order('id'),
        supabase.from('users').select('*'),
        supabase.from('shifts').select('*').order('created_at', { ascending: false }).limit(20),
        supabase.from('orders').select('*').gte('created_at', new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()),
        supabase.from('payments').select('*').gte('created_at', new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString())
      ]);

      // ✅ Hataları sessiz mod'da işle (console.error kaldırıldı - production)
      if (invRes.error) setDbError(prev => prev || `Envanter tablosu hatası`);
      if (invRes.data) setInventory(invRes.data);

      if (tblsRes.error) setDbError(prev => prev || `Masalar tablosu hatası`);
      if (tblsRes.data) setTables(tblsRes.data);

      if (usrsRes.error) setDbError(prev => prev || `Kullanıcılar tablosu hatası`);
      if (usrsRes.data) setUsers(usrsRes.data);

      if (shiftsRes.data) {
        setShifts(shiftsRes.data);
        const currentActive = shiftsRes.data.find(s => !s.end_time);
        if (currentActive) {
          setActiveShift({
            id: currentActive.id,
            startTime: new Date(currentActive.start_time).toLocaleString('tr-TR'),
            rawStartTime: currentActive.start_time,
            startInventory: currentActive.start_inventory
          });
        }
      }

      if (ordersRes.data) {
        setRecentOrders(ordersRes.data);
        const total = ordersRes.data.reduce((sum, o) => sum + (o.price * o.qty), 0);
        setTodaySales(total);
        setOrderCount(ordersRes.data.length);
      }

      if (paymentsRes.data) {
        setRecentPayments(paymentsRes.data);
      }
    } catch (err) {
      // ⚠️ OPTIMIZASYON: Hataları sessiz mod'da log et (production)
      if (import.meta.env.DEV) {
        console.error("Veri çekme hatası:", err);
      }
      setDbError("Supabase bağlantısı kurulamadı veya tablo hatası mevcut.");
      showNotification("Veritabanı bağlantı hatası!", "error");
    }
  }, [showNotification]);

  useEffect(() => {
    // İlk açılışta masaları temizle ve yenile
    const initializeTables = async () => {
      try {
        await refreshTables();
      } catch (err) {
        console.warn('⚠️ refreshTables başlatma uyarısı:', err);
      }
      // Sonra normal veri çek
      await fetchData();
    };

    initializeTables();

    // ⚡ OPTIMIZASYON: Debounce real-time subscriptions (300ms) - çok sık refresh'i engelle
    let debounceTimer;
    const debouncedFetchData = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchData();
      }, 300);
    };

    const channel = supabase
      .channel('pos-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, debouncedFetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tables' }, debouncedFetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, debouncedFetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, debouncedFetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, debouncedFetchData)
      .subscribe();

    // ECR Cihazı durumunu periyodik olarak kontrol et
    const checkECR = async () => {
      const status = await checkECRConnection();
      setEcrStatus(status);
    };

    // İlk kontrol
    checkECR();

    // 30 saniyede bir kontrol et
    const intervalId = setInterval(checkECR, 30000);
    _setEcrCheckInterval(intervalId);

    return () => {
      channel.unsubscribe();
      if (intervalId) clearInterval(intervalId);
    };
  }, [fetchData, refreshTables]);

  useEffect(() => {
    if (selectedTable) {
      // 💰 Dinamik hesabı calculateTableBalance fonksiyonuyla hesapla
      const tableBalance = calculateTableBalance(selectedTable.id, recentOrders);
      setPaymentAmount(tableBalance);
    }
  }, [selectedTable, recentOrders]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        if (isInventoryModalOpen) {
          setIsInventoryModalOpen(false);
          setEditingInventory(null);
          setInventoryForm({ name: '', price: '', stock: '', category: 'bar' });
        }
        if (isStaffModalOpen) {
          setIsStaffModalOpen(false);
          setEditingStaff(null);
          setStaffForm({ name: '', pin: '', role: 'staff' });
        }
        if (isOrderModalOpen) {
          setIsOrderModalOpen(false);
          setQty(1);
          setSelectedItem(null);
        }
        if (isPaymentModalOpen) {
          setIsPaymentModalOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isInventoryModalOpen, isStaffModalOpen, isOrderModalOpen, isPaymentModalOpen]);

  const handleSaveStaff = async () => {
    if (!staffForm.name || !staffForm.pin) {
      showNotification("Tüm alanları doldurun!", "error");
      return;
    }

    if (staffForm.pin.length !== 4) {
      showNotification("PIN 4 haneli olmalı!", "error");
      return;
    }

    setIsLoading(true);

    try {
      if (editingStaff) {
        const { error } = await supabase
          .from('users')
          .update({
            name: staffForm.name,
            pin: staffForm.pin,
            role: staffForm.role
          })
          .eq('id', editingStaff.id);

        if (error) throw error;
        showNotification("Personel güncellendi! ✅", "success");
      } else {
        const { error } = await supabase
          .from('users')
          .insert([{
            name: staffForm.name,
            pin: staffForm.pin,
            role: staffForm.role
          }]);

        if (error) throw error;
        showNotification("Personel eklendi! 🎉", "success");
      }

      setIsStaffModalOpen(false);
      setStaffForm({ name: '', pin: '', role: 'staff' });
      setEditingStaff(null);
      await fetchData();
    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteStaff = async (id) => {
    if (!window.confirm("Bu personeli silmek istediğinize emin misiniz?")) return;

    try {
      const { error } = await supabase.from('users').delete().eq('id', id);
      if (error) throw error;
      showNotification("Personel silindi", "success");
      await fetchData();
    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    }
  };

  const handleEditStaff = (user) => {
    setEditingStaff(user);
    setStaffForm({
      name: user.name,
      pin: user.pin,
      role: user.role
    });
    setIsStaffModalOpen(true);
  };

  const handleSaveInventory = async () => {
    if (!inventoryForm.name || !inventoryForm.price || !inventoryForm.stock) {
      showNotification("Tüm alanları doldurun!", "error");
      return;
    }

    if (parseFloat(inventoryForm.price) <= 0) {
      showNotification("Fiyat 0'dan büyük olmalı!", "error");
      return;
    }

    if (parseInt(inventoryForm.stock) < 0) {
      showNotification("Stok negatif olamaz!", "error");
      return;
    }

    setIsLoading(true);

    try {
      if (editingInventory) {
        const { error } = await supabase
          .from('inventory')
          .update({
            name: inventoryForm.name,
            price: parseFloat(inventoryForm.price),
            stock: parseInt(inventoryForm.stock),
            category: inventoryForm.category
          })
          .eq('id', editingInventory.id);

        if (error) throw error;
        showNotification("Ürün güncellendi! ✅", "success");
      } else {
        const { error } = await supabase
          .from('inventory')
          .insert([{
            name: inventoryForm.name,
            price: parseFloat(inventoryForm.price),
            stock: parseInt(inventoryForm.stock),
            category: inventoryForm.category
          }]);

        if (error) throw error;
        showNotification("Ürün eklendi! 🎉", "success");
      }

      setIsInventoryModalOpen(false);
      setInventoryForm({ name: '', price: '', stock: '', category: 'bar' });
      setEditingInventory(null);
      await fetchData();
    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteInventory = async (id) => {
    if (!window.confirm("Bu ürünü silmek istediğinize emin misiniz?")) return;

    try {
      const { error } = await supabase.from('inventory').delete().eq('id', id);
      if (error) throw error;
      showNotification("Ürün silindi", "success");
      await fetchData();
    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    }
  };

  const handleEditInventory = (item) => {
    setEditingInventory(item);
    setInventoryForm({
      name: item.name,
      price: item.price.toString(),
      stock: item.stock.toString(),
      category: item.category
    });
    setIsInventoryModalOpen(true);
  };

  const handleLogin = (pin) => {
    if (users.length === 0) {
      showNotification("Lütfen bekleyin...", "error");
      fetchData();
      return;
    }
    const user = users.find(u => String(u.pin).trim() === String(pin).trim());
    if (user) {
      setCurrentUser(user);
      setIsAdmin(user.role === 'admin');
      setActivePage("tables");
      showNotification(`Hoşgeldin, ${user.name || 'Kullanıcı'}! 👋`, "success");
    } else {
      showNotification("Hatalı PIN!", "error");
    }
  };

  const addTable = async () => {
    setIsLoading(true);
    playSound('click');
    vibrate(30);

    try {
      const nextTableNum = tables.length > 0
        ? Math.max(...tables.map(t => parseInt(t.name.split(' ')[1]) || 0)) + 1
        : 1;

      const { error } = await supabase
        .from('tables')
        .insert([{ name: `Masa ${nextTableNum}`, total: 0 }]);

      if (error) {
        showNotification("Masa eklenemedi!", "error");
      } else {
        showNotification("Yeni masa eklendi! ✨", "success");
        fetchData();
      }
    } catch (err) {
      console.error('Start shift error:', err);
      showNotification("Bir hata oluştu!", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const removeTable = async (id) => {
    if (!window.confirm("Bu masayı silmek istediğinize emin misiniz?")) return;

    playSound('click');
    vibrate([30, 50]);

    try {
      const { error } = await supabase.from('tables').delete().eq('id', id);
      if (error) {
        showNotification("Masa silinemedi!", "error");
      } else {
        if (selectedTable?.id === id) setSelectedTable(null);
        showNotification("Masa silindi", "success");
        fetchData();
      }
    } catch (err) {
      showNotification("Bir hata oluştu!", "error");
    }
  };

  const startShift = async () => {
    if (inventory.length === 0) {
      showNotification("Stok verileri yükleniyor...", "error");
      return;
    }

    if (!currentUser) {
      showNotification("Oturum açmış kullanıcı bulunamadı!", "error");
      return;
    }

    console.log("Starting shift for user:", currentUser);
    setIsLoading(true);

    try {
      const startInv = inventory.map(i => ({
        id: i.id,
        name: i.name,
        stock: Number(i.stock) || 0,
        price: Number(i.price) || 0
      }));

      const shiftData = {
        staff_name: currentUser.name || 'Bilinmeyen',
        start_inventory: startInv,
        start_time: new Date().toISOString()
      };

      // UUID kontrolü: Eğer ID UUID formatında değilse (örn. sayıysa) 
      // veri tabanında hataya sebep olmaması için user_id'yi göndermiyoruz
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(currentUser.id);
      if (isUUID) {
        shiftData.user_id = currentUser.id;
      }

      console.log("Inserting shift data:", shiftData);

      const { data, error } = await supabase
        .from('shifts')
        .insert([shiftData])
        .select()
        .single();

      if (error) {
        console.error("Supabase Start Shift Error:", error);
        // Supabase error 22P02: invalid text representation for UUID
        if (error.code === '22P02' || error.message?.includes('uuid')) {
          throw new Error("Veritabanı tipi uyuşmazlığı. Lütfen 'fix_shift_userid.sql' dosyasındaki kodu Supabase SQL Editor'de çalıştırarak kolon tipini düzeltin.");
        }
        // Check for NOT NULL violation on user_id
        if (error.message?.includes('null value in column "user_id"')) {
          throw new Error("Kullanıcı ID hatası. Lütfen 'fix_shift_userid.sql' dosyasını Supabase SQL Editor'de çalıştırın.");
        }
        throw error;
      }

      console.log("Shift started successfully:", data);

      setActiveShift({
        id: data.id,
        startTime: new Date(data.start_time).toLocaleString('tr-TR'),
        rawStartTime: data.start_time,
        startInventory: startInv
      });
      setShiftReport(null);
      setShowShiftWelcome(true);
      setConfetti(true);
      setTimeout(() => {
        setShowShiftWelcome(false);
        setConfetti(false);
      }, 4000);
      showNotification("Vardiya başlatıldı! 🚀", "success");
      await fetchData();
    } catch (err) {
      console.error("Caught error in startShift:", err);
      showNotification("Vardiya başlatılamadı: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const endShift = async () => {
    if (!activeShift) {
      console.warn("endShift called but activeShift is null");
      return;
    }

    console.log("Ending shift operation started for ID:", activeShift.id);
    setIsLoading(true);

    try {
      const currentInventory = inventory || [];
      // NEW LOGIC: Calculate revenue from ORDERS instead of stock diff
      // This prevents errors from manual stock adjustments
      console.log("Fetching orders since:", activeShift.rawStartTime);

      const { data: shiftOrders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .gte('created_at', activeShift.rawStartTime);

      if (ordersError) throw ordersError;

      // Group orders by item
      const itemSales = {};
      let totalRev = 0;

      shiftOrders.forEach(order => {
        const lineTotal = order.price * order.qty;
        totalRev += lineTotal;

        if (!itemSales[order.item_name]) {
          itemSales[order.item_name] = { qty: 0, revenue: 0 };
        }
        itemSales[order.item_name].qty += order.qty;
        itemSales[order.item_name].revenue += lineTotal;
      });

      // Build the report based on inventory list to match UI structure
      // We map over current inventory but pull sold data from our orders calculation
      const report = currentInventory.map(item => {
        const salesData = itemSales[item.name] || { qty: 0, revenue: 0 };
        const originalStartItem = activeShift.startInventory?.find(i => i.id === item.id);
        const startStock = originalStartItem ? Number(originalStartItem.stock) : 0;

        return {
          name: item.name,
          start: startStock, // Just for display
          current: Number(item.stock),
          sold: salesData.qty,
          revenue: salesData.revenue
        };
      });

      // Also include items that might have been sold but deleted from inventory (edge case)
      // or items not in current inventory view? Assuming inventory list is complete.

      const endInv = currentInventory.map(i => ({
        id: i.id,
        name: i.name,
        stock: Number(i.stock) || 0,
        price: Number(i.price) || 0
      }));

      console.log("Calculated Totals:", { totalRev, reportLength: report.length });

      if (isNaN(totalRev)) {
        console.error("Critical calculation error: total_revenue is NaN", report);
        throw new Error("Hesaplama hatası: Ciro rakam değil (NaN).");
      }

      const updatePayload = {
        end_time: new Date().toISOString(),
        end_inventory: endInv,
        total_revenue: totalRev
      };

      console.log("Sending update to Supabase:", updatePayload);

      const { data, error } = await supabase.from('shifts')
        .update(updatePayload)
        .eq('id', activeShift.id)
        .select();

      if (error) {
        console.error("Supabase Update Error Details:", error);
        throw new Error(`Veritabanı hatası (${error.code}): ${error.message}`);
      }

      // ECR cihazından Z-Raporu al
      const zReportResult = await getECRZReport();
      if (zReportResult.success) {
        console.log('Z-Raporu başarıyla alındı:', zReportResult.data);
        // Z-Raporu verilerini gerekirse Supabase'e kaydet
        if (zReportResult.data) {
          try {
            await supabase.from('shifts').update({
              ecr_z_report: zReportResult.data,
              ecr_z_report_date: new Date().toISOString()
            }).eq('id', activeShift.id);
          } catch (reportErr) {
            console.warn('Z-Raporu kaydedilemedi:', reportErr);
          }
        }
      } else {
        console.warn('Z-Raporu alınamadı:', zReportResult.message);
      }

      setShiftReport({
        items: report.sort((a, b) => b.revenue - a.revenue), // Sort by revenue
        startTime: activeShift.startTime,
        endTime: new Date().toLocaleString('tr-TR'),
        totalRev: totalRev,
        ecrZReport: zReportResult.success ? zReportResult.data : null
      });

      setActiveShift(null);
      setActivePage("reports");

      if (totalRev > 1000) {
        setConfetti(true);
        setTimeout(() => setConfetti(false), 3000);
      }

      showNotification(`Vardiya başarıyla kapandı! ${totalRev.toFixed(0)} ₺ 🎉`, "success");
      await fetchData();
    } catch (err) {
      console.error("EndShift Catch Block:", err);
      showNotification("Sistem Hatası: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAdd = useCallback(async (item) => {
    if (!selectedTable) {
      showNotification("Önce masa seç!", "error");
      return;
    }

    if (item.stock < 1) {
      showNotification("Stok yok!", "error");
      return;
    }

    if (!activeShift && !isAdmin) {
      showNotification("Vardiya kapalı!", "error");
      return;
    }

    setIsLoading(true);

    try {
      // Get latest table data to prevent race conditions
      const { data: latestTable, error: tableFetchError } = await supabase
        .from('tables')
        .select('*')
        .eq('id', selectedTable.id)
        .single();

      if (tableFetchError) throw tableFetchError;

      const now = new Date().toISOString();
      const firstOrder = latestTable.total === 0;

      const [orderRes, invRes, tableRes] = await Promise.all([
        supabase.from('orders').insert([{
          table_id: selectedTable.id,
          item_name: item.name,
          qty: 1,
          price: item.price,
          user_id: currentUser?.id,
          created_at: now,
          status: 'verildi'
        }]),
        supabase.from('inventory').update({ stock: item.stock - 1 }).eq('id', item.id),
        supabase.from('tables').update({
          total: latestTable.total + item.price,
          ...(firstOrder ? { opened_at: now } : {})
        }).eq('id', selectedTable.id)
      ]);

      if (orderRes.error || invRes.error || tableRes.error) {
        throw new Error("Sipariş eklenirken hata oluştu");
      }

      showNotification(`⚡ ${item.name} eklendi`, "success");

      setInventory(prev => prev.map(i =>
        i.id === item.id ? { ...i, stock: i.stock - 1 } : i
      ));
      setTables(prev => prev.map(t =>
        t.id === selectedTable.id ? { ...t, total: t.total + item.price } : t
      ));
      setSelectedTable(prev => prev ? { ...prev, total: prev.total + item.price } : null);

    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [selectedTable, activeShift, isAdmin, currentUser, showNotification]);

  const addOrder = useCallback(async () => {
    if (!selectedItem || !selectedTable) return;

    if (selectedItem.stock < qty) {
      showNotification(`Yetersiz stok!(Kalan: ${selectedItem.stock})`, "error");
      return;
    }

    if (!activeShift && !isAdmin) {
      showNotification("Vardiya kapalı!", "error");
      return;
    }

    setIsLoading(true);

    try {
      // Get latest table data to prevent race conditions
      const { data: latestTable, error: tableFetchError } = await supabase
        .from('tables')
        .select('id, total, opened_at')
        .eq('id', selectedTable.id)
        .single();

      if (tableFetchError) {
        throw new Error('Masa bilgisi alınamadı: ' + tableFetchError.message);
      }

      const now = new Date().toISOString();
      const firstOrder = !latestTable.opened_at;
      const totalPrice = (selectedItem.price || 0) * qty;

      // ✅ SADECE GEREKLI ALANLAR: table_id, item_name, qty, price
      // NOT: ecr_error, active_order_count, is_active, status gibi alanlar yazılmıyor
      const orderData = {
        table_id: selectedTable.id,
        item_name: selectedItem.name,
        qty: qty,
        price: selectedItem.price || 0,
        user_id: currentUser?.id,
        created_at: now,
        status: 'verildi'
      };

      const [orderRes, invRes, tableRes] = await Promise.all([
        supabase.from('orders').insert([orderData]),
        supabase.from('inventory').update({ stock: selectedItem.stock - qty }).eq('id', selectedItem.id),
        supabase.from('tables').update({
          total: latestTable.total + totalPrice,
          ...(firstOrder ? { opened_at: now, status: 'Açık' } : {})
        }).eq('id', selectedTable.id)
      ]);

      // Hata kontrolü - detaylı mesajlar
      if (orderRes.error) {
        throw new Error('Sipariş eklenirken hata: ' + orderRes.error.message);
      }
      if (invRes.error) {
        throw new Error('Stok güncellenirken hata: ' + invRes.error.message);
      }
      if (tableRes.error) {
        throw new Error('Masa güncellenirken hata: ' + tableRes.error.message);
      }

      showNotification(`${qty}x ${selectedItem.name} eklendi! ✅`, "success");

      // Local state güncellemeleri
      setInventory(prev => prev.map(i =>
        i.id === selectedItem.id ? { ...i, stock: i.stock - qty } : i
      ));
      
      const updatedTable = {
        ...selectedTable,
        total: latestTable.total + totalPrice,
        ...(firstOrder ? { opened_at: now, status: 'Açık' } : {})
      };
      
      setTables(prev => prev.map(t =>
        t.id === selectedTable.id ? updatedTable : t
      ));
      setSelectedTable(updatedTable);

      setIsOrderModalOpen(false);
      setQty(1);
      setSelectedItem(null);
      
      // Veriyi yenile
      await fetchData();

    } catch (err) {
      console.error('❌ addOrder Hatası:', err);
      showNotification("Hata: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [selectedItem, selectedTable, qty, activeShift, isAdmin, currentUser, showNotification, fetchData]);

  // 🔐 Masa durumunu orders tablosundan senkronize et
  const syncTableStatus = useCallback(async (tableId) => {
    try {
      const { data: tableOrders, error: ordersError } = await supabase
        .from('orders')
        .select('id, status, price, qty')
        .eq('table_id', tableId);

      if (ordersError) throw ordersError;

      // Tüm siparişler 'Ödendi' ise masa otomatik kapanır
      const hasUnpaidOrders = tableOrders?.some(o => o.status !== 'Ödendi') ?? false;

      if (!hasUnpaidOrders && tableOrders && tableOrders.length > 0) {
        // ✅ Tüm siparişler ödendi - masayı kapat
        const { error: updateError } = await supabase
          .from('tables')
          .update({
            opened_at: null,
            total: 0,
            status: 'Boş'
          })
          .eq('id', tableId);

        if (updateError) throw updateError;
        return { synced: true, closed: true };
      }

      return { synced: true, closed: false };
    } catch (err) {
      console.error('❌ Senkronizasyon Hatası:', err.message);
      return { synced: false, closed: false, error: err.message };
    }
  }, []);

  // 💣 Masa Zorla Kapat (Admin işlemi - tüm siparişleri kapalı işaretle)
  const forceCloseTable = useCallback(async (tableId) => {
    if (!isAdmin) {
      showNotification("Bu işlem için admin yetkisi gerekli!", "error");
      return false;
    }

    if (!window.confirm(
      '⚠️ Dikkat! Bu masa TÜM açık siparişlerini kapatacaktır.\nDevam etmek istediğinize emin misiniz?'
    )) {
      return false;
    }

    setIsLoading(true);
    playSound('error');
    vibrate([100, 50, 100, 50, 100]);

    try {
      // Step 1: Masanın tüm açık siparişlerini al
      const { data: openOrders, error: selectError } = await supabase
        .from('orders')
        .select('id')
        .eq('table_id', tableId)
        .neq('status', 'Ödendi');

      if (selectError) throw selectError;

      // Step 2: Tüm açık siparişleri 'Ödendi' olarak işaretle
      if (openOrders && openOrders.length > 0) {
        const orderIds = openOrders.map(o => o.id);
        const { error: updateOrdersError } = await supabase
          .from('orders')
          .update({ status: 'Ödendi' })
          .in('id', orderIds);

        if (updateOrdersError) throw updateOrdersError;
        console.log(`✅ ${orderIds.length} sipariş kapatıldı`);
      }

      // Step 3: Masayı kapat
      const { error: updateTableError } = await supabase
        .from('tables')
        .update({
          opened_at: null,
          total: 0,
          status: 'Boş'
        })
        .eq('id', tableId);

      if (updateTableError) throw updateTableError;

      // Step 4: UI güncelle
      setSelectedTable(null);
      setPaymentAmount(0);
      await fetchData();

      showNotification(`✅ Masa zorla kapatıldı ve tüm siparişler kapatıldı!`, "success");
      return true;
    } catch (err) {
      console.error('❌ Force Close Hatası:', err.message);
      showNotification(`❌ Masa kapatma başarısız: ${err.message}`, "error");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, showNotification, playSound, vibrate]);

  const handlePayment = async (type) => {
    // 💰 Dinamik hesabı hesapla
    const currentBalance = calculateTableBalance(selectedTable.id, recentOrders);
    
    if (paymentAmount <= 0) {
      showNotification("Geçersiz tutar!", "error");
      return;
    }

    if (paymentAmount > currentBalance) {
      showNotification("Masa bakiyesinden fazla ödeme girilemez!", "error");
      return;
    }

    setIsLoading(true);
    playSound('cash');
    vibrate([50, 100, 50]);

    try {
      // Get latest table data to prevent race conditions
      const { data: latestTable, error: tableFetchError } = await supabase
        .from('tables')
        .select('*')
        .eq('id', selectedTable.id)
        .single();

      if (tableFetchError) throw tableFetchError;

      // Masa bakiyesini dinamik olarak hesapla (orders'deki güncel veriye dayanarak)
      const actualBalance = calculateTableBalance(selectedTable.id, recentOrders);
      const remainingTotal = Math.max(0, actualBalance - paymentAmount);

      // Masanın siparişlerini al
      const { data: tableOrders } = await supabase
        .from('orders')
        .select('*')
        .eq('table_id', selectedTable.id)
        .gte('created_at', latestTable.opened_at || new Date().toISOString());

      // SP630PRO ECR PAYGO cihazına ödeme isteği gönder
      // type: 'Nakit' -> 'NAKIT', 'Kredi Kartı' -> 'KART'
      const paymentType = type === 'Nakit' ? 'NAKIT' : 'KART';
      console.log(`🔄 ${type} ödemesi ECR cihazına gönderiliyor: ${paymentAmount}₺`);
      
      // SP630PRO PAYGO cihazına ödeme isteği gönder (Try-Catch ile)
      let ecrResult;
      let requiresManualConfirm = false;
      let confirmationMessage = '';

      try {
        ecrResult = await sendPaymentToPaygo(paymentAmount, paymentType);
        console.log('📲 ECR Cihazı Yanıtı:', ecrResult);

        // ECR cihazı yanıt verdi ama hatası var mı kontrol et
        if (ecrResult?.requiresManualConfirm) {
          requiresManualConfirm = true;
          
          if (ecrResult.isTimeout) {
            confirmationMessage = `⏱️ ECR Cihazı Timeout!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
          } else if (ecrResult.isNetworkError) {
            confirmationMessage = `📡 ECR Network Hatası!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
          } else if (ecrResult.isJsonParseError) {
            confirmationMessage = `⚠️ ECR Cihaz Format Hatası!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
          } else if (ecrResult.isEmptyResponse) {
            confirmationMessage = `🔴 ECR Boş Yanıt!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
          } else if (ecrResult.isHttpError) {
            confirmationMessage = `⚠️ ECR HTTP Hatası (${ecrResult.message})!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
          } else if (ecrResult.isOfflineMode) {
            // Offline Mode - Dialog gösterme, direkt devam et
            console.log('ℹ️ ECR Offline Mode - Supabase ile işlem devam ediyor');
            requiresManualConfirm = false;
          } else {
            confirmationMessage = `⚠️ ECR Cihaz Hatası: ${ecrResult.message}!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
          }

          console.warn('⚠️ Manual Onay Gerekli:', ecrResult);
        } else {
          // ECR cihazı başarılı yanıt verdi
          console.log('✅ ECR Başarılı:', ecrResult);
          requiresManualConfirm = false;
        }
      } catch (ecrError) {
        // ECR servisinde beklenmeyen hata
        console.error('❌ ECR Servisi Hatası:', ecrError.message);
        requiresManualConfirm = true;
        confirmationMessage = `❌ ECR Cihaz Hatası!\n\nOdeme tutarı: ${paymentAmount}₺\n\nMasa ${latestTable.name}, Ödeme türü: ${type}\n\nÖdemeyi manuel olarak onaylayıp masayı kapatmak istiyorsunuz?`;
        ecrResult = { status: 'error', message: ecrError.message };
      }

      // MANUEL ONAY ADIMI: Cihaz hata verdiyse kullanıcıya sor
      if (requiresManualConfirm) {
        setIsLoading(false);
        const userConfirms = window.confirm(confirmationMessage);
        setIsLoading(true);

        if (!userConfirms) {
          // Kullanıcı onaylamadı
          console.log('❌ Kullanıcı manual onayı reddetti');
          showNotification("Ödeme işlemi iptal edildi.", "info");
          setIsLoading(false);
          return;
        }
        
        // Kullanıcı onayladı - devam et
        console.log('✅ Kullanıcı manual onayı kabul etti');
        playSound('success');
        vibrate([100, 50, 100]);
      } else {
        // ECR normal yanıt verdi
        playSound('success');
        vibrate([100, 50, 100]);
      }

      // ✅ ODA KAPANMA LOJISI (ECR başarılı olsun ya da olmasın, manuel onay da dahil)
      // Supabase'e ödeme kaydını ekle
      const paymentInsertData = {
        table_id: selectedTable.id,
        amount: paymentAmount,
        payment_type: type,
        user_id: currentUser?.id,
        created_at: new Date().toISOString()
        // NOT: ecr_transaction_id ve ecr_receipt_number yazılmıyor (payments tablosunda yoksa)
      };

      // ECR yanıtı varsa ve valid fieldlar varsa ekle
      if (ecrResult?.transaction_id) {
        paymentInsertData.ecr_transaction_id = ecrResult.transaction_id;
      } else if (ecrResult?.transactionId) {
        paymentInsertData.ecr_transaction_id = ecrResult.transactionId;
      }

      const { error: paymentError } = await supabase.from('payments').insert([paymentInsertData]);

      if (paymentError) {
        console.error('❌ Supabase Payment Insert Hatası:', paymentError.message);
        throw paymentError;
      }

      // Masanın bakiyesini güncelle (masa tamamen ödendiyse kapanır)
      // ✅ SADECE GEREKLI ALANLAR: total, opened_at, status
      // NOT: active_order_count gibi var olmayan sütunlar yazılmıyor
      const tableUpdateData = {
        total: Math.max(0, remainingTotal)
      };
      
      if (remainingTotal <= 0) {
        tableUpdateData.opened_at = null;
        tableUpdateData.status = 'Boş';
      }

      const { error: updateError } = await supabase
        .from('tables')
        .update(tableUpdateData)
        .eq('id', selectedTable.id);

      if (updateError) {
        console.error('❌ Supabase Table Update Hatası:', updateError.message);
        throw updateError;
      }

      // � Masa kapanıyorsa siparişleri 'Tamamlandı' olarak işaretle
      if (remainingTotal <= 0 && tableOrders && tableOrders.length > 0) {
        const orderIds = tableOrders.map(o => o.id);
        const { error: deleteError } = await supabase
          .from('orders')
          .delete()
          .in('id', orderIds);
        
        if (deleteError) {
          console.warn('⚠️ Sipariş silme uyarısı:', deleteError.message);
        } else {
          console.log('✅ Siparişler silindi');
          setRecentOrders(prev => prev.filter(order => order.table_id !== selectedTable.id));
        }
      }

      // 🖨️ Ödeme başarılı oldu, termal yazıcıya fiş gönder (arka planda, hata görmezden gel)
      if (remainingTotal <= 0) {
        // Masa tamamen ödendiyse hem mutfak hem müşteri fiş
        try {
          await Promise.all([
            printReceipt({
              tableId: selectedTable.id,
              tableName: selectedTable.name,
              items: tableOrders ? tableOrders.map(o => ({
                name: o.item_name,
                qty: o.qty,
                price: o.price
              })) : [],
              totalAmount: paymentAmount,
              paymentType: paymentType,
              type: 'kitchen' // Mutfak fiş
            }),
            printReceipt({
              tableId: selectedTable.id,
              tableName: selectedTable.name,
              items: tableOrders ? tableOrders.map(o => ({
                name: o.item_name,
                qty: o.qty,
                price: o.price
              })) : [],
              totalAmount: paymentAmount,
              paymentType: paymentType,
              type: 'customer' // Müşteri fiş
            })
          ]);
        } catch (printerErr) {
          // Yazıcı hatası silent - ödeme etkilenmez
          console.warn('⚠️ Yazıcı uyarısı (fiş yazdırılamadı):', printerErr.message);
        }
      }

      // Başarı mesajı göster
      let statusMsg = '✅ Ödeme başarılı';
      
      if (ecrResult?.isOfflineMode) {
        statusMsg = '📴 ECR Offline - Supabase ile işlem yapıldı';
      } else if (requiresManualConfirm) {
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

      // Eğer masa tamamen ödendiyse, ödeme modalını kapat
      if (remainingTotal <= 0) {
        setIsPaymentModalOpen(false);
        setSelectedTable(null);
      } else {
        // Aksi takdirde, kalan tutarı göster
        setSelectedTable(prev => prev ? { ...prev, total: remainingTotal } : null);
        setPaymentAmount(remainingTotal);
      }

      await fetchData();

    } catch (error) {
      // ❌ Kritik Hata (Fallback mode dışında)
      console.error('❌ Ödeme Kritik Hatası:', error.message);
      playSound('error');
      vibrate([100, 50, 100, 50, 100]);

      let userMessage = `❌ Ödeme İşlemi Başarısız:\n${error.message}`;
      
      if (error.message.includes('Supabase') || error.message.includes('database')) {
        userMessage = '❌ Veritabanı Hatası:\nSuabase bağlantısını kontrol edin.';
      } else if (error.message.includes('iptal')) {
        userMessage = '❌ İşlem İptal Edildi.\nLütfen tekrar deneyin.';
      }

      showNotification(userMessage, "error");

      console.error('Ödeme Hatası Detayları:', {
        errorMessage: error.message,
        paymentAmount,
        paymentType: type
      });
    } finally {
      setIsLoading(false);
    }
  };

  const _cancelOrder = async (order) => {
    if (!isAdmin) {
      showNotification("Bu işlem için yetkiniz yok!", "error");
      return;
    }

    if (!window.confirm(`${order.item_name} siparişini iptal etmek istediğinize emin misiniz?`)) return;

    setIsLoading(true);
    playSound('error');
    vibrate([100, 50, 100]);

    try {
      const item = inventory.find(i => i.name === order.item_name);

      // Get latest table data to prevent race conditions
      const { data: latestTable, error: tableFetchError } = await supabase
        .from('tables')
        .select('*')
        .eq('id', selectedTable.id)
        .single();

      if (tableFetchError) throw tableFetchError;

      const newTotal = Math.max(0, latestTable.total - (order.price * order.qty));

      const promises = [
        supabase.from('orders').delete().eq('id', order.id),
        supabase.from('tables').update({
          total: newTotal,
          ...(newTotal === 0 ? { opened_at: null } : {})
        }).eq('id', selectedTable.id)
      ];

      if (item) {
        promises.push(supabase.from('inventory').update({ stock: item.stock + order.qty }).eq('id', item.id));
      }

      const results = await Promise.all(promises);
      const error = results.find(r => r.error);
      if (error) throw error.error;

      showNotification("Sipariş iptal edildi", "success");
      await fetchData();
    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const _toggleOrderStatus = async (orderGroup) => {
    const newStatus = orderGroup.status === 'verildi' ? 'devam ediyor' : 'verildi';
    const orderIds = orderGroup.orders.map(o => o.id);

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .in('id', orderIds);

      if (error) throw error;
      showNotification("Durum güncellendi", "success");
      await fetchData();
    } catch (err) {
      showNotification("Hata: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (activePage === "login") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-cyan-900 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-cyan-500 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        <div className="bg-white p-6 sm:p-12 rounded-[2rem] sm:rounded-[3rem] w-full max-w-sm text-center shadow-2xl border-t-8 border-cyan-500 transform hover:scale-105 transition-all duration-300 relative z-10 mx-4">
          {dbError && (
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-rose-50 border-2 border-rose-200 rounded-xl sm:rounded-2xl text-rose-600 text-[9px] sm:text-[10px] font-black uppercase text-left flex items-start gap-2 animate-pulse">
              <AlertTriangle className="shrink-0" size={16} />
              <div>
                <p className="mb-1">⚠️ Veritabanı Hatası:</p>
                <p className="opacity-75 text-[8px] sm:text-[9px]">{dbError}</p>
              </div>
            </div>
          )}
          <div className="animate-bounce mb-4 sm:mb-6">
            <Waves className="mx-auto text-cyan-600" size={48} />
          </div>
          <h2 className="text-xl sm:text-3xl font-black mb-1 sm:mb-2 italic uppercase bg-gradient-to-r from-cyan-600 to-blue-600 bg-clip-text text-transparent">
            Medos İskele Beach Pos
          </h2>
          <p className="text-slate-400 text-[8px] sm:text-xs mb-1 uppercase tracking-wider">Güvenli Giriş</p>
          <p className="text-slate-300 text-[8px] mb-6 sm:mb-8">{isTouchDevice ? '📱 Touch Mode' : '🖱️ Desktop Mode'}</p>
          <div className="relative">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={4}
              placeholder="••••"
              onChange={(e) => {
                vibrate(10);
                if (e.target.value.length === 4) handleLogin(e.target.value);
              }}
              disabled={isLoading}
              className={`w-full bg-slate-100 p-4 sm:p-6 rounded-2xl sm:rounded-3xl text-center text-3xl sm:text-5xl font-black outline-none border-4 border-transparent focus:border-cyan-500 focus:shadow-xl tracking-[0.4em] transition-all duration-300 ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            />
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-4 border-cyan-500 border-t-transparent"></div>
              </div>
            )}
          </div>
        </div>
        <audio ref={audioRef} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900 font-sans relative">
      {confetti && (
        <div className="fixed inset-0 pointer-events-none z-50">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute animate-confetti"
              style={{
                left: `${Math.random() * 100}%`,
                top: `-${Math.random() * 20}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`
              }}
            >
              🎉
            </div>
          ))}
        </div>
      )}

      {notification && (
        <div className={`fixed top-4 right-4 sm:top-8 sm:right-8 z-50 p-4 sm:p-6 rounded-lg sm:rounded-[2rem] shadow-2xl transform animate-slideInRight min-w-[300px] sm:min-w-[320px] mx-2
            ${notification.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600' : 'bg-gradient-to-r from-rose-500 to-rose-600'}
      text-white font-black text-xs sm:text-sm flex items-center gap-3`}>
          {notification.type === 'success' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* SHIFT WELCOME OVERLAY */}
      {showShiftWelcome && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xl animate-fadeIn p-4 overflow-hidden">
          {/* Background Decorative Blobs */}
          <div className="absolute top-1/4 -left-20 w-80 h-80 bg-cyan-500/30 rounded-full blur-[100px] animate-pulse"></div>
          <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-blue-500/30 rounded-full blur-[100px] animate-pulse delay-700"></div>

          <div className="relative bg-white/10 backdrop-blur-2xl p-12 rounded-[4rem] border border-white/20 shadow-[0_32px_64px_-15px_rgba(0,0,0,0.5)] transform animate-scaleIn text-center max-w-lg w-full flex flex-col items-center">

            {/* Animated Icon Container */}
            <div className="relative mb-10 w-32 h-32">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full animate-pulse-glow opacity-50"></div>
              <div className="absolute inset-2 bg-slate-900/80 rounded-full flex items-center justify-center backdrop-blur-xl border border-white/10">
                <Sparkles className="text-cyan-400 animate-float" size={56} />
              </div>
            </div>

            <h2 className="text-5xl font-black mb-6 tracking-tighter leading-tight italic uppercase">
              <span className="block text-white mb-2">Harika Bir</span>
              <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 bg-clip-text text-transparent drop-shadow-sm">
                Vardiya, {currentUser?.name}!
              </span>
            </h2>

            <div className="h-1 w-24 bg-gradient-to-r from-transparent via-cyan-500 to-transparent mb-8"></div>

            <p className="text-cyan-100/70 font-bold text-xl uppercase tracking-[0.2em] mb-10">
              Sistem Hazır • İyi Çalışmalar
            </p>

            <div className="flex gap-6 items-center">
              <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center text-3xl animate-bounce delay-0 border border-white/5 shadow-inner">
                ☕
              </div>
              <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center text-3xl animate-bounce delay-150 border border-white/5 shadow-inner">
                🚀
              </div>
              <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center text-3xl animate-bounce delay-300 border border-white/5 shadow-inner">
                💰
              </div>
            </div>

            {/* Subtle Progress Bar for auto-close hint */}
            <div className="absolute bottom-0 left-0 h-2 bg-gradient-to-r from-cyan-500 to-blue-500 w-full animate-[shrinkW_4s_linear_forwards]"></div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 flex items-center justify-center pointer-events-none">
          <div className="bg-white p-8 rounded-[2rem] shadow-2xl">
            <div className="animate-spin w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full"></div>
          </div>
        </div>
      )}

      <aside className="fixed bottom-0 left-0 right-0 lg:relative lg:bottom-auto w-full h-auto max-h-screen lg:w-72 lg:h-auto bg-gradient-to-r lg:bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col p-3 lg:p-8 shrink-0 shadow-2xl border-t lg:border-t-0 z-40 overflow-y-auto lg:overflow-visible scrollbar-hide">
        <div className="flex items-center gap-2 mb-3 lg:mb-12 text-cyan-400 font-black italic text-base lg:text-xl uppercase tracking-tighter group cursor-pointer flex-shrink-0">
          <Waves size={20} className="group-hover:animate-bounce flex-shrink-0" />
          <span className="hidden lg:block">Medos İskele</span>
        </div>

        <div className="hidden lg:block mb-8 p-6 bg-slate-800/50 rounded-[2rem] backdrop-blur">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="text-yellow-400" size={20} />
            <span className="text-[10px] uppercase font-black text-slate-400">Bugün</span>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">Satış</span>
              <span className="text-2xl font-black italic text-cyan-400">{todaySales.toFixed(0)} ₺</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-400">Sipariş</span>
              <span className="text-xl font-black text-emerald-400">{orderCount}</span>
            </div>
          </div>
        </div>

        <StockSummaryWidget activeShift={activeShift} inventory={inventory} />

        <ECRStatusIndicator status={ecrStatus} />

        <nav className="flex flex-col gap-3 flex-1 overflow-y-auto">
          <NavBtn active={activePage === 'tables'} onClick={() => { setActivePage('tables'); playSound('click'); vibrate(20); }} icon={<LayoutGrid />} label="Masalar" />
          <NavBtn active={activePage === 'bar'} onClick={() => { setActivePage('bar'); playSound('click'); vibrate(20); }} icon={<GlassWater />} label="Bar" />
          <NavBtn active={activePage === 'cafe'} onClick={() => { setActivePage('cafe'); playSound('click'); vibrate(20); }} icon={<Anchor />} label="Mutfak" />
          {isAdmin && (
            <div className="mt-2 lg:mt-6 pt-2 lg:pt-6 border-t border-slate-700 space-y-3">
              <NavBtn active={activePage === 'users'} onClick={() => { setActivePage('users'); playSound('click'); vibrate(20); }} icon={<Users />} label="Personel" />
              <NavBtn active={activePage === 'inventory'} onClick={() => { setActivePage('inventory'); playSound('click'); vibrate(20); }} icon={<Settings />} label="Stok/Fiyat" />
              <NavBtn active={activePage === 'reports'} onClick={() => { setActivePage('reports'); playSound('click'); vibrate(20); }} icon={<ClipboardList />} label="Raporlar" />
            </div>
          )}
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-700 space-y-4 text-center font-black">
          {currentUser && (
            <div className="flex items-center gap-3 p-2 lg:p-4 bg-slate-800/50 rounded-2xl backdrop-blur">
              <div className="w-8 lg:w-10 h-8 lg:h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center text-white font-black text-xs lg:text-sm">
                {(currentUser.name || 'U')[0]}
              </div>
              <div className="text-left flex-1 hidden lg:block">
                <div className="text-[10px] text-slate-400 uppercase">Aktif</div>
                <div className="text-sm text-white truncate">{currentUser.name || currentUser.pin}</div>
              </div>
            </div>
          )}
          {!activeShift ? (
            <button onClick={startShift} className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 p-3 lg:p-4 rounded-xl lg:rounded-2xl text-[9px] lg:text-[10px] uppercase flex items-center justify-center gap-2 hover:scale-105 hover:shadow-xl transition-all duration-300 active:scale-95 flex-shrink-0">
              <Clock size={16} /> <span className="hidden lg:inline">Vardiya Aç</span>
            </button>
          ) : (
            <button onClick={endShift} className="w-full bg-gradient-to-r from-rose-600 to-rose-500 p-3 lg:p-4 rounded-xl lg:rounded-2xl text-[9px] lg:text-[10px] uppercase flex items-center justify-center gap-2 hover:scale-105 hover:shadow-xl transition-all duration-300 active:scale-95 animate-pulse flex-shrink-0">
              <LogOut size={16} /> <span className="hidden lg:inline">Vardiya Kapat</span>
            </button>
          )}
          <button onClick={() => {
            setActivePage('login');
            setCurrentUser(null);
            setIsAdmin(false);
            setSelectedTable(null);
            setActiveShift(null);
            playSound('click');
            showNotification("Çıkış yapıldı", "success");
          }} className="text-slate-400 text-[9px] lg:text-[10px] uppercase hover:text-white transition-colors flex-shrink-0">
            Güvenli Çıkış
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-12 overflow-y-auto pb-24 lg:pb-0">
        <PullToRefresh onRefresh={fetchData}>
          {activePage === 'tables' && (
            <div>
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                    Masa Planı
                  </h2>
                  <p className="text-slate-400 text-xs sm:text-sm mt-2 flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                    {tables.length} aktif masa
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={addTable}
                    disabled={isLoading}
                    className="bg-gradient-to-r from-cyan-600 to-cyan-500 text-white px-4 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-4 rounded-lg sm:rounded-2xl font-black uppercase text-[10px] sm:text-xs flex items-center gap-2 shadow-xl hover:scale-105 hover:shadow-2xl transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                    <PlusCircle size={16} /> Yeni Masa Ekle
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                {tables.map(t => (
                  <SwipeableTableCard
                    key={t.id}
                    table={t}
                    orders={recentOrders}
                    onSelect={(table) => {
                      if (selectedTable?.id === table?.id) {
                        setSelectedTable(null);
                      } else {
                        setSelectedTable(table);
                        playSound('click');
                        vibrate(30);
                      }
                    }}
                    onDelete={removeTable}
                    isSelected={selectedTable?.id === t.id}
                    isAdmin={isAdmin}
                    paymentNode={selectedTable?.id === t.id ? (
                      <div className="w-full flex flex-col gap-2 sm:gap-3">
                        {/* Sipariş Detayları - Başlık */}
                        <div className="bg-gradient-to-r from-cyan-50 to-blue-50 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-cyan-200">
                          <p className="text-center text-xs sm:text-sm font-black text-cyan-700 uppercase">📋 Sipariş Detayları</p>
                        </div>

                        {/* Sipariş Listesi */}
                        <div className="bg-white p-2 sm:p-3 rounded-lg sm:rounded-xl border border-slate-200 max-h-[180px] sm:max-h-[220px] overflow-y-auto">
                          {recentOrders.filter(order => order.table_id === selectedTable?.id || order.table_name === selectedTable?.name).length === 0 ? (
                            <p className="text-center text-xs text-slate-400 py-3">Sipariş yok</p>
                          ) : (
                            <div className="space-y-1.5">
                              {recentOrders.filter(order => order.table_id === selectedTable?.id || order.table_name === selectedTable?.name).map((order, idx) => (
                                <div key={idx} className="flex items-center justify-between p-1.5 sm:p-2 bg-slate-50 hover:bg-emerald-50 rounded-lg border border-slate-100 transition-colors">
                                  <div className="flex-1 min-w-0 pr-2">
                                    <p className="text-xs font-bold text-slate-900 truncate">{order.item_name}</p>
                                    <p className="text-[9px] sm:text-[10px] text-slate-500 leading-tight">
                                      {order.quantity}x {Number(order.unit_price).toFixed(2)}₺
                                    </p>
                                  </div>
                                  <p className="text-xs sm:text-sm font-black text-emerald-600 whitespace-nowrap">
                                    {(Number(order.quantity) * Number(order.unit_price)).toFixed(1)}₺
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Toplam Satır */}
                        <div className="border-t border-slate-200 pt-1 sm:pt-2">
                          <div className="flex items-center justify-between px-2 py-1 sm:py-1.5">
                            <span className="text-xs font-bold text-slate-600">Toplam:</span>
                            <span className="text-sm sm:text-base font-black text-cyan-600">
                              {recentOrders.filter(order => order.table_id === selectedTable?.id).reduce((sum, order) => sum + (Number(order.quantity) * Number(order.unit_price)), 0).toFixed(1)}₺
                            </span>
                          </div>
                        </div>

                        {/* Ödeme Tutarı */}
                        <div className="bg-emerald-50 p-2 sm:p-3 rounded-lg sm:rounded-xl border border-emerald-200">
                          <p className="text-center text-xs text-emerald-600 font-bold uppercase mb-1">💰 Ödenecek Tutar</p>
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              value={paymentAmount}
                              onChange={(e) => setPaymentAmount(Math.max(0, Number(e.target.value)))}
                              disabled={isLoading}
                              className="w-16 sm:w-20 text-center text-xl sm:text-2xl font-black text-emerald-600 bg-transparent outline-none border-b-2 border-emerald-300 focus:border-emerald-600 disabled:opacity-50"
                            />
                            <span className="text-xl sm:text-2xl font-black text-emerald-600">₺</span>
                          </div>
                        </div>

                        {/* Ödeme Butonları */}
                        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                          <button
                            onClick={() => handlePayment('Nakit')}
                            disabled={isLoading}
                            className="flex flex-col items-center justify-center gap-0.5 bg-emerald-500 hover:bg-emerald-600 text-white p-1.5 sm:p-2.5 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] sm:min-h-[56px]">
                            <Banknote size={16} />
                            <span className="text-[7px] sm:text-[8px] font-black uppercase">Nakit</span>
                          </button>
                          <button
                            onClick={() => handlePayment('Kredi Kartı')}
                            disabled={isLoading}
                            className="flex flex-col items-center justify-center gap-0.5 bg-blue-500 hover:bg-blue-600 text-white p-1.5 sm:p-2.5 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] sm:min-h-[56px]">
                            <CreditCard size={16} />
                            <span className="text-[7px] sm:text-[8px] font-black uppercase">Kart</span>
                          </button>
                          <button
                            onClick={() => window.print()}
                            disabled={isLoading}
                            className="flex flex-col items-center justify-center gap-0.5 bg-slate-500 hover:bg-slate-600 text-white p-1.5 sm:p-2.5 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px] sm:min-h-[56px]">
                            <Printer size={16} />
                            <span className="text-[7px] sm:text-[8px] font-black uppercase">Yazdır</span>
                          </button>
                        </div>
                        
                        {/* Admin - Force Close */}
                        {isAdmin && (
                          <button
                            onClick={() => forceCloseTable(selectedTable.id)}
                            disabled={isLoading}
                            className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-1.5 sm:py-2 rounded-lg font-black uppercase text-xs flex items-center justify-center gap-2 transition-all">
                            <AlertTriangle size={14} />
                            Hesabı Zorla Kapat
                          </button>
                        )}
                      </div>
                    ) : null}
                  />
                ))}
              </div>


            </div>
          )}

          {(activePage === 'bar' || activePage === 'cafe') && (
            <div>
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                    {activePage === 'bar' ? '🍹 Bar Menüsü' : '🍽️ Mutfak Menüsü'}
                  </h2>
                  {selectedTable ? (
                    <p className="text-slate-400 text-xs sm:text-sm mt-2 flex items-center gap-2">
                      <span className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse"></span>
                      Aktif masa: <strong className="text-cyan-600">{selectedTable.name}</strong>
                    </p>
                  ) : (
                    <p className="text-slate-400 text-sm mt-2 flex items-center gap-2">
                      <span className="w-2 h-2 bg-slate-300 rounded-full"></span>
                      Masa seçili değil (Menü Görüntüleme)
                    </p>
                  )}
                </div>
                {!selectedTable && (
                  <button
                    onClick={() => {
                      setActivePage('tables');
                      showNotification("Sipariş için lütfen masa seçin", "warning");
                    }}
                    className="bg-slate-100 text-slate-600 px-4 sm:px-6 py-2 sm:py-3 rounded-lg sm:rounded-xl font-black uppercase text-[10px] sm:text-xs hover:bg-slate-200 transition-colors">
                    Masa Seç
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
                {inventory
                  .filter(item => item.category === activePage)
                  .map(item => (
                    <LongPressMenuItem
                      key={item.id}
                      item={item}
                      onSelect={(item) => {
                        if (!selectedTable) {
                          showNotification("Sipariş vermek için önce masa seçmelisiniz!", "warning");
                          // Optional: vibrate or play sound
                          vibrate(50);
                          return;
                        }
                        setSelectedItem(item);
                        setQty(1);
                        setIsOrderModalOpen(true);
                        playSound('click');
                        vibrate(30);
                      }}
                      onQuickAdd={(item) => {
                        if (!selectedTable) {
                          showNotification("Sipariş vermek için önce masa seçmelisiniz!", "warning");
                          vibrate(50);
                          return;
                        }
                        handleQuickAdd(item);
                      }}
                    />
                  ))}
              </div>
            </div>
          )
          }

          {
            activePage === 'users' && isAdmin && (
              <div>
                <div className="flex justify-between items-center mb-10">
                  <div>
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                      👥 Personel Yönetimi
                    </h2>
                    <p className="text-slate-400 text-xs sm:text-sm mt-2">{users.length} kayıtlı kullanıcı</p>
                  </div>
                  <button
                    onClick={() => {
                      setIsStaffModalOpen(true);
                      playSound('click');
                    }}
                    className="bg-gradient-to-r from-cyan-600 to-cyan-500 text-white px-4 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-4 rounded-lg sm:rounded-2xl font-black uppercase text-[10px] sm:text-xs flex items-center gap-2 shadow-xl hover:scale-105 hover:shadow-2xl transition-all duration-300 active:scale-95">
                    <UserPlus size={16} /> Yeni Personel Ekle
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                  {users.map(user => (
                    <StaffCard
                      key={user.id}
                      user={user}
                      onEdit={handleEditStaff}
                      onDelete={handleDeleteStaff}
                    />
                  ))}
                </div>
              </div>
            )
          }

          {
            activePage === 'inventory' && isAdmin && (
              <div>
                <div className="flex justify-between items-center mb-10">
                  <div>
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                      📦 Stok & Fiyat Yönetimi
                    </h2>
                    <p className="text-slate-400 text-xs sm:text-sm mt-2">{inventory.length} ürün</p>
                  </div>
                  <button
                    onClick={() => {
                      setIsInventoryModalOpen(true);
                      playSound('click');
                    }}
                    className="bg-gradient-to-r from-cyan-600 to-cyan-500 text-white px-4 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-4 rounded-lg sm:rounded-2xl font-black uppercase text-[10px] sm:text-xs flex items-center gap-2 shadow-xl hover:scale-105 hover:shadow-2xl transition-all duration-300 active:scale-95">
                    <PlusCircle size={16} /> Yeni Ürün Ekle
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                  {inventory.map(item => (
                    <InventoryCard
                      key={item.id}
                      item={item}
                      onEdit={handleEditInventory}
                      onDelete={handleDeleteInventory}
                    />
                  ))}
                </div>
              </div>
            )
          }

          {
            activePage === 'reports' && isAdmin && (
              <div className="space-y-12">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-4xl font-black italic uppercase tracking-tighter bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                    📊 Vardiya Raporları
                  </h2>
                  {activeShift && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-600 rounded-full text-xs font-black animate-pulse">
                      <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
                      AKTİF VARDİYA AÇIK
                    </div>
                  )}
                </div>

                {/* RAPOR SEKMELERİ */}
                <div className="flex gap-4 mb-8 flex-wrap">
                  <button
                    onClick={() => {
                      setReportTab('z-report');
                      setShiftReport(null);
                      setSelectedAnalysisShift(null);
                      playSound('click');
                    }}
                    className={`px-8 py-3 rounded-2xl font-black uppercase text-sm transition-all ${
                      reportTab === 'z-report'
                        ? 'bg-gradient-to-r from-cyan-600 to-cyan-500 text-white shadow-lg'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}>
                    💰 Z-Rapor
                  </button>
                  <button
                    onClick={() => {
                      setReportTab('stock-analysis');
                      setShiftReport(null);
                      playSound('click');
                    }}
                    className={`px-8 py-3 rounded-2xl font-black uppercase text-sm transition-all ${
                      reportTab === 'stock-analysis'
                        ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-lg'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}>
                    📦 Stok Mutabakat Analizi
                  </button>
                  <button
                    onClick={() => {
                      setReportTab('detailed-inventory');
                      setShiftReport(null);
                      playSound('click');
                    }}
                    className={`px-8 py-3 rounded-2xl font-black uppercase text-sm transition-all ${
                      reportTab === 'detailed-inventory'
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}>
                    📊 Stok ve Mutabakat Analizi
                  </button>
                </div>

                {/* Z-RAPOR SEKMESI */}
                {reportTab === 'z-report' && shiftReport ? (
                  <div className="space-y-6 animate-fadeIn">
                    <button
                      onClick={() => setShiftReport(null)}
                      className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors uppercase text-xs font-black mb-4">
                      ← Rapor Listesine Dön
                    </button>
                    <div className="bg-white p-12 rounded-[3rem] shadow-2xl border-4 border-purple-100">
                      <div className="grid grid-cols-2 gap-8 mb-12">
                        <div className="p-8 bg-gradient-to-br from-cyan-50 to-blue-50 rounded-[2rem]">
                          <p className="text-xs uppercase text-slate-500 font-bold mb-2">Başlangıç</p>
                          <p className="text-2xl font-black text-cyan-600">{shiftReport.startTime}</p>
                        </div>
                        <div className="p-8 bg-gradient-to-br from-rose-50 to-orange-50 rounded-[2rem]">
                          <p className="text-xs uppercase text-slate-500 font-bold mb-2">Bitiş</p>
                          <p className="text-2xl font-black text-rose-600">{shiftReport.endTime}</p>
                        </div>
                      </div>

                      <div className="p-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-[2rem] text-white text-center mb-12 relative overflow-hidden">
                        <div className="relative z-10">
                          <p className="text-sm uppercase tracking-wider opacity-75 mb-4 font-bold border-b border-emerald-400/50 pb-4 mx-auto w-1/3">Vardiya Z-Raporu</p>
                          <p className="text-7xl font-black italic mb-6">{shiftReport.totalRev.toFixed(2)} ₺</p>

                          {(shiftReport.cashTotal !== undefined) && (
                            <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto mt-8 bg-black/10 p-4 rounded-xl backdrop-blur-sm">
                              <div className="text-right border-r border-white/20 pr-4">
                                <p className="text-[10px] uppercase opacity-70 mb-1">Nakit</p>
                                <p className="text-2xl font-black">{shiftReport.cashTotal.toFixed(2)} ₺</p>
                              </div>
                              <div className="text-left pl-4">
                                <p className="text-[10px] uppercase opacity-70 mb-1">Kredi Kartı</p>
                                <p className="text-2xl font-black">{shiftReport.cardTotal.toFixed(2)} ₺</p>
                              </div>
                            </div>
                          )}
                          {shiftReport.paymentCount !== undefined && (
                            <p className="text-[10px] mt-4 opacity-50">Toplam {shiftReport.paymentCount} işlem</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        {(shiftReport.items || []).map((item, idx) => (
                          <div key={idx} className={`flex items-center justify-between p-6 rounded-[1.5rem] transition-colors ${item.sold > 0 ? 'bg-emerald-50' : 'bg-slate-50'}`}>
                            <div className="flex-1">
                              <h4 className="font-black text-lg text-slate-900">{item.name}</h4>
                              <div className="flex gap-4 mt-1">
                                <span className="text-[10px] text-slate-500 uppercase">GİRİŞ: <strong className="text-blue-600">{item.start}</strong></span>
                                <span className="text-[10px] text-slate-500 uppercase">ÇIKIŞ: <strong className="text-orange-600">{item.current}</strong></span>
                                {item.sold > 0 && <span className="text-[10px] text-emerald-600 font-black uppercase">SATIŞ: {item.sold}</span>}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={`font-black text-2xl ${item.sold > 0 ? 'text-emerald-600' : 'text-slate-300'}`}>{item.sold} adet</p>
                              <p className="text-sm text-slate-500">+{item.revenue.toFixed(2)} ₺</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : reportTab === 'z-report' ? (
                  // Z-RAPOR LİSTESİ
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white rounded-[3rem] shadow-xl overflow-hidden border-4 border-slate-100">
                      <div className="p-8 bg-slate-900 text-white font-black uppercase italic tracking-widest text-sm">
                        Son Vardiyalar
                      </div>
                      <div className="divide-y divide-slate-100">
                        {shifts.length === 0 ? (
                          <div className="p-20 text-center text-slate-300 font-black uppercase tracking-widest">
                            Henüz kayıt yok
                          </div>
                        ) : (
                          shifts.map(shift => (
                            <div
                              key={shift.id}
                              onClick={async () => {
                                if (!shift.end_time) {
                                  showNotification("Bu vardiya henüz kapanmamış!", "error");
                                  return;
                                }
                                setIsLoading(true);
                                try {
                                  // FETCH ORDERS FOR REVENUE RE-CALCULATION (If needed) OR JUST USE TOTAL
                                  // FETCH PAYMENTS FOR Z-REPORT
                                  const { data: payments, error } = await supabase
                                    .from('payments')
                                    .select('*')
                                    .gte('created_at', shift.start_time)
                                    .lte('created_at', shift.end_time);

                                  if (error) throw error;

                                  const cashTotal = payments.filter(p => p.payment_type === 'Nakit').reduce((sum, p) => sum + p.amount, 0);
                                  const cardTotal = payments.filter(p => p.payment_type === 'Kredi Kartı').reduce((sum, p) => sum + p.amount, 0);

                                  const reportItems = (shift.start_inventory || []).map(si => {
                                    const ei = shift.end_inventory?.find(e => e.id === si.id);
                                    const sold = si.stock - (ei?.stock || 0); // This is fallback, technically we should use order aggregation if we stored it
                                    // For now relying on what we stored or recalculating from orders would be better but expensive here.
                                    // Let's use the stored inventory snapshot for item details, 
                                    // BUT ideally we should have stored the 'sold' counts in shift metadata.
                                    // Current logic is fine for basic display.
                                    return {
                                      name: si.name,
                                      start: si.stock,
                                      current: ei?.stock || 0,
                                      sold: sold,
                                      revenue: sold * si.price
                                    };
                                  });

                                  setShiftReport({
                                    items: reportItems,
                                    startTime: new Date(shift.start_time).toLocaleString('tr-TR'),
                                    endTime: new Date(shift.end_time).toLocaleString('tr-TR'),
                                    totalRev: Number(shift.total_revenue),
                                    cashTotal,
                                    cardTotal,
                                    paymentCount: payments.length
                                  });
                                  playSound('click');
                                } catch (err) {
                                  console.error("Error fetching z-report details:", err);
                                  showNotification("Rapor detayları alınamadı", "error");
                                } finally {
                                  setIsLoading(false);
                                }
                              }}
                              className="p-6 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-all group">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-sm font-black text-slate-900">{shift.staff_name}</span>
                                  {!shift.end_time && <span className="bg-emerald-500 w-2 h-2 rounded-full animate-pulse"></span>}
                                </div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">
                                  {new Date(shift.start_time).toLocaleDateString()} | {new Date(shift.start_time).toLocaleTimeString()}
                                  {shift.end_time ? ` - ${new Date(shift.end_time).toLocaleTimeString()}` : ' (Devam ediyor)'}
                                </p>
                              </div>
                              <div className="text-right flex items-center gap-4">
                                <div>
                                  <p className="text-xl font-black italic text-cyan-600">{Number(shift.total_revenue).toFixed(0)} ₺</p>
                                  <p className="text-[10px] text-slate-400 font-bold uppercase">Toplam Ciro</p>
                                </div>
                                <div className="p-2 bg-slate-100 rounded-xl group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                                  <Eye size={18} />
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="bg-white rounded-[3rem] p-8 lg:p-12 shadow-2xl overflow-hidden relative">
                      <div className="flex items-center gap-4 mb-8">
                        <div className="p-3 bg-cyan-100 text-cyan-600 rounded-2xl">
                          <TrendingUp size={32} />
                        </div>
                        <div>
                          <h3 className="text-3xl font-black italic uppercase">Ciro Grafiği</h3>
                          <p className="text-slate-400 text-sm">Son 20 Vardiya</p>
                        </div>
                      </div>

                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={shifts.slice().reverse().map(s => ({
                              name: new Date(s.start_time).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }),
                              ciro: Number(s.total_revenue)
                            }))}
                            margin={{ top: 10, right: 0, left: -20, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="colorCiro" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis
                              dataKey="name"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 10, fill: '#94a3b8' }}
                              dy={10}
                            />
                            <YAxis
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 10, fill: '#94a3b8' }}
                            />
                            <Tooltip
                              contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            />
                            <Area
                              type="monotone"
                              dataKey="ciro"
                              stroke="#06b6d4"
                              strokeWidth={3}
                              fillOpacity={1}
                              fill="url(#colorCiro)"
                              animationDuration={1500}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="grid grid-cols-2 gap-8 mt-8 pt-8 border-t border-slate-100">
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Toplam Hasılat</p>
                          <p className="text-4xl font-black italic text-slate-900">{shifts.reduce((s, sh) => s + Number(sh.total_revenue), 0).toFixed(0)} ₺</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">En Yüksek</p>
                          <p className="text-4xl font-black italic text-cyan-600">{Math.max(...shifts.map(s => Number(s.total_revenue)), 0).toFixed(0)} ₺</p>
                        </div>
                      </div>
                    </div>

                  </div>
                ) : reportTab === 'stock-analysis' ? (
                  // STOK MUTABAKAT ANALİZİ SEKMESI
                  <div className="space-y-8 animate-fadeIn">
                    {/* VARDIYA SEÇİMİ */}
                    <div className="flex gap-4 items-center">
                      <label className="text-sm font-black uppercase text-slate-600">Vardiya Seç:</label>
                      <select
                        value={selectedAnalysisShift?.id || ''}
                        onChange={(e) => {
                          const shift = shifts.find(s => s.id === e.target.value);
                          setSelectedAnalysisShift(shift || null);
                          playSound('click');
                        }}
                        className="px-6 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-900 focus:outline-none focus:border-purple-600 flex-1 max-w-md"
                      >
                        <option value="">-- Vardiya Seçiniz --</option>
                        {shifts.filter(s => s.end_time).map(shift => (
                          <option key={shift.id} value={shift.id}>
                            {shift.staff_name} | {new Date(shift.start_time).toLocaleDateString('tr-TR')} {new Date(shift.start_time).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedAnalysisShift && selectedAnalysisShift.start_inventory ? (
                      <div className="space-y-8">
                        {/* BAŞLIK VE BİLGİLER */}
                        <div className="bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-[2rem] p-8">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                            <div>
                              <p className="text-xs uppercase opacity-75 font-bold mb-1">Personel</p>
                              <p className="text-2xl font-black">{selectedAnalysisShift.staff_name}</p>
                            </div>
                            <div>
                              <p className="text-xs uppercase opacity-75 font-bold mb-1">Vardiya Saati</p>
                              <p className="text-sm font-bold">
                                {new Date(selectedAnalysisShift.start_time).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})} -
                                {selectedAnalysisShift.end_time ? ` ${new Date(selectedAnalysisShift.end_time).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}` : ' (Devam Ediyor)'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs uppercase opacity-75 font-bold mb-1">Vardiya Durumu</p>
                              <p className="text-2xl font-black">
                                {selectedAnalysisShift.end_time ? '✅ Kapanmış' : '📊 Canlı'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* BAR CHART */}
                        <div className="bg-white rounded-[2rem] p-8 shadow-xl border-4 border-slate-100">
                          <h3 className="text-2xl font-black mb-6 text-slate-900">📊 Stok Karşılaştırması</h3>
                          <div className="h-[400px] w-full overflow-x-auto">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={(selectedAnalysisShift.start_inventory || []).map(si => {
                                  const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                  const startStock = si.stock || 0;
                                  const endStock = ei?.stock !== undefined ? ei.stock : startStock;
                                  const sold = startStock - endStock;
                                  return {
                                    name: si.name,
                                    başlangıç: startStock,
                                    bitiş: Math.max(0, endStock),
                                    satış: sold > 0 ? sold : 0,
                                    eksiklik: endStock < 0 ? Math.abs(endStock) : 0,
                                    price: si.price || 0,
                                    kategori: si.category || 'bar',
                                    gerçekBitiş: endStock
                                  };
                                })}
                                margin={{ top: 20, right: 30, left: 0, bottom: 60 }}
                              >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis
                                  dataKey="name"
                                  angle={-45}
                                  textAnchor="end"
                                  height={100}
                                  tick={{ fontSize: 11, fill: '#475569' }}
                                />
                                <YAxis
                                  tick={{ fontSize: 10, fill: '#475569' }}
                                />
                                <Tooltip
                                  contentStyle={{
                                    borderRadius: '1rem',
                                    border: 'none',
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                    backgroundColor: '#f8fafc'
                                  }}
                                  formatter={(value, name) => {
                                    const nameMap = {
                                      başlangıç: 'Başlangıç',
                                      bitiş: 'Bitiş',
                                      satış: 'Satış',
                                      eksiklik: 'Eksiklik'
                                    };
                                    return [value, nameMap[name] || name];
                                  }}
                                />
                                <Legend />
                                <Bar dataKey="başlangıç" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                                <Bar dataKey="bitiş" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        {/* VARIANCE TABLOSU */}
                        <div className="bg-white rounded-[2rem] p-8 shadow-xl border-4 border-slate-100 overflow-x-auto">
                          <h3 className="text-2xl font-black mb-6 text-slate-900">📋 Fark Analizi</h3>
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b-2 border-slate-200">
                                <th className="text-left py-4 px-4 font-black text-slate-900">Ürün</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600">Başlangıç</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600">Satılan</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600">Beklenen Bitiş</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600">Gerçek Bitiş</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600">Fark</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600">Durum</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(selectedAnalysisShift.start_inventory || []).map((si, idx) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const startStock = si.stock || 0;
                                const endStock = ei?.stock !== undefined ? ei.stock : startStock;
                                const sold = startStock - endStock;
                                const expectedEnd = startStock - sold;
                                const actualEnd = endStock;
                                const variance = expectedEnd - actualEnd;
                                const hasShortage = actualEnd < 0;

                                return (
                                  <tr
                                    key={idx}
                                    className={`border-b border-slate-100 transition-colors ${
                                      hasShortage
                                        ? 'bg-red-50 hover:bg-red-100'
                                        : variance !== 0
                                        ? 'bg-yellow-50 hover:bg-yellow-100'
                                        : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="py-4 px-4 font-bold text-slate-900">{si.name}</td>
                                    <td className="text-center py-4 px-4 font-bold text-blue-600">{startStock}</td>
                                    <td className="text-center py-4 px-4 font-bold text-emerald-600">{sold}</td>
                                    <td className="text-center py-4 px-4 font-bold text-slate-600">{expectedEnd}</td>
                                    <td className={`text-center py-4 px-4 font-black ${hasShortage ? 'text-red-600' : 'text-orange-600'}`}>
                                      {actualEnd}
                                    </td>
                                    <td className="text-center py-4 px-4 font-bold text-slate-600">{variance}</td>
                                    <td className="text-center py-4 px-4">
                                      {hasShortage ? (
                                        <span className="inline-block bg-red-500 text-white px-3 py-1 rounded-full text-[10px] font-black">
                                          🔴 EKSİK STOK
                                        </span>
                                      ) : variance !== 0 ? (
                                        <span className="inline-block bg-yellow-500 text-white px-3 py-1 rounded-full text-[10px] font-black">
                                          🟡 UYUMSUZLUK
                                        </span>
                                      ) : (
                                        <span className="inline-block bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-black">
                                          ✅ UYUMLU
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* EKSIK ÜRÜN UYARISI */}
                        {(selectedAnalysisShift.start_inventory || []).some(si => {
                          const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                          const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                          return endStock < 0;
                        }) && (
                          <div className="bg-red-50 border-4 border-red-300 rounded-[2rem] p-8">
                            <h3 className="text-xl font-black text-red-700 mb-4 flex items-center gap-2">
                              <AlertTriangle size={28} className="text-red-600" />
                              EKSİK ÜRÜN UYARISI
                            </h3>
                            <div className="space-y-3">
                              {(selectedAnalysisShift.start_inventory || [])
                                .map(si => {
                                  const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                  const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                  return endStock < 0
                                    ? {
                                        name: si.name,
                                        shortage: Math.abs(endStock),
                                        value: Math.abs(endStock) * si.price
                                      }
                                    : null;
                                })
                                .filter(Boolean)
                                .map((item, idx) => (
                                  <div key={idx} className="flex items-center justify-between bg-white p-4 rounded-xl">
                                    <span className="font-bold text-red-700">{item.name}: {item.shortage} adet eksik</span>
                                    <span className="text-red-600 font-black">{item.value.toFixed(2)} ₺</span>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}

                        {/* İSTATİSTİK KARTLARI */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                          {/* Başlangıç Toplam */}
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-[1.5rem] p-6 border-2 border-blue-200">
                            <p className="text-xs uppercase text-blue-600 font-black mb-2">BAŞLANGIÇ TOPLAM</p>
                            <p className="text-3xl font-black text-blue-700">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, item) => sum + (item.stock || 0), 0)} adet
                            </p>
                          </div>

                          {/* Bitiş Toplam */}
                          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-[1.5rem] p-6 border-2 border-orange-200">
                            <p className="text-xs uppercase text-orange-600 font-black mb-2">BİTİŞ TOPLAM</p>
                            <p className="text-3xl font-black text-orange-700">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, si) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                return sum + Math.max(0, endStock);
                              }, 0)} adet
                            </p>
                          </div>

                          {/* Satılan */}
                          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-[1.5rem] p-6 border-2 border-emerald-200">
                            <p className="text-xs uppercase text-emerald-600 font-black mb-2">SATILAN</p>
                            <p className="text-3xl font-black text-emerald-700">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, si) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                const sold = si.stock - endStock;
                                return sum + (sold > 0 ? sold : 0);
                              }, 0)} adet
                            </p>
                          </div>

                          {/* Eksik Değer */}
                          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-[1.5rem] p-6 border-2 border-red-200">
                            <p className="text-xs uppercase text-red-600 font-black mb-2">EKSİK DEĞER</p>
                            <p className="text-3xl font-black text-red-700">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, si) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                return sum + (endStock < 0 ? Math.abs(endStock) * si.price : 0);
                              }, 0).toFixed(2)} ₺
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-100 rounded-[2rem] p-20 text-center">
                        <p className="text-slate-500 font-black uppercase text-lg">📦 Vardiya Seçiniz</p>
                        <p className="text-slate-400 text-sm mt-2">Stok mutabakat analizi görmek için kapalı bir vardiya seçiniz</p>
                      </div>
                    )}
                  </div>
                ) : reportTab === 'detailed-inventory' ? (
                  // DETAYLI STOK VE MUTABAKAT ANALİZİ SEKMESI
                  <div className="space-y-8 animate-fadeIn">
                    {/* VARDIYA SEÇİMİ */}
                    <div className="flex gap-4 items-center flex-wrap">
                      <label className="text-sm font-black uppercase text-slate-600">Vardiya Seç:</label>
                      <select
                        value={selectedAnalysisShift?.id || ''}
                        onChange={(e) => {
                          const shift = shifts.find(s => s.id === e.target.value);
                          setSelectedAnalysisShift(shift || null);
                          playSound('click');
                        }}
                        className="px-6 py-3 rounded-2xl border-2 border-slate-200 font-bold text-slate-900 focus:outline-none focus:border-indigo-600 flex-1 max-w-md"
                      >
                        <option value="">-- Vardiya Seçiniz --</option>
                        {shifts.filter(s => s.end_time).map(shift => (
                          <option key={shift.id} value={shift.id}>
                            {shift.staff_name} | {new Date(shift.start_time).toLocaleDateString('tr-TR')} {new Date(shift.start_time).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}
                          </option>
                        ))}
                      </select>
                      {selectedAnalysisShift && (
                        <button
                          onClick={() => window.print()}
                          className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold uppercase text-sm hover:bg-indigo-700 transition-all flex items-center gap-2">
                          🖨️ Yazdır
                        </button>
                      )}
                    </div>

                    {isLoading && (
                      <div className="flex items-center justify-center py-20">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-200 border-t-indigo-600"></div>
                      </div>
                    )}

                    {selectedAnalysisShift && selectedAnalysisShift.start_inventory && !isLoading ? (
                      <div className="space-y-8 print:space-y-4">
                        {/* BAŞLIK VE BİLGİLER */}
                        <div className="bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-[2rem] p-8 print:p-4 print:rounded-lg">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 print:gap-3 print:mb-3">
                            <div>
                              <p className="text-xs uppercase opacity-75 font-bold mb-1 print:mb-0.5">Personel</p>
                              <p className="text-2xl font-black print:text-lg">{selectedAnalysisShift.staff_name}</p>
                            </div>
                            <div>
                              <p className="text-xs uppercase opacity-75 font-bold mb-1 print:mb-0.5">Vardiya Saati</p>
                              <p className="text-sm font-bold print:text-xs">
                                {new Date(selectedAnalysisShift.start_time).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})} -
                                {selectedAnalysisShift.end_time ? ` ${new Date(selectedAnalysisShift.end_time).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})}` : ' (Devam Ediyor)'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs uppercase opacity-75 font-bold mb-1 print:mb-0.5">Tarih</p>
                              <p className="text-sm font-bold print:text-xs">
                                {new Date(selectedAnalysisShift.start_time).toLocaleDateString('tr-TR')}
                              </p>
                            </div>
                          </div>
                          <p className="text-xs opacity-50 print:text-[10px]">Stok ve Mutabakat Analizi Raporu</p>
                        </div>

                        {/* DETAYLI TABLO */}
                        <div className="bg-white rounded-[2rem] p-8 shadow-xl border-4 border-slate-100 overflow-x-auto print:shadow-none print:border-0 print:p-4">
                          <h3 className="text-2xl font-black mb-6 text-slate-900 print:text-lg print:mb-3">📋 Detaylı Stok ve Mutabakat Tablosu</h3>
                          <table className="w-full text-sm print:text-xs">
                            <thead>
                              <tr className="border-b-2 border-slate-200 bg-slate-50 print:bg-white">
                                <th className="text-left py-4 px-4 font-black text-slate-900 print:py-2 print:px-2">Ürün Adı</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">Açılış Stoğu</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">Vardiyadaki Satış</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">Beklenen Bitiş</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">Gerçek Bitiş</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">Fark</th>
                                <th className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">Durum</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(selectedAnalysisShift.start_inventory || []).map((si, idx) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const startStock = si.stock || 0;
                                const endStock = ei?.stock !== undefined ? ei.stock : startStock;
                                const variance = startStock - endStock;
                                const expectedEnd = startStock - variance;
                                const actualEnd = endStock;
                                const difference = expectedEnd - actualEnd;
                                const hasShortage = actualEnd < 0;

                                return (
                                  <tr
                                    key={idx}
                                    className={`border-b border-slate-100 transition-colors print:border-slate-200 ${
                                      difference < 0
                                        ? 'bg-red-50 print:bg-red-50 hover:bg-red-100'
                                        : difference > 0
                                        ? 'bg-yellow-50 print:bg-yellow-50 hover:bg-yellow-100'
                                        : 'hover:bg-slate-50 print:bg-white'
                                    }`}
                                  >
                                    <td className="py-4 px-4 font-bold text-slate-900 print:py-2 print:px-2">{si.name}</td>
                                    <td className="text-center py-4 px-4 font-bold text-blue-600 print:py-2 print:px-2">{startStock}</td>
                                    <td className="text-center py-4 px-4 font-bold text-emerald-600 print:py-2 print:px-2">{variance}</td>
                                    <td className="text-center py-4 px-4 font-bold text-slate-600 print:py-2 print:px-2">{expectedEnd}</td>
                                    <td className={`text-center py-4 px-4 font-black print:py-2 print:px-2 ${hasShortage ? 'text-red-600' : 'text-orange-600'}`}>
                                      {actualEnd}
                                    </td>
                                    <td className="text-center py-4 px-4 font-bold print:py-2 print:px-2">
                                      {difference < 0 ? (
                                        <span className="text-red-600 font-black">🔴 {Math.abs(difference)}</span>
                                      ) : difference > 0 ? (
                                        <span className="text-yellow-600 font-black">⚠️ {difference}</span>
                                      ) : (
                                        <span className="text-emerald-600 font-black">✅ 0</span>
                                      )}
                                    </td>
                                    <td className="text-center py-4 px-4 print:py-2 print:px-2">
                                      {difference < 0 ? (
                                        <span className="inline-block bg-red-500 text-white px-3 py-1 rounded-full text-[10px] font-black print:px-1 print:py-0.5 print:text-[8px]">
                                          🔴 EKSİK
                                        </span>
                                      ) : difference > 0 ? (
                                        <span className="inline-block bg-yellow-500 text-white px-3 py-1 rounded-full text-[10px] font-black print:px-1 print:py-0.5 print:text-[8px]">
                                          ⚠️ FARK
                                        </span>
                                      ) : (
                                        <span className="inline-block bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] font-black print:px-1 print:py-0.5 print:text-[8px]">
                                          ✅ OK
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* ÖZETİ */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 print:gap-3">
                          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-[1.5rem] p-6 border-2 border-blue-200 print:rounded print:p-3 print:border print:border-blue-300">
                            <p className="text-xs uppercase text-blue-600 font-black mb-2 print:mb-1 print:text-[10px]">AÇILIŞ TOPLAM</p>
                            <p className="text-3xl font-black text-blue-700 print:text-lg">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, item) => sum + (item.stock || 0), 0)} adet
                            </p>
                          </div>

                          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-[1.5rem] p-6 border-2 border-red-200 print:rounded print:p-3 print:border print:border-red-300">
                            <p className="text-xs uppercase text-red-600 font-black mb-2 print:mb-1 print:text-[10px]">EKSIK STOK</p>
                            <p className="text-3xl font-black text-red-700 print:text-lg">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, si) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                return sum + (endStock < 0 ? Math.abs(endStock) : 0);
                              }, 0)} adet
                            </p>
                          </div>

                          <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-[1.5rem] p-6 border-2 border-orange-200 print:rounded print:p-3 print:border print:border-orange-300">
                            <p className="text-xs uppercase text-orange-600 font-black mb-2 print:mb-1 print:text-[10px]">KAPANIŞ TOPLAM</p>
                            <p className="text-3xl font-black text-orange-700 print:text-lg">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, si) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                return sum + Math.max(0, endStock);
                              }, 0)} adet
                            </p>
                          </div>

                          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-[1.5rem] p-6 border-2 border-indigo-200 print:rounded print:p-3 print:border print:border-indigo-300">
                            <p className="text-xs uppercase text-indigo-600 font-black mb-2 print:mb-1 print:text-[10px]">TOPLAM FARK</p>
                            <p className="text-3xl font-black text-indigo-700 print:text-lg">
                              {(selectedAnalysisShift.start_inventory || []).reduce((sum, si) => {
                                const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                const variance = si.stock - endStock;
                                const expectedEnd = si.stock - variance;
                                const actualEnd = endStock;
                                const difference = expectedEnd - actualEnd;
                                return sum + Math.abs(difference);
                              }, 0)} adet
                            </p>
                          </div>
                        </div>

                        {/* UYARI */}
                        {(selectedAnalysisShift.start_inventory || []).some(si => {
                          const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                          const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                          return endStock < 0;
                        }) && (
                          <div className="bg-red-50 border-4 border-red-300 rounded-[2rem] p-8 print:border-2 print:p-4 print:rounded">
                            <h3 className="text-xl font-black text-red-700 mb-4 flex items-center gap-2 print:text-base print:mb-2">
                              <AlertTriangle size={28} className="text-red-600 print:w-5 print:h-5" />
                              EKSIK STOK UYARISI
                            </h3>
                            <div className="space-y-3 print:space-y-1">
                              {(selectedAnalysisShift.start_inventory || [])
                                .filter(si => {
                                  const ei = selectedAnalysisShift.end_inventory?.find(e => e.id === si.id);
                                  const endStock = ei?.stock !== undefined ? ei.stock : si.stock;
                                  return endStock < 0;
                                })
                                .map((item, idx) => (
                                  <div key={idx} className="flex items-center justify-between bg-white p-4 rounded-xl print:p-2 print:rounded print:bg-slate-50 print:text-xs">
                                    <span className="font-bold text-red-700 print:text-red-600">{item.name}: {Math.abs(item.stock - (selectedAnalysisShift.end_inventory?.find(e => e.id === item.id)?.stock || item.stock))} adet</span>
                                    <span className="text-red-600 font-black print:text-red-600">❌</span>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : selectedAnalysisShift && !isLoading ? (
                      <div className="bg-red-50 border-4 border-red-300 rounded-[2rem] p-8">
                        <p className="text-red-700 font-black uppercase text-lg">⚠️ Veri Bulunamadı</p>
                        <p className="text-red-600 text-sm mt-2">Bu vardiyaya ait stok verisi bulunamadı. Lütfen başka bir vardiya seçiniz.</p>
                      </div>
                    ) : (
                      <div className="bg-slate-100 rounded-[2rem] p-20 text-center">
                        <p className="text-slate-500 font-black uppercase text-lg">📊 Vardiya Seçiniz</p>
                        <p className="text-slate-400 text-sm mt-2">Detaylı stok analizi görmek için kapalı bir vardiya seçiniz</p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )
          }
        </PullToRefresh>
      </main>

      <LiveStockMonitor activeShift={activeShift} inventory={inventory} />

      {
        isOrderModalOpen && selectedItem && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-8">
            <div className="bg-white rounded-[3rem] p-12 max-w-2xl w-full shadow-2xl transform animate-scaleIn border-4 border-cyan-100">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-3xl font-black italic uppercase bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                  Sipariş Detayı
                </h3>
                <button
                  onClick={() => {
                    setIsOrderModalOpen(false);
                    setQty(1);
                    setSelectedItem(null);
                    playSound('click');
                  }}
                  className="p-3 bg-rose-100 text-rose-600 rounded-2xl hover:bg-rose-200 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="bg-gradient-to-br from-slate-50 to-cyan-50 p-8 rounded-[2rem] mb-8">
                <h4 className="text-2xl font-black text-slate-900 mb-2">{selectedItem.name}</h4>
                <p className="text-4xl font-black italic text-cyan-600">{selectedItem.price} ₺</p>
                <p className="text-sm text-slate-500 mt-2">Stok: {selectedItem.stock} adet</p>
              </div>

              <DraggableQuantityControl
                value={qty}
                onChange={setQty}
                max={selectedItem.stock}
                min={1}
              />

              <div className="flex items-center justify-between mt-8 p-6 bg-slate-100 rounded-[2rem]">
                <span className="text-xl font-black text-slate-600 uppercase">Toplam:</span>
                <span className="text-4xl font-black italic text-cyan-600">{(selectedItem.price * qty).toFixed(2)} ₺</span>
              </div>

              <button
                onClick={addOrder}
                disabled={isLoading}
                className="w-full mt-8 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white py-8 rounded-2xl font-black uppercase text-xl shadow-xl hover:scale-105 hover:shadow-2xl transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3">
                <CheckCircle2 size={32} /> Siparişi Onayla
              </button>
            </div>
          </div>
        )
      }



      {/* Hidden print receipt - always rendered for printing */}
      {
        selectedTable && (
          <PrintReceipt table={selectedTable} orders={recentOrders} payments={recentPayments} />
        )
      }

      {
        isStaffModalOpen && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-8">
            <div className="bg-white rounded-[3rem] p-12 max-w-2xl w-full shadow-2xl transform animate-scaleIn border-4 border-purple-100">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-3xl font-black italic uppercase bg-gradient-to-r from-slate-900 to-purple-600 bg-clip-text text-transparent">
                  {editingStaff ? 'Personel Düzenle' : 'Yeni Personel'}
                </h3>
                <button
                  onClick={() => {
                    setIsStaffModalOpen(false);
                    setEditingStaff(null);
                    setStaffForm({ name: '', pin: '', role: 'staff' });
                    playSound('click');
                  }}
                  className="p-3 bg-rose-100 text-rose-600 rounded-2xl hover:bg-rose-200 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">İsim</label>
                  <input
                    type="text"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                    className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-purple-500 transition-all"
                    placeholder="Personel adı"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">PIN (4 Hane)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={staffForm.pin}
                    onChange={(e) => setStaffForm({ ...staffForm, pin: e.target.value.replace(/\D/g, '') })}
                    className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-purple-500 transition-all text-center tracking-[0.5em]"
                    placeholder="••••"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">Rol</label>
                  <select
                    value={staffForm.role}
                    onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                    className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-purple-500 transition-all">
                    <option value="staff">👤 Personel</option>
                    <option value="admin">👑 Admin</option>
                  </select>
                </div>

                <button
                  onClick={handleSaveStaff}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-purple-600 to-purple-500 text-white py-6 rounded-2xl font-black uppercase text-lg shadow-xl hover:scale-105 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3">
                  <Save size={24} /> {editingStaff ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </div>
          </div>
        )
      }

      {
        isInventoryModalOpen && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-8">
            <div className="bg-white rounded-[3rem] p-12 max-w-2xl w-full shadow-2xl transform animate-scaleIn border-4 border-cyan-100">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-3xl font-black italic uppercase bg-gradient-to-r from-slate-900 to-cyan-600 bg-clip-text text-transparent">
                  {editingInventory ? 'Ürün Düzenle' : 'Yeni Ürün'}
                </h3>
                <button
                  onClick={() => {
                    setIsInventoryModalOpen(false);
                    setEditingInventory(null);
                    setInventoryForm({ name: '', price: '', stock: '', category: 'bar' });
                    playSound('click');
                  }}
                  className="p-3 bg-rose-100 text-rose-600 rounded-2xl hover:bg-rose-200 transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">Ürün Adı</label>
                  <input
                    type="text"
                    value={inventoryForm.name}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })}
                    className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-cyan-500 transition-all"
                    placeholder="Ürün adı"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">Kategori</label>
                  <select
                    value={inventoryForm.category}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, category: e.target.value })}
                    className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-cyan-500 transition-all">
                    <option value="bar">🍹 Bar</option>
                    <option value="cafe">🍽️ Mutfak</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">Fiyat (₺)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={inventoryForm.price}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, price: e.target.value })}
                      className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-cyan-500 transition-all"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">Stok</label>
                    <input
                      type="number"
                      value={inventoryForm.stock}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, stock: e.target.value })}
                      className="w-full p-5 bg-slate-100 rounded-2xl font-bold text-lg outline-none border-4 border-transparent focus:border-cyan-500 transition-all"
                      placeholder="0"
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveInventory}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-cyan-600 to-cyan-500 text-white py-6 rounded-2xl font-black uppercase text-lg shadow-xl hover:scale-105 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3">
                  <Save size={24} /> {editingInventory ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </div>
          </div>
        )
      }

      <audio ref={audioRef} />
    </div >
  );
}

// Wrap with ErrorBoundary for crash protection
export default function SummaryApp() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

