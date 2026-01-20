/**
 * Skeleton Loader Components
 * Veri yüklenirken placeholder UI gösterir
 */

import React from 'react';

export function SkeletonCard() {
  return (
    <div className="animate-pulse">
      <div className="w-full h-32 sm:h-40 lg:h-48 bg-slate-200 rounded-xl sm:rounded-2xl lg:rounded-[3rem] mb-3 sm:mb-4"></div>
      <div className="space-y-2 sm:space-y-3">
        <div className="h-3 sm:h-4 bg-slate-200 rounded w-3/4"></div>
        <div className="h-3 sm:h-4 bg-slate-200 rounded w-1/2"></div>
      </div>
    </div>
  );
}

export function SkeletonTableRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-4 py-3"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
      <td className="px-4 py-3"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
    </tr>
  );
}

export function SkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonList({ count = 5 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonTableRow key={i} />
      ))}
    </div>
  );
}

/**
 * Optimistic UI Component
 * İşlem tamamlanana kadar kullanıcıya gerçekçi bir görünüm gösterir
 */
export function OptimisticLoader({ isLoading, error, children }) {
  if (error) {
    return (
      <div className="bg-red-50 border-4 border-red-300 rounded-2xl p-6 text-center">
        <p className="text-red-700 font-black">⚠️ Bir hata oluştu</p>
        <p className="text-red-600 text-sm mt-2">{error}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="opacity-60 pointer-events-none">
        {children}
      </div>
    );
  }

  return children;
}

/**
 * Loading Indicator
 * Küçük ve ince bir yükleme göstergesi
 */
export function MiniLoadingIndicator({ show = true }) {
  if (!show) return null;

  return (
    <div className="inline-flex items-center gap-2">
      <div className="flex space-x-1">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce"
            style={{ animationDelay: `${i * 150}ms` }}
          ></div>
        ))}
      </div>
      <span className="text-xs font-bold text-slate-500">İşleniyor...</span>
    </div>
  );
}

/**
 * Toast Notification
 * Küçük bildirim mesajları
 */
export function Toast({ message, type = 'success', onClose }) {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = {
    success: 'bg-emerald-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-blue-500',
  }[type];

  const icon = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ⓘ',
  }[type];

  return (
    <div className={`${bgColor} text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 animate-slideIn`}>
      <span>{icon}</span>
      <span>{message}</span>
    </div>
  );
}
