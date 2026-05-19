// ============================================================
// Dashboard.jsx — Halaman utama admin
// Fitur: slider banner informatif, pencarian & filter berkas,
// tabel daftar berkas dengan aksi approve/reject/reupload,
// riwayat aktivitas terbaru, upload berkas baru,
// dan notifikasi real-time saat berkas baru masuk.
// Hanya bisa diakses oleh pengguna dengan role 'admin'.
// Pop-up keamanan muncul sekali setiap sesi baru.
// ============================================================

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import UploadModal from '../components/UploadModal';
import FileTable from '../components/FileTable';
import { FileUp, Filter, Search, Trash2, CheckCheck } from 'lucide-react';
import SecurityPopup from '../components/SecurityPopup';
import ActivityLog from '../components/ActivityLog';
import NotificationCenter from '../components/NotificationCenter';
import { useRealtimeFiles } from '../hooks/useRealtimeFiles';
import { supabase } from '../lib/supabase';

export default function Dashboard() {
  const [showSecurityPopup, setShowSecurityPopup] = useState(
    () => !sessionStorage.getItem('security_popup_shown')
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Hook real-time — subscribe ke perubahan tabel 'files' via Supabase Realtime
  const { notifications, unreadCount, markAllRead, clearAll } = useRealtimeFiles();

  // Auto-refresh FileTable & ActivityLog setiap kali ada notifikasi INSERT baru masuk
  useEffect(() => {
    const latestInsert = notifications.find(n => n.type === 'insert');
    if (latestInsert) setRefreshKey(prev => prev + 1);
  }, [notifications.length]);
  const [currentFilter, setCurrentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(1); 
  
  const slides = [
    { id: 1, url: '/slide1.jpg' }, 
    { id: 2, url: '/slide2.jpg' },
    { id: 3, url: '/slide3.jpg' },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => {
        if (prev === slides.length - 1 && direction === 1) {
          setDirection(-1);
          return prev - 1;
        }
        if (prev === 0 && direction === -1) {
          setDirection(1);
          return prev + 1;
        }
        return prev + direction;
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [direction, slides.length]);

  // Hapus semua berkas yang dipilih sekaligus
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const confirmHapus = window.confirm(`Hapus ${selectedIds.length} berkas terpilih?`);
    if (!confirmHapus) return;

    try {
      const { error } = await supabase
        .from('files')
        .delete()
        .in('id', selectedIds);

      if (error) throw error;

      alert("Berkas berhasil dihapus!");
      setSelectedIds([]);
      setIsSelectionMode(false);
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      alert("Gagal hapus: " + err.message);
    }
  };

  // Approve semua berkas yang dipilih sekaligus (hanya berkas berstatus 'pending')
  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return;
    const confirmApprove = window.confirm(
      `Setujui ${selectedIds.length} berkas terpilih? Hanya berkas berstatus "Menunggu" yang akan diproses.`
    );
    if (!confirmApprove) return;

    try {
      // Ambil data berkas terpilih untuk cek status
      const { data: selectedFiles, error: fetchError } = await supabase
        .from('files')
        .select('id, status')
        .in('id', selectedIds)
        .eq('status', 'pending');

      if (fetchError) throw fetchError;

      if (!selectedFiles || selectedFiles.length === 0) {
        alert('Tidak ada berkas berstatus "Menunggu" di antara pilihan Anda.');
        return;
      }

      const pendingIds = selectedFiles.map(f => f.id);

      const { error: updateError } = await supabase
        .from('files')
        .update({ status: 'approved', supervisor_note: 'Dokumen telah disetujui.' })
        .in('id', pendingIds);

      if (updateError) throw updateError;

      const skipped = selectedIds.length - pendingIds.length;
      const msg = skipped > 0
        ? `${pendingIds.length} berkas disetujui. ${skipped} berkas dilewati (bukan status pending).`
        : `${pendingIds.length} berkas berhasil disetujui!`;

      alert(msg);
      setSelectedIds([]);
      setIsSelectionMode(false);
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      alert('Gagal approve: ' + err.message);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      {showSecurityPopup && <SecurityPopup onClose={() => setShowSecurityPopup(false)} />}
      <Sidebar />

      <main className="flex-1 p-6 pb-24 overflow-y-auto pt-20 lg:pt-6">
        
        {/* HEADER */}
        <header className="flex justify-between items-start mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
              Dashboard
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Monitoring berkas supervisi secara realtime
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Lonceng notifikasi real-time */}
            <NotificationCenter
              notifications={notifications}
              unreadCount={unreadCount}
              markAllRead={markAllRead}
              clearAll={clearAll}
            />

            <button
              onClick={() => {
                setIsSelectionMode(!isSelectionMode);
                setSelectedIds([]);
              }}
              className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors ${
                isSelectionMode 
                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900' 
                : 'bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-700'
              }`}
            >
              <Filter size={16} />
              <span>{isSelectionMode ? 'Batal Pilih' : 'Pilih File'}</span>
            </button>

            {selectedIds.length > 0 && (
              <>
                {/* Tombol Batch Approve — approve semua berkas terpilih sekaligus */}
                <button
                  onClick={handleBulkApprove}
                  className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-green-600 hover:text-white dark:hover:bg-green-600 dark:hover:text-white transition-all"
                >
                  <CheckCheck size={16} />
                  <span>Setujui ({selectedIds.length})</span>
                </button>

                {/* Tombol Batch Delete — hapus semua berkas terpilih sekaligus */}
                <button 
                  onClick={handleBulkDelete}
                  className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
                >
                  <Trash2 size={16} />
                  <span>Hapus ({selectedIds.length})</span>
                </button>
              </>
            )}

            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-red-600 dark:bg-red-600 text-white px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 hover:bg-red-700 transition-colors"
            >
              <FileUp size={16} />
              <span>Upload Berkas</span>
            </button>
          </div>
        </header>

        {/* SEARCH & FILTER */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Cari dokumen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors"
            />
          </div>

          <div className="flex items-center p-1 bg-gray-200 dark:bg-gray-800 rounded-lg gap-1">
            {['all', 'pending', 'approved', 'rejected'].map((f) => (
              <button 
                key={f}
                onClick={() => setCurrentFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium uppercase transition-colors ${
                  currentFilter === f 
                  ? 'bg-red-600 text-white' 
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* IMAGE SLIDER */}
        <div className="relative w-full mb-8 overflow-hidden rounded-xl border border-gray-300 dark:border-gray-700 shadow-sm bg-gray-100 dark:bg-gray-800">
          <div className="relative w-full pb-[33.33%] h-0">
            <div 
              className="absolute inset-0 flex h-full transition-transform duration-500"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {slides.map((slide) => (
                <div key={slide.id} className="min-w-full h-full">
                  <img 
                    src={slide.url} 
                    className="w-full h-full object-cover" 
                    alt="Dashboard Banner" 
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/1200x400?text=Banner' }}
                  />
                </div>
              ))}
            </div>
          </div>
          
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`h-2 rounded-full transition-all ${
                  currentSlide === index ? 'w-6 bg-red-600' : 'w-2 bg-gray-400'
                }`}
              />
            ))}
          </div>
        </div>

        {/* FILE TABLE */}
        <div className="mb-6">
          <FileTable
            refreshKey={refreshKey}
            filterStatus={currentFilter}
            searchQuery={searchQuery}
            isSelectionMode={isSelectionMode}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
          />
        </div>

        {/* ACTIVITY LOG */}
        <div className="mb-6">
          <ActivityLog limit={20} />
        </div>

        <UploadModal
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onUploadSuccess={() => setRefreshKey(prev => prev + 1)} 
        />
      </main>
    </div>
  );
}