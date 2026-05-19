// ============================================================
// NotificationCenter.jsx — Pusat notifikasi real-time admin
// Menampilkan ikon lonceng di header Dashboard dengan badge
// jumlah notifikasi yang belum dibaca.
// Klik lonceng → dropdown daftar notifikasi terbaru.
// Data notifikasi berasal dari hook useRealtimeFiles.
// ============================================================

import { useState, useRef, useEffect } from 'react';
import { Bell, FileText, RefreshCw, X, CheckCheck } from 'lucide-react';

// Label dan warna untuk tiap status berkas
const STATUS_STYLE = {
  approved: { label: 'Disetujui', cls: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' },
  pending:  { label: 'Menunggu',  cls: 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' },
  rejected: { label: 'Ditolak',   cls: 'text-red-600 bg-red-50 dark:bg-red-900/20' },
};

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'Baru saja';
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  return `${Math.floor(h / 24)} hari lalu`;
}

export default function NotificationCenter({ notifications, unreadCount, markAllRead, clearAll }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Tutup dropdown saat klik di luar area notifikasi
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Buka dropdown + langsung tandai semua sebagai dibaca
  const handleToggle = () => {
    setOpen(prev => {
      if (!prev && unreadCount > 0) markAllRead();
      return !prev;
    });
  };

  return (
    <div className="relative" ref={ref}>
      {/* Tombol lonceng dengan badge jumlah notifikasi */}
      <button
        onClick={handleToggle}
        className="relative p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors"
        title="Notifikasi"
      >
        <Bell size={20} />
        {/* Badge merah — hanya tampil jika ada notifikasi belum dibaca */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-[#DC0000] text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel notifikasi */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#050E3C] rounded-xl border border-gray-200 dark:border-white/10 shadow-xl z-50 overflow-hidden">

          {/* Header dropdown */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/8">
            <div className="flex items-center gap-2">
              <Bell size={15} className="text-gray-500 dark:text-gray-400" />
              <span className="text-sm font-semibold text-gray-800 dark:text-white">Notifikasi</span>
              {notifications.length > 0 && (
                <span className="text-[10px] text-gray-400">{notifications.length} item</span>
              )}
            </div>
            {/* Tombol hapus semua notifikasi */}
            {notifications.length > 0 && (
              <button
                onClick={clearAll}
                className="text-[10px] text-gray-400 hover:text-[#DC0000] transition-colors flex items-center gap-1"
                title="Hapus semua"
              >
                <X size={12} />
                Hapus semua
              </button>
            )}
          </div>

          {/* Daftar notifikasi */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              // Tampilan kosong
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCheck size={28} className="text-gray-300 dark:text-gray-600 mb-2" />
                <p className="text-sm text-gray-400">Tidak ada notifikasi</p>
                <p className="text-xs text-gray-300 dark:text-gray-600 mt-0.5">
                  Notifikasi muncul saat ada berkas baru masuk
                </p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isInsert = notif.type === 'insert';
                const st = STATUS_STYLE[notif.status] || STATUS_STYLE.pending;

                return (
                  <div
                    key={notif.id}
                    className={`flex items-start gap-3 px-4 py-3 border-b border-gray-50 dark:border-white/5 last:border-0 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors ${
                      !notif.read ? 'bg-blue-50/40 dark:bg-white/5' : ''
                    }`}
                  >
                    {/* Ikon jenis notifikasi */}
                    <div className={`p-2 rounded-lg flex-shrink-0 mt-0.5 ${
                      isInsert ? 'bg-[#DC0000]/10 text-[#DC0000]' : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400'
                    }`}>
                      {isInsert ? <FileText size={14} /> : <RefreshCw size={14} />}
                    </div>

                    {/* Konten notifikasi */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-white leading-snug">
                        {isInsert ? 'Berkas baru masuk' : 'Status berkas diperbarui'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {notif.fileName}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        {/* Badge status */}
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${st.cls}`}>
                          {st.label}
                        </span>
                        {/* Waktu relatif */}
                        <span className="text-[10px] text-gray-400">{timeAgo(notif.createdAt)}</span>
                      </div>
                    </div>

                    {/* Indikator belum dibaca */}
                    {!notif.read && (
                      <div className="w-2 h-2 bg-[#DC0000] rounded-full flex-shrink-0 mt-1.5" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer dropdown — status koneksi realtime */}
          <div className="px-4 py-2 border-t border-gray-100 dark:border-white/8 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] text-gray-400">Terhubung · Realtime aktif</span>
          </div>
        </div>
      )}
    </div>
  );
}
