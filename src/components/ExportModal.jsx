// ============================================================
// ExportModal.jsx — Modal export laporan ke file Excel (.xlsx)
// Digunakan admin di halaman Storage untuk mengunduh data berkas.
// Tiga mode export: Semua Data / Per Mitra / Per Periode (tanggal).
// Pratinjau jumlah data ditampilkan sebelum download dimulai.
// File Excel terdiri dari 3 sheet:
//   1. Ringkasan  — rekap per mitra (total, disetujui, dll.)
//   2. Detail Berkas — semua baris sesuai filter
//   3. Perlu Tindak Lanjut — berkas pending & rejected saja
// Props:
//   isOpen  — boolean tampil/sembunyikan modal
//   onClose — fungsi menutup modal
// ============================================================

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, Download, Loader2, FileSpreadsheet, ChevronDown } from 'lucide-react';
import * as XLSX from 'xlsx';

const STATUS_LABEL = { approved: 'Disetujui', pending: 'Menunggu Review', rejected: 'Dikembalikan' };

export default function ExportModal({ isOpen, onClose }) {
  const [mode, setMode]           = useState('all');      // 'all' | 'mitra' | 'period'
  const [mitraList, setMitraList] = useState([]);
  const [selectedMitra, setSelectedMitra] = useState('');
  const [dateFrom, setDateFrom]   = useState('');
  const [dateTo, setDateTo]       = useState('');
  const [preview, setPreview]     = useState(null);       // { count, approved, pending, rejected }
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Fetch mitra list on open
  useEffect(() => {
    if (!isOpen) return;
    supabase.from('mitra').select('id, nama_mitra').order('nama_mitra').then(({ data }) => {
      setMitraList(data || []);
    });
    // Reset
    setMode('all'); setSelectedMitra(''); setDateFrom(''); setDateTo(''); setPreview(null);
  }, [isOpen]);

  // Build query based on mode
  const buildQuery = () => {
    let q = supabase.from('files').select('*, mitra:mitra_id(nama_mitra)');
    if (mode === 'mitra' && selectedMitra) q = q.eq('mitra_id', selectedMitra);
    if (mode === 'period') {
      if (dateFrom) q = q.gte('created_at', `${dateFrom}T00:00:00`);
      if (dateTo)   q = q.lte('created_at', `${dateTo}T23:59:59`);
    }
    return q.order('created_at', { ascending: false });
  };

  // Preview count
  useEffect(() => {
    const canPreview =
      mode === 'all' ||
      (mode === 'mitra' && selectedMitra) ||
      (mode === 'period' && (dateFrom || dateTo));
    if (!canPreview) { setPreview(null); return; }

    let cancelled = false;
    setLoadingPreview(true);
    buildQuery().then(({ data }) => {
      if (cancelled) return;
      if (data) {
        const approved = data.filter(f => f.status === 'approved').length;
        const pending  = data.filter(f => f.status === 'pending').length;
        const rejected = data.filter(f => f.status === 'rejected').length;
        setPreview({ count: data.length, approved, pending, rejected });
      }
      setLoadingPreview(false);
    });
    return () => { cancelled = true; };
  }, [mode, selectedMitra, dateFrom, dateTo]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data, error } = await buildQuery();
      if (error) throw error;
      if (!data || data.length === 0) {
        const isDark = document.documentElement.classList.contains('dark');
        MySwal.fire({ title: 'Tidak ada data', text: 'Tidak ada data yang cocok untuk diexport.', icon: 'info', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
        setExporting(false); return;
      }

      const wb = XLSX.utils.book_new();

      // ── Sheet 1: Ringkasan per Mitra ──
      const mitraMap = {};
      data.forEach(f => {
        const nm = f.mitra?.nama_mitra || 'Tidak Diketahui';
        if (!mitraMap[nm]) mitraMap[nm] = { total: 0, approved: 0, pending: 0, rejected: 0 };
        mitraMap[nm].total++;
        mitraMap[nm][f.status] = (mitraMap[nm][f.status] || 0) + 1;
      });
      const summaryRows = [
        ['No', 'Nama Mitra', 'Total Berkas', 'Disetujui', 'Menunggu', 'Dikembalikan'],
        ...Object.entries(mitraMap).map(([nm, v], i) => [i + 1, nm, v.total, v.approved, v.pending, v.rejected]),
        [],
        ['', 'TOTAL', data.length,
          data.filter(f => f.status === 'approved').length,
          data.filter(f => f.status === 'pending').length,
          data.filter(f => f.status === 'rejected').length,
        ],
      ];
      const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
      ws1['!cols'] = [{ wch: 5 }, { wch: 30 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(wb, ws1, 'Ringkasan');

      // ── Sheet 2: Detail Berkas ──
      const detailRows = [
        ['No', 'Nama File', 'Mitra', 'Status', 'Tanggal Upload', 'Catatan Supervisor'],
        ...data.map((f, i) => [
          i + 1,
          f.file_name || '-',
          f.mitra?.nama_mitra || '-',
          STATUS_LABEL[f.status] || f.status,
          f.created_at ? new Date(f.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-',
          f.supervisor_note || '-',
        ]),
      ];
      const ws2 = XLSX.utils.aoa_to_sheet(detailRows);
      ws2['!cols'] = [{ wch: 5 }, { wch: 40 }, { wch: 28 }, { wch: 18 }, { wch: 20 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, ws2, 'Detail Berkas');

      // ── Sheet 3: Berkas Perlu Tindak Lanjut ──
      const flagged = data.filter(f => f.status === 'pending' || f.status === 'rejected');
      if (flagged.length > 0) {
        const flagRows = [
          ['No', 'Nama File', 'Mitra', 'Status', 'Tanggal Upload', 'Catatan'],
          ...flagged.map((f, i) => [
            i + 1, f.file_name, f.mitra?.nama_mitra || '-',
            STATUS_LABEL[f.status], new Date(f.created_at).toLocaleDateString('id-ID'), f.supervisor_note || '-',
          ]),
        ];
        const ws3 = XLSX.utils.aoa_to_sheet(flagRows);
        ws3['!cols'] = [{ wch: 5 }, { wch: 40 }, { wch: 28 }, { wch: 18 }, { wch: 18 }, { wch: 40 }];
        XLSX.utils.book_append_sheet(wb, ws3, 'Perlu Tindak Lanjut');
      }

      // Filename
      const now = new Date().toLocaleDateString('id-ID').replace(/\//g, '-');
      const suffix = mode === 'mitra' && selectedMitra
        ? `_${mitraList.find(m => m.id === selectedMitra)?.nama_mitra?.replace(/\s+/g, '_') || 'mitra'}`
        : mode === 'period' ? `_${dateFrom || 'awal'}_sd_${dateTo || 'akhir'}` : '_semua';
      XLSX.writeFile(wb, `Laporan_Supervisi${suffix}_${now}.xlsx`);

      onClose();
    } catch (err) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Gagal export', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
    } finally {
      setExporting(false);
    }
  };

  if (!isOpen) return null;

  const canExport =
    mode === 'all' ||
    (mode === 'mitra' && selectedMitra) ||
    (mode === 'period' && (dateFrom || dateTo));

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white dark:bg-[#050E3C] rounded-xl w-full max-w-lg border border-gray-200 dark:border-white/10 shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-white/8">
          <div className="flex items-center gap-3">
            <FileSpreadsheet size={18} className="text-emerald-600" />
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Export Laporan Excel</h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* Mode selector */}
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Cakupan Data</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'all',    label: 'Semua Data',  desc: 'Seluruh berkas' },
                { key: 'mitra',  label: 'Per Mitra',   desc: 'Filter 1 mitra' },
                { key: 'period', label: 'Per Periode', desc: 'Filter tanggal' },
              ].map(({ key, label, desc }) => (
                <button
                  key={key}
                  onClick={() => setMode(key)}
                  className={`px-3 py-3 rounded-lg border text-left transition-colors ${
                    mode === key
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                      : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                  }`}
                >
                  <p className={`text-xs font-semibold ${mode === key ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-700 dark:text-gray-300'}`}>{label}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Filter by Mitra */}
          {mode === 'mitra' && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Pilih Mitra</p>
              <div className="relative">
                <select
                  value={selectedMitra}
                  onChange={(e) => setSelectedMitra(e.target.value)}
                  className="w-full appearance-none px-4 py-2.5 pr-9 text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-colors"
                >
                  <option value="">-- Pilih instansi mitra --</option>
                  {mitraList.map(m => <option key={m.id} value={m.id}>{m.nama_mitra}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
          )}

          {/* Filter by Period */}
          {mode === 'period' && (
            <div>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Rentang Tanggal</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-gray-400 mb-1 block">Dari</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-400 mb-1 block">Sampai</label>
                  <input
                    type="date"
                    value={dateTo}
                    min={dateFrom}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Preview */}
          {canExport && (
            <div className="bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/8 p-4">
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-3">Pratinjau Data</p>
              {loadingPreview ? (
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Loader2 size={12} className="animate-spin" /> Menghitung...
                </div>
              ) : preview ? (
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: 'Total', val: preview.count,    color: 'text-gray-800 dark:text-white' },
                    { label: 'Disetujui', val: preview.approved, color: 'text-emerald-600' },
                    { label: 'Menunggu', val: preview.pending,  color: 'text-amber-500' },
                    { label: 'Kembali',  val: preview.rejected, color: 'text-[#DC0000]' },
                  ].map(s => (
                    <div key={s.label}>
                      <p className={`text-lg font-bold tabular-nums ${s.color}`}>{s.val}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              ) : null}
              <p className="text-[10px] text-gray-400 mt-3 pt-3 border-t border-gray-100 dark:border-white/8">
                File akan berisi 3 sheet: <span className="font-medium text-gray-600 dark:text-gray-300">Ringkasan · Detail Berkas · Perlu Tindak Lanjut</span>
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-white/8">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 font-medium transition-colors"
          >
            Batal
          </button>
          <button
            onClick={handleExport}
            disabled={!canExport || exporting || (preview?.count === 0)}
            className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 dark:disabled:bg-white/10 disabled:text-gray-400 text-white rounded-lg text-sm font-semibold transition-colors"
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {exporting ? 'Mengexport...' : 'Download Excel'}
          </button>
        </div>
      </div>
    </div>
  );
}
