// ============================================================
// UserDashboard.jsx — Halaman berkas milik user
// Menampilkan daftar berkas yang telah diunggah oleh user,
// lengkap dengan status (menunggu/disetujui/dikembalikan),
// preview PDF, dan catatan revisi dari supervisor.
// Hanya bisa diakses oleh pengguna dengan role 'user'.
// Pop-up keamanan muncul sekali setiap sesi baru.
// ============================================================

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import UploadModal from '../components/UploadModal';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  FileUp, FileText, Loader2, Maximize2, Clock,
  CheckCircle2, XCircle, Search, Upload
} from 'lucide-react';
import SecurityPopup from '../components/SecurityPopup';

export default function UserDashboard() {
  const { session } = useAuth();
  const [showSecurityPopup, setShowSecurityPopup] = useState(
    () => !sessionStorage.getItem('security_popup_shown')
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loadingFileId, setLoadingFileId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchFiles = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('files')
        .select('*, mitra(nama_mitra)')
        .order('created_at', { ascending: false });

      // User hanya lihat file milik sendiri
      // Kalau kamu punya kolom uploaded_by di tabel files, uncomment ini:
      // query = query.eq('uploaded_by', session?.user?.id);

      if (filterStatus !== 'all') query = query.eq('status', filterStatus);
      if (searchQuery) query = query.ilike('file_name', `%${searchQuery}%`);

      const { data, error } = await query;
      if (error) throw error;
      setFiles(data || []);
    } catch (err) {
      console.error('Gagal ambil data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFiles(); }, [refreshKey, filterStatus, searchQuery]);

  const handleOpenPreview = async (filePath, fileId) => {
    try {
      setLoadingFileId(fileId);
      const { data, error } = await supabase.storage
        .from('supervisi-files')
        .createSignedUrl(filePath, 60);
      if (error) throw error;
      if (data?.signedUrl) setPreviewUrl(data.signedUrl);
    } catch (err) {
      alert('Gagal memuat preview: ' + err.message);
    } finally {
      setLoadingFileId(null);
    }
  };

  const statusConfig = {
    approved: {
      label: 'Disetujui',
      icon: CheckCircle2,
      cls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
      dot: 'bg-emerald-500',
    },
    pending: {
      label: 'Menunggu',
      icon: Clock,
      cls: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
      dot: 'bg-amber-400',
    },
    rejected: {
      label: 'Ditolak',
      icon: XCircle,
      cls: 'bg-red-100 text-[#DC0000] dark:bg-red-900/30 dark:text-red-400',
      dot: 'bg-[#DC0000]',
    },
  };

  const counts = {
    all: files.length,
    approved: files.filter(f => f.status === 'approved').length,
    pending: files.filter(f => f.status === 'pending').length,
    rejected: files.filter(f => f.status === 'rejected').length,
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#050E3C]">
      {showSecurityPopup && <SecurityPopup onClose={() => setShowSecurityPopup(false)} />}
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-8 pt-16 lg:pt-8">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Berkas Saya</h1>
            <p className="text-sm text-gray-400 mt-0.5">Upload dan pantau status berkas supervisi.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="self-start sm:self-auto bg-[#DC0000] text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-[#b50000] transition-colors"
          >
            <FileUp size={15} />
            Upload Berkas
          </button>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-4 gap-px bg-gray-200 dark:bg-white/10 rounded-xl overflow-hidden mb-7">
          {[
            { key: 'all', label: 'Total', color: 'text-gray-900 dark:text-white' },
            { key: 'pending', label: 'Menunggu', color: 'text-amber-500' },
            { key: 'approved', label: 'Disetujui', color: 'text-emerald-500' },
            { key: 'rejected', label: 'Ditolak', color: 'text-[#DC0000]' },
          ].map(({ key, label, color }) => (
            <button
              key={key}
              onClick={() => setFilterStatus(key)}
              className={`px-4 py-4 text-left transition-colors ${
                filterStatus === key
                  ? 'bg-gray-100 dark:bg-white/15'
                  : 'bg-white dark:bg-[#0a1a4e] hover:bg-gray-50 dark:hover:bg-white/10'
              }`}
            >
              <p className={`text-xl font-bold tabular-nums ${color}`}>{counts[key]}</p>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5">{label}</p>
            </button>
          ))}
        </div>

        {/* SEARCH */}
        <div className="relative group mb-6 max-w-sm">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#DC0000] transition-colors" />
          <input
            type="text"
            placeholder="Cari dokumen..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200/80 dark:border-white/10 rounded-xl bg-white/70 dark:bg-white/5 dark:text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40 transition-all font-medium placeholder:text-slate-400"
          />
        </div>

        {/* FILE LIST */}
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <Loader2 className="animate-spin text-[#DC0000]" size={28} />
          </div>
        ) : files.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center gap-3">
            <Upload size={32} className="text-gray-300 dark:text-gray-600" />
            <div>
              <p className="font-medium text-gray-400 text-sm">Belum ada berkas</p>
              <p className="text-gray-400 text-xs mt-0.5">Klik "Upload Berkas" untuk mulai mengirim dokumen.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {files.map((file) => {
              const st = statusConfig[file.status] || statusConfig.pending;
              return (
                <div
                  key={file.id}
                  className="bg-white dark:bg-white/5 rounded-xl p-4 border border-gray-200 dark:border-white/10 flex items-center gap-4 hover:border-gray-300 dark:hover:border-white/20 transition-colors"
                >
                  {/* File icon */}
                  <div className="p-2.5 bg-red-50 dark:bg-[#DC0000]/15 text-[#DC0000] rounded-lg shrink-0">
                    <FileText size={18} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-200 text-sm truncate">
                      {file.file_name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {file.mitra?.nama_mitra || '-'} · {new Date(file.created_at).toLocaleDateString('id-ID')}
                    </p>
                    {file.status === 'rejected' && file.supervisor_note && (
                      <p className="mt-1.5 text-xs text-[#DC0000] bg-red-50 dark:bg-[#DC0000]/10 px-3 py-1.5 rounded-lg border border-red-100 dark:border-[#DC0000]/20">
                        {file.supervisor_note}
                      </p>
                    )}
                  </div>

                  {/* Status + preview */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wide ${st.cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>
                    <button
                      onClick={() => handleOpenPreview(file.file_path, file.id)}
                      className="text-[10px] text-[#DC0000] font-medium hover:underline flex items-center gap-1"
                    >
                      {loadingFileId === file.id ? <Loader2 size={10} className="animate-spin" /> : <Maximize2 size={10} />}
                      Lihat PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </main>

      {/* MODAL PREVIEW PDF */}
      {previewUrl && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-5xl h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-white/10">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex justify-between items-center bg-slate-50/80 dark:bg-white/5 flex-shrink-0">
              <h4 className="font-black text-[#050E3C] dark:text-white uppercase tracking-widest text-sm flex items-center gap-2">
                <FileText className="text-[#DC0000]" size={17} /> Pratinjau PDF
              </h4>
              <div className="flex gap-2">
                <a href={previewUrl} download className="px-4 py-2 bg-[#002455] text-white font-black text-xs rounded-xl hover:bg-[#001a3d] transition-all uppercase tracking-widest">
                  DOWNLOAD
                </a>
                <button onClick={() => setPreviewUrl(null)} className="px-5 py-2 bg-[#DC0000] text-white font-black text-xs rounded-xl hover:bg-[#b50000] transition-all uppercase tracking-widest">
                  TUTUP
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-[#030b2e] overflow-hidden">
              <object data={previewUrl} type="application/pdf" className="w-full h-full">
                <embed src={previewUrl} type="application/pdf" className="w-full h-full" />
              </object>
            </div>
          </div>
        </div>
      )}

      <UploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUploadSuccess={() => setRefreshKey(prev => prev + 1)}
      />
    </div>
  );
}