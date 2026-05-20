// ============================================================
// ActivityLog.jsx — Tabel riwayat aktivitas berkas
// Menampilkan daftar berkas terbaru beserta statusnya sebagai
// catatan aktivitas. Digunakan di Dashboard admin dan Statistik.
// Data diambil dari tabel 'files' diurutkan dari yang terbaru.
// Fitur: timestamp relatif (misal "2 jam lalu"), refresh manual.
// Props:
//   limit — jumlah baris yang ditampilkan (default: 15)
// ============================================================

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, RefreshCw, Search } from 'lucide-react';

const STATUS_MAP = {
  approved: { label: 'Disetujui',    cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400',  dot: 'bg-emerald-500' },
  pending:  { label: 'Menunggu',     cls: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',          dot: 'bg-amber-400'   },
  rejected: { label: 'Dikembalikan', cls: 'bg-red-50 text-[#DC0000] dark:bg-red-900/20 dark:text-red-400',               dot: 'bg-[#DC0000]'   },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'Baru saja';
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 7)  return `${d} hari lalu`;
  return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ActivityLog({ limit = 15 }) {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastFetch, setLastFetch] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('files')
      .select('id, file_name, status, created_at, supervisor_note, mitra(nama_mitra)')
      .order('created_at', { ascending: false })
      .limit(200); // Ambil cukup banyak data agar bisa difilter lokal tanpa query ulang terus

    setLogs(data || []);
    setLastFetch(new Date());
    setLoading(false);
  };

  useEffect(() => { fetchLogs(); }, [limit]);

  // Filter data secara lokal berdasarkan searchQuery, potong sesuai limit jika tidak sedang mencari
  const displayedLogs = logs.filter(log => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      log.file_name?.toLowerCase().includes(q) ||
      log.mitra?.nama_mitra?.toLowerCase().includes(q)
    );
  }).slice(0, searchQuery ? 200 : limit);

  return (
    <div className="bg-white dark:bg-[#0a1a4e] rounded-xl border border-gray-100 dark:border-white/8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/8 gap-4">
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-white">Riwayat Aktivitas</p>
          {lastFetch && (
            <p className="text-[10px] text-gray-400 mt-0.5">
              Diperbarui {timeAgo(lastFetch.toISOString())}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Cari nama file atau mitra..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 dark:border-white/10 rounded-lg bg-gray-50 dark:bg-white/5 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#DC0000] transition-colors"
            />
          </div>
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors shrink-0"
            title="Refresh"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 size={22} className="animate-spin text-[#DC0000]" />
        </div>
      ) : displayedLogs.length === 0 ? (
        <p className="text-center text-sm text-gray-400 py-10">
          {searchQuery ? 'Tidak ada hasil yang ditemukan.' : 'Belum ada aktivitas.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-50 dark:border-white/5">
                <th className="px-5 py-3 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Waktu</th>
                <th className="px-5 py-3 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Berkas</th>
                <th className="px-5 py-3 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Mitra</th>
                <th className="px-5 py-3 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-white/5">
              {displayedLogs.map((log) => {
                const st = STATUS_MAP[log.status] || STATUS_MAP.pending;
                return (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-5 py-3 whitespace-nowrap">
                      <p className="text-xs text-gray-500 dark:text-gray-400">{timeAgo(log.created_at)}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(log.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    </td>
                    <td className="px-5 py-3 max-w-[200px]">
                      <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate" title={log.file_name}>
                        {log.file_name}
                      </p>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <p className="text-xs text-gray-500 dark:text-gray-400">{log.mitra?.nama_mitra || '—'}</p>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold ${st.cls}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </td>
                    <td className="px-5 py-3 max-w-[180px]">
                      {log.supervisor_note ? (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 italic truncate" title={log.supervisor_note}>
                          "{log.supervisor_note}"
                        </p>
                      ) : (
                        <span className="text-[10px] text-gray-300 dark:text-white/20">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
