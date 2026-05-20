// ============================================================
// Storage.jsx — Halaman penyimpanan berkas per mitra
// Menampilkan struktur folder berdasarkan nama mitra.
// Admin dapat browse file per mitra, mencari, mengurutkan,
// menghapus banyak file sekaligus, dan export laporan Excel.
// Statistik singkat (total/perlu review/selesai) ditampilkan
// di bagian atas sebagai ringkasan cepat.
// Hanya bisa diakses oleh pengguna dengan role 'admin'.
// ============================================================

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { supabase } from '../lib/supabase';
import {
  Folder, FileText, ChevronRight, HardDrive,
  Loader2, Search, Trash2, Filter,
  ArrowLeft, Download, SortAsc, SortDesc
} from 'lucide-react';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';
import * as XLSX from 'xlsx';
import ExportModal from '../components/ExportModal';

const MySwal = withReactContent(Swal);

function LayoutGrid(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/>
      <rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>
    </svg>
  );
}
function ClockIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  );
}
function CheckCircleIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>
    </svg>
  );
}

export default function Storage() {
  const [mitraList, setMitraList] = useState([]);
  const [selectedMitra, setSelectedMitra] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [sortBy, setSortBy] = useState('newest');
  const [filterMitraId, setFilterMitraId] = useState('all');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({ totalFiles: 0, needReview: 0, completed: 0 });

  useEffect(() => {
    async function fetchMitra() {
      setLoading(true);
      const { data } = await supabase.from('mitra').select('*').order('nama_mitra');
      setMitraList(data || []);
      setLoading(false);
    }
    fetchMitra();
  }, []);

  useEffect(() => {
    async function fetchDashboardStats() {
      const { data } = await supabase.from('files').select('status');
      if (data) {
        const total = data.length;
        const needReview = data.filter(f => f.status === 'pending' || f.status === 'rejected').length;
        const completed = data.filter(f => f.status === 'approved').length;
        setDashboardStats({ totalFiles: total, needReview, completed });
      }
    }
    fetchDashboardStats();
  }, []);

  const fetchFiles = async () => {
    if (!selectedMitra) return;
    setLoadingFiles(true);
    const { data } = await supabase.from('files').select('*').eq('mitra_id', selectedMitra.id);
    setFiles(data || []);
    setLoadingFiles(false);
  };

  useEffect(() => {
    fetchFiles();
    setIsSelectionMode(false);
    setSelectedIds([]);
    setSearchQuery('');
    setFilterMitraId('all');
    setSortBy('newest');
  }, [selectedMitra]);

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const isDarkMode = document.documentElement.classList.contains('dark');
    MySwal.fire({
      title: <span className="text-slate-800 dark:text-white font-black text-xl tracking-tight">Hapus Berkas?</span>,
      html: <p className="text-slate-500 dark:text-slate-400 font-medium italic">"{selectedIds.length} file akan dihapus dari storage & database."</p>,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'YA, HAPUS',
      cancelButtonText: 'BATAL',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-7 py-2.5 rounded-xl font-black ml-3 text-sm',
        cancelButton: 'bg-slate-100 dark:bg-slate-800 text-slate-500 px-7 py-2.5 rounded-xl font-bold text-sm',
        popup: 'rounded-2xl p-8 bg-white dark:bg-[#050E3C] border border-slate-200 dark:border-white/10',
      },
      buttonsStyling: false,
      background: isDarkMode ? '#050E3C' : '#ffffff',
      backdrop: `rgba(5,14,60,0.5) backdrop-blur-sm`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const { data: filesToDelete } = await supabase.from('files').select('file_path').in('id', selectedIds);
          if (filesToDelete) {
            const paths = filesToDelete.map(f => f.file_path);
            await supabase.storage.from('supervisi-files').remove(paths);
          }
          await supabase.from('files').delete().in('id', selectedIds);
          MySwal.fire({ title: 'Success!', icon: 'success', background: isDarkMode ? '#050E3C' : '#ffffff' });
          setSelectedIds([]);
          setIsSelectionMode(false);
          fetchFiles();
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  const exportToExcel = async () => {
    try {
      const { data: allFiles, error } = await supabase.from('files').select(`*, mitra:mitra_id (nama_mitra)`);
      if (error) throw error;
      if (!allFiles || allFiles.length === 0) {
        MySwal.fire({ title: 'Tidak Ada Data', text: 'Tidak ada data yang bisa diexport', icon: 'info', background: document.documentElement.classList.contains('dark') ? '#050E3C' : '#ffffff' });
        return;
      }
      const exportData = allFiles.map(file => ({
        'Nama File': file.file_name || '-',
        'Status': file.status === 'approved' ? 'Selesai' : file.status === 'pending' ? 'Perlu Review' : file.status === 'rejected' ? 'Ditolak' : file.status || '-',
        'Tanggal Upload': file.created_at ? new Date(file.created_at).toLocaleDateString('id-ID') : '-',
        'Mitra': file.mitra?.nama_mitra || '-',
        'File URL': file.file_url || '-'
      }));
      const ws = XLSX.utils.json_to_sheet(exportData);
      ws['!cols'] = [{ wch: 40 }, { wch: 15 }, { wch: 15 }, { wch: 30 }, { wch: 50 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rekap Data');
      XLSX.writeFile(wb, `Rekap_Data_${new Date().toLocaleDateString('id-ID')}.xlsx`);
      MySwal.fire({ title: 'Berhasil!', text: `${exportData.length} data berhasil diexport`, icon: 'success', timer: 2000, showConfirmButton: false, background: document.documentElement.classList.contains('dark') ? '#050E3C' : '#ffffff' });
    } catch (err) {
      console.error('Export error:', err);
    }
  };

  const getFilteredAndSortedFiles = () => {
    let filtered = [...files];
    if (searchQuery) filtered = filtered.filter(file => file.file_name.toLowerCase().includes(searchQuery.toLowerCase()));
    switch(sortBy) {
      case 'newest': filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); break;
      case 'oldest': filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)); break;
      case 'az': filtered.sort((a, b) => a.file_name.localeCompare(b.file_name)); break;
      case 'za': filtered.sort((a, b) => b.file_name.localeCompare(a.file_name)); break;
    }
    return filtered;
  };

  const filteredAndSortedFiles = getFilteredAndSortedFiles();
  const getSortIcon = () => (sortBy === 'newest' || sortBy === 'za') ? <SortDesc size={14} /> : <SortAsc size={14} />;
  const getSortLabel = () => ({ newest: 'Terbaru', oldest: 'Terlama', az: 'A–Z', za: 'Z–A' }[sortBy] || 'Urutkan');

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#050E3C]">
      <ExportModal isOpen={showExportModal} onClose={() => setShowExportModal(false)} />
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="w-full max-w-[1600px] mx-auto px-6 py-8 pt-16 lg:pt-8">

          {/* HEADER */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Storage</h1>
              <p className="text-sm text-gray-400 mt-0.5">Kelola berkas per instansi mitra</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowExportModal(true)}
                className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
              >
                <Download size={14} />
                Export Excel
              </button>
              {selectedMitra && (
                <>
                  <button
                    onClick={() => { setIsSelectionMode(!isSelectionMode); setSelectedIds([]); }}
                    className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 border transition-colors ${
                      isSelectionMode
                        ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-transparent'
                        : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <Filter size={14} />
                    {isSelectionMode ? 'Batal' : 'Pilih'}
                  </button>
                  {selectedIds.length > 0 && (
                    <button
                      onClick={handleBulkDelete}
                      className="bg-[#DC0000] text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-[#b50000] transition-colors"
                    >
                      <Trash2 size={14} />
                      Hapus ({selectedIds.length})
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-3 gap-px bg-gray-200 dark:bg-white/10 rounded-xl overflow-hidden mb-8">
            {[
              { label: 'Total Berkas', val: dashboardStats.totalFiles, color: 'text-gray-900 dark:text-white' },
              { label: 'Perlu Review', val: dashboardStats.needReview, color: 'text-amber-500' },
              { label: 'Selesai', val: dashboardStats.completed, color: 'text-emerald-500' },
            ].map((s, i) => (
              <div key={i} className="bg-white dark:bg-[#0a1a4e] px-5 py-4">
                <p className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.val}</p>
                <p className="text-xs text-gray-400 mt-0.5 uppercase tracking-wide">{s.label}</p>
              </div>
            ))}
          </div>

          {/* BREADCRUMB + CONTROLS */}
          <div className="flex flex-col md:flex-row items-start md:items-center gap-3 mb-6">
            <div className="flex items-center gap-1.5 text-sm">
              <button
                onClick={() => setSelectedMitra(null)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${!selectedMitra ? 'bg-[#DC0000] text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10'}`}
              >
                Semua Folder
              </button>
              {selectedMitra && (
                <>
                  <ChevronRight size={14} className="text-gray-300" />
                  <span className="px-3 py-1.5 text-gray-700 dark:text-gray-300 font-medium">{selectedMitra.nama_mitra}</span>
                </>
              )}
            </div>

            {selectedMitra && (
              <div className="flex items-center gap-2 md:ml-auto">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari file..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 text-sm bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg outline-none focus:ring-2 focus:ring-[#DC0000]/20 dark:text-white placeholder:text-gray-400 w-48"
                  />
                </div>
                <div className="relative">
                  <button
                    onClick={() => setShowFilterPanel(!showFilterPanel)}
                    className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors font-medium"
                  >
                    {getSortIcon()}
                    {getSortLabel()}
                  </button>
                  {showFilterPanel && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowFilterPanel(false)} />
                      <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-[#050E3C] rounded-xl shadow-lg border border-gray-100 dark:border-white/10 overflow-hidden z-50 py-1">
                        {[
                          { key: 'newest', label: 'Terbaru' },
                          { key: 'oldest', label: 'Terlama' },
                          { key: 'az', label: 'A–Z' },
                          { key: 'za', label: 'Z–A' },
                        ].map(({ key, label }) => (
                          <button
                            key={key}
                            onClick={() => { setSortBy(key); setShowFilterPanel(false); }}
                            className={`w-full text-left px-4 py-2 text-sm transition-colors ${sortBy === key ? 'text-[#DC0000] font-semibold bg-red-50 dark:bg-[#DC0000]/10' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5'}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {selectedMitra && (
            <p className="text-xs text-gray-400 mb-4">
              {filteredAndSortedFiles.length} dari {files.length} file
              {searchQuery && ` · pencarian: "${searchQuery}"`}
            </p>
          )}

          {/* CONTENT */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="animate-spin text-[#DC0000]" size={28} />
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-4">
              {!selectedMitra ? (
                mitraList.map((mitra) => (
                  <div
                    key={mitra.id}
                    onClick={() => setSelectedMitra(mitra)}
                    className="cursor-pointer bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-5 hover:border-gray-300 dark:hover:border-white/20 transition-colors flex flex-col items-center gap-3"
                  >
                    <Folder size={32} className="text-amber-400" />
                    <span className="text-xs font-medium text-gray-700 dark:text-gray-300 text-center truncate w-full">{mitra.nama_mitra}</span>
                  </div>
                ))
              ) : loadingFiles ? (
                <div className="col-span-full py-16 flex justify-center">
                  <Loader2 className="animate-spin text-[#DC0000]" size={28} />
                </div>
              ) : filteredAndSortedFiles.length > 0 ? (
                filteredAndSortedFiles.map((file) => (
                  <div
                    key={file.id}
                    className={`relative bg-white dark:bg-white/5 border rounded-xl p-5 flex flex-col items-center gap-3 transition-colors ${
                      selectedIds.includes(file.id)
                        ? 'border-[#DC0000]/50 bg-red-50 dark:bg-[#DC0000]/10'
                        : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                    }`}
                  >
                    {isSelectionMode && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(file.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds([...selectedIds, file.id]);
                          else setSelectedIds(selectedIds.filter(id => id !== file.id));
                        }}
                        className="absolute top-3 left-3 w-4 h-4 accent-[#DC0000] cursor-pointer z-20"
                      />
                    )}
                    <FileText size={28} className="text-[#DC0000]" />
                    <span 
                      className="text-xs font-medium text-gray-700 dark:text-gray-300 text-center line-clamp-2 leading-snug break-all px-1 w-full"
                      title={file.file_name}
                    >
                      {file.file_name}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {new Date(file.created_at).toLocaleDateString('id-ID')}
                    </span>
                    {!isSelectionMode && (
                      <button onClick={() => window.open(file.file_url, '_blank')} className="absolute inset-0 cursor-pointer z-10" />
                    )}
                  </div>
                ))
              ) : (
                <div className="col-span-full py-16 text-center text-sm text-gray-400">
                  Tidak ada file ditemukan{searchQuery && ` untuk "${searchQuery}"`}
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="block mx-auto mt-2 text-[#DC0000] hover:underline text-xs">
                      Hapus pencarian
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
