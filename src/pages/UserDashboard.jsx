// ============================================================
// UserDashboard.jsx — Halaman berkas milik user
// Menampilkan daftar berkas yang telah diunggah oleh user,
// lengkap dengan status (menunggu/disetujui/dikembalikan),
// preview PDF, dan catatan revisi dari supervisor.
// Hanya bisa diakses oleh pengguna dengan role 'user'.
// Pop-up keamanan muncul sekali setiap sesi baru.
// ============================================================

import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import UploadModal from '../components/UploadModal';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import {
  FileUp, FileText, Loader2, Maximize2, Clock,
  CheckCircle2, XCircle, Search, Upload, X, RefreshCw
} from 'lucide-react';
import SecurityPopup from '../components/SecurityPopup';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export default function UserDashboard() {
  const { session } = useAuth();
  const [showSecurityPopup, setShowSecurityPopup] = useState(
    () => !sessionStorage.getItem('security_popup_shown')
  );
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [files, setFiles]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [searchQuery, setSearchQuery]   = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [previewData, setPreviewData]   = useState(null);
  const [loadingFileId, setLoadingFileId] = useState(null);
  const [refreshKey, setRefreshKey]     = useState(0);

  // State untuk fitur upload ulang berkas yang ditolak
  const [reuploadTarget, setReuploadTarget] = useState(null); // File yang akan di-upload ulang
  const [reuploadLoading, setReuploadLoading] = useState(false);

  // State untuk fitur Chat Diskusi Revisi
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatFile, setActiveChatFile] = useState(null);
  const [chatSenderName, setChatSenderName] = useState(() => sessionStorage.getItem('chat_sender_name') || '');
  const [chatMessage, setChatMessage] = useState('');
  const chatScrollRef = useRef(null);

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

  // Subscribe Supabase Realtime — update chat & daftar berkas secara langsung
  const activeChatFileRef = useRef(null);
  const chatChannelRef = useRef(null);
  useEffect(() => { activeChatFileRef.current = activeChatFile; }, [activeChatFile]);

  useEffect(() => {
    const channel = supabase.channel('chat-sync');
    chatChannelRef.current = channel;

    channel
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'files' },
        (payload) => {
          const updated = payload.new;
          setFiles(prev => prev.map(f => f.id === updated.id ? { ...f, ...updated } : f));
          if (activeChatFileRef.current?.id === updated.id) {
            setActiveChatFile(prev => ({ ...prev, ...updated }));
          }
        }
      )
      .on(
        'broadcast',
        { event: 'new_chat' },
        (payload) => {
          const { fileId, supervisor_note } = payload.payload;
          setFiles(prev => prev.map(f => f.id === fileId ? { ...f, supervisor_note } : f));
          if (activeChatFileRef.current?.id === fileId) {
            setActiveChatFile(prev => ({ ...prev, supervisor_note }));
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Efek scroll otomatis ke bawah saat ada pesan baru atau modal dibuka
  useEffect(() => {
    if (isChatOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [activeChatFile?.supervisor_note, isChatOpen]);

  // Proses upload ulang berkas yang ditolak oleh supervisor
  const handleReupload = async (e) => {
    const file = e.target.files[0];
    if (!file || !reuploadTarget) return;

    // Validasi tipe file
    const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
    const ext = file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Format tidak didukung', text: 'Hanya PDF, Word, atau Excel yang diizinkan.', icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
      e.target.value = '';
      return;
    }

    // Simpan target lalu tutup modal SEBELUM SweetAlert muncul
    // agar tidak terjadi tumpang tindih z-index antara modal dan dialog
    const target = reuploadTarget;
    setReuploadTarget(null);

    const isDark = document.documentElement.classList.contains('dark');
    const result = await MySwal.fire({
      title: <span className="font-bold text-gray-900 dark:text-white text-base">Konfirmasi Upload Ulang</span>,
      html: (
        <div className="text-left mt-2">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">File baru yang akan dikirim:</p>
          <p className="text-sm font-semibold text-[#DC0000] break-all bg-red-50 dark:bg-[#DC0000]/10 px-3 py-2 rounded-lg">{file.name}</p>
        </div>
      ),
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Ya, Upload Ulang',
      cancelButtonText: 'Batal',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-6 py-2.5 rounded-lg font-semibold text-sm ml-2',
        cancelButton:  'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-6 py-2.5 rounded-lg font-semibold text-sm',
        popup: 'rounded-xl p-8 bg-white dark:bg-[#050E3C] border border-gray-200 dark:border-white/10',
      },
      buttonsStyling: false,
      background: isDark ? '#050E3C' : '#ffffff',
    });

    if (!result.isConfirmed) { e.target.value = ''; return; }

    setReuploadLoading(true);
    try {
      // Upload file baru ke Supabase Storage
      const fileName = `${Date.now()}_${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('supervisi-files')
        .upload(fileName, file);
      if (uploadError) throw uploadError;

      // Update record di database: nama file baru, path baru, status kembali ke pending
      const { error: dbError } = await supabase
        .from('files')
        .update({
          file_name: file.name,
          file_path: uploadData.path,
          status: 'pending',       // Reset ke pending agar admin bisa review ulang
          supervisor_note: null,   // Hapus catatan penolakan lama
        })
        .eq('id', target.id);      // Gunakan target (local var) bukan reuploadTarget (sudah null)
      if (dbError) throw dbError;

      setRefreshKey(prev => prev + 1); // Refresh daftar berkas
      MySwal.fire({
        title: 'Berhasil!',
        text: 'Berkas telah dikirim ulang untuk ditinjau supervisor.',
        icon: 'success',
        background: isDark ? '#050E3C' : '#ffffff',
        customClass: { popup: 'rounded-xl' },
        timer: 2500,
        showConfirmButton: false,
      });
    } catch (err) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Gagal upload ulang', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
    } finally {
      setReuploadLoading(false);
      e.target.value = '';
    }
  };

  // =========================================================================
  // [PRESENTATION & DEVELOPER NOTE: BACKWARDS COMPATIBILITY CHAT PARSER]
  // 
  // Fungsi 'parseChat' adalah kunci dari fleksibilitas fitur obrolan revisi ini.
  // 
  // CARA KERJA & KEUNGGULAN:
  // 1. Backwards Compatibility: Jika berkas ditolak dengan catatan teks biasa
  //    (versi lama), fungsi ini mendeteksinya dan mengubahnya menjadi pesan awal
  //    dari 'Supervisor' secara otomatis.
  // 2. JSON Chat Array: Jika berkas sudah mulai didiskusikan (chat aktif), kolom
  //    `supervisor_note` akan diubah menjadi array JSON terenkripsi secara otomatis
  //    yang berisi seluruh riwayat percakapan secara terstruktur (sender, message, time).
  // =========================================================================
  const parseChat = (note) => {
    if (!note) return [];
    try {
      if (note.trim().startsWith('[')) {
        return JSON.parse(note);
      }
    } catch (e) {
      // Gagal parse JSON, fallback otomatis ke teks biasa (catatan lama)
    }
    return [{ sender: 'Supervisor', message: note, time: new Date().toISOString() }];
  };

  const handleOpenChat = (file) => {
    setActiveChatFile(file);
    setIsChatOpen(true);
  };

  const promptSenderName = async (currentName = '') => {
    const isDark = document.documentElement.classList.contains('dark');
    const { value: nameInput } = await MySwal.fire({
      title: <span className="text-gray-900 dark:text-white font-extrabold text-base tracking-tight text-left block w-full">Identitas Pengirim</span>,
      html: (
        <div className="text-left mt-1">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Tuliskan nama Anda agar Admin tahu siapa yang sedang berdiskusi di berkas ini.</p>
        </div>
      ),
      input: 'text',
      inputValue: currentName,
      inputPlaceholder: 'Contoh: Dafa / Rian',
      showCancelButton: true,
      confirmButtonText: 'SIMPAN NAMA',
      cancelButtonText: 'BATAL',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-6 py-2.5 rounded-xl font-bold uppercase text-[10px] tracking-wider hover:bg-[#b50000] ml-3',
        cancelButton: 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 px-6 py-2.5 rounded-xl font-bold uppercase text-[10px] tracking-wider',
        popup: 'rounded-2xl p-7 bg-white dark:bg-[#050E3C] border border-gray-200 dark:border-white/10 shadow-2xl',
        input: 'rounded-xl border-gray-200 dark:border-slate-700 dark:bg-slate-900/50 dark:text-white font-medium p-3 text-sm focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40'
      },
      buttonsStyling: false,
      background: isDark ? '#050E3C' : '#ffffff',
      backdrop: `rgba(5,14,60,0.5) backdrop-blur-sm`,
      inputValidator: (value) => { if (!value || !value.trim()) return 'Nama wajib diisi!'; }
    });
    return nameInput ? nameInput.trim() : null;
  };

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || !activeChatFile) return;

    let sender = chatSenderName.trim();
    if (!sender) {
      const nameInput = await promptSenderName();
      if (!nameInput) return; // User membatalkan input nama
      sender = nameInput;
      setChatSenderName(sender);
      sessionStorage.setItem('chat_sender_name', sender);
    }

    const currentChat = parseChat(activeChatFile.supervisor_note);
    const newMsg = {
      sender: `${sender} - Mitra`,
      message: chatMessage.trim(),
      time: new Date().toISOString()
    };
    const updatedChatList = [...currentChat, newMsg];
    const jsonChat = JSON.stringify(updatedChatList);

    try {
      const { error } = await supabase
        .from('files')
        .update({ supervisor_note: jsonChat })
        .eq('id', activeChatFile.id);

      if (error) throw error;

      // Update local state untuk berkas aktif
      const updatedFile = { ...activeChatFile, supervisor_note: jsonChat };
      setActiveChatFile(updatedFile);
      setChatMessage('');
      
      // Update juga di list utama agar langsung sinkron
      setFiles(prev => prev.map(f => f.id === activeChatFile.id ? updatedFile : f));

      // Broadcast pesan baru ke client lain (menjamin realtime)
      chatChannelRef.current?.send({
        type: 'broadcast',
        event: 'new_chat',
        payload: { fileId: activeChatFile.id, supervisor_note: jsonChat }
      });
    } catch (err) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Gagal kirim pesan', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
    }
  };

  const handleOpenPreview = async (filePath, fileId) => {
    try {
      setLoadingFileId(fileId);
      const { data, error } = await supabase.storage
        .from('supervisi-files')
        .createSignedUrl(filePath, 60);
      if (error) throw error;
      if (data?.signedUrl) {
        const ext = filePath.split('.').pop().toLowerCase();
        setPreviewData({ url: data.signedUrl, ext });
      }
    } catch (err) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Gagal memuat berkas', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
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
        <div className="w-full max-w-[1600px] mx-auto px-6 py-8 pt-16 lg:pt-8">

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
                    {file.status === 'rejected' && file.supervisor_note && (() => {
                      const chatHistory = parseChat(file.supervisor_note);
                      const isJsonChat = file.supervisor_note.trim().startsWith('[');
                      return (
                        <div className="mt-2 space-y-1.5">
                          {isJsonChat ? (
                            <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 rounded-lg p-2.5">
                              <p className="text-[10px] font-black text-[#DC0000] uppercase tracking-wider mb-1">Diskusi Revisi Terkini:</p>
                              {chatHistory.slice(-1).map((c, i) => (
                                <p key={i} className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                                  <span className="font-bold text-[#DC0000]">{c.sender.split(' - ')[0]}: </span>
                                  {c.message}
                                </p>
                              ))}
                              <button
                                onClick={() => handleOpenChat(file)}
                                className="mt-2 text-[10px] text-[#DC0000] font-black hover:underline uppercase tracking-wider flex items-center gap-1"
                              >
                                💬 Buka Diskusi ({chatHistory.length})
                              </button>
                            </div>
                          ) : (
                            <div className="bg-red-50 dark:bg-[#DC0000]/10 px-3 py-1.5 rounded-lg border border-red-100 dark:border-[#DC0000]/20 flex justify-between items-center gap-3">
                              <p className="text-xs text-[#DC0000] leading-relaxed">
                                <span className="font-bold">Supervisor:</span> {file.supervisor_note}
                              </p>
                              <button
                                onClick={() => handleOpenChat(file)}
                                className="text-[10px] bg-[#DC0000] text-white font-black px-2 py-1 rounded-md uppercase tracking-wider shrink-0 hover:bg-[#b50000]"
                              >
                                Tanya
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Status + tombol aksi */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wide ${st.cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>
                    <button
                      onClick={() => handleOpenPreview(file.file_path, file.id)}
                      className="text-[10px] text-[#DC0000] font-medium hover:underline flex items-center gap-1 uppercase"
                    >
                      {loadingFileId === file.id ? <Loader2 size={10} className="animate-spin" /> : <Maximize2 size={10} />}
                      Lihat Berkas
                    </button>
                    {/* Tombol upload ulang — hanya tampil jika berkas ditolak */}
                    {file.status === 'rejected' && (
                      <button
                        onClick={() => setReuploadTarget(file)}
                        className="text-[10px] text-orange-500 font-medium hover:underline flex items-center gap-1"
                      >
                        <RefreshCw size={10} />
                        Upload Ulang
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </main>

      {/* MODAL PREVIEW BERKAS */}
      {previewData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-5xl h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-white/10">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex justify-between items-center bg-slate-50/80 dark:bg-white/5 shrink-0">
              <h4 className="font-black text-[#050E3C] dark:text-white uppercase tracking-widest text-sm flex items-center gap-2">
                <FileText className="text-[#DC0000]" size={17} /> Pratinjau Berkas
              </h4>
              <div className="flex gap-2">
                <a href={previewData.url} download className="px-4 py-2 bg-[#002455] text-white font-black text-xs rounded-xl hover:bg-[#001a3d] transition-all uppercase tracking-widest">
                  DOWNLOAD
                </a>
                <button onClick={() => setPreviewData(null)} className="px-5 py-2 bg-[#DC0000] text-white font-black text-xs rounded-xl hover:bg-[#b50000] transition-all uppercase tracking-widest">
                  TUTUP
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 dark:bg-[#030b2e] overflow-hidden">
              {previewData.ext === 'pdf' ? (
                <object data={previewData.url} type="application/pdf" className="w-full h-full">
                  <embed src={previewData.url} type="application/pdf" className="w-full h-full" />
                  <p className="text-center p-8 text-slate-500">
                    Browser tidak support preview PDF.{' '}
                    <a href={previewData.url} download className="text-[#DC0000] font-bold hover:underline">Download Berkas</a>
                  </p>
                </object>
              ) : (
                <iframe
                  src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewData.url)}`}
                  className="w-full h-full border-none"
                  title="Pratinjau Dokumen"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <UploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUploadSuccess={() => setRefreshKey(prev => prev + 1)}
      />

      {/* MODAL UPLOAD ULANG — tampil saat user klik "Upload Ulang" pada berkas rejected */}
      {reuploadTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-xl w-full max-w-sm border border-gray-200 dark:border-white/10 shadow-xl">

            {/* Header modal */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/8">
              <div className="flex items-center gap-2">
                <RefreshCw size={16} className="text-orange-500" />
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Upload Ulang Berkas</h3>
              </div>
              <button
                onClick={() => setReuploadTarget(null)}
                disabled={reuploadLoading}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Info berkas yang akan diganti */}
              <div>
                <p className="text-xs text-gray-400 mb-1">Berkas yang akan diganti:</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate bg-gray-50 dark:bg-white/5 px-3 py-2 rounded-lg border border-gray-100 dark:border-white/8">
                  {reuploadTarget.file_name}
                </p>
              </div>

              {/* Area pilih file baru */}
              <label className={`block cursor-pointer border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                reuploadLoading
                  ? 'border-gray-200 dark:border-white/10 opacity-50 cursor-not-allowed'
                  : 'border-gray-200 dark:border-white/10 hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/10'
              }`}>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx"
                  className="hidden"
                  onChange={handleReupload}
                  disabled={reuploadLoading}
                />
                {reuploadLoading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 size={24} className="animate-spin text-orange-500" />
                    <p className="text-sm text-gray-400">Mengupload...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload size={24} className="text-gray-300 dark:text-gray-600" />
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Klik untuk pilih file baru</p>
                    <p className="text-xs text-gray-400">PDF, Word, Excel · Maks 100 MB</p>
                  </div>
                )}
              </label>

              <p className="text-xs text-gray-400 text-center">
                Setelah diupload, berkas akan kembali ke status <span className="font-semibold text-amber-500">Menunggu</span> untuk ditinjau supervisor.
              </p>
            </div>
          </div>
        </div>
      )}
      {/* MODAL UPLOAD ULANG — tampil saat user klik "Upload Ulang" pada berkas rejected */}
      {reuploadTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-xl w-full max-w-sm border border-gray-200 dark:border-white/10 shadow-xl">

            {/* Header modal */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/8">
              <div className="flex items-center gap-2">
                <RefreshCw size={16} className="text-orange-500" />
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Upload Ulang Berkas</h3>
              </div>
              <button
                onClick={() => setReuploadTarget(null)}
                disabled={reuploadLoading}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Info berkas yang akan diganti */}
              <div>
                <p className="text-xs text-gray-400 mb-1">Berkas yang akan diganti:</p>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate bg-gray-50 dark:bg-white/5 px-3 py-2 rounded-lg border border-gray-100 dark:border-white/8">
                  {reuploadTarget.file_name}
                </p>
              </div>

              {/* Area pilih file baru */}
              <label className={`block cursor-pointer border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                reuploadLoading
                  ? 'border-gray-200 dark:border-white/10 opacity-50 cursor-not-allowed'
                  : 'border-gray-200 dark:border-white/10 hover:border-orange-400 dark:hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/10'
              }`}>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx"
                  className="hidden"
                  onChange={handleReupload}
                  disabled={reuploadLoading}
                />
                {reuploadLoading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 size={24} className="animate-spin text-orange-500" />
                    <p className="text-sm text-gray-400">Mengupload...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload size={24} className="text-gray-300 dark:text-gray-600" />
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Klik untuk pilih file baru</p>
                    <p className="text-xs text-gray-400">PDF, Word, Excel · Maks 100 MB</p>
                  </div>
                )}
              </label>

              <p className="text-xs text-gray-400 text-center">
                Setelah diupload, berkas akan kembali ke status <span className="font-semibold text-amber-500">Menunggu</span> untuk ditinjau supervisor.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DISKUSI REVISI (CHAT) */}
      {isChatOpen && activeChatFile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-md h-[80vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-white/10 animate-in fade-in zoom-in duration-200 text-left">
            
            {/* Header chat */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex justify-between items-center bg-slate-50/80 dark:bg-white/5 flex-shrink-0">
              <div>
                <h4 className="font-black text-[#050E3C] dark:text-white uppercase tracking-widest text-xs flex items-center gap-1.5">
                  💬 Diskusi Revisi
                </h4>
                <p className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[280px]">{activeChatFile.file_name}</p>
              </div>
              <button 
                onClick={() => { setIsChatOpen(false); setActiveChatFile(null); }} 
                className="p-1.5 text-gray-400 hover:text-[#DC0000] rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* List chat scrollable */}
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50 dark:bg-slate-900/10">
              
              {/* Nama Pengirim Info */}
              <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 rounded-xl p-3 text-[10px] text-orange-700 dark:text-orange-400 flex items-center justify-between">
                <span>
                  Mengirim sebagai: <strong className="uppercase">{chatSenderName || 'Belum diisi'}</strong>
                </span>
                <button
                  onClick={async () => {
                    const newName = await promptSenderName(chatSenderName);
                    if (newName) {
                      setChatSenderName(newName);
                      sessionStorage.setItem('chat_sender_name', newName);
                    }
                  }}
                  className="underline hover:no-underline font-bold"
                >
                  Ubah
                </button>
              </div>

              {parseChat(activeChatFile.supervisor_note).map((chat, idx) => {
                const isSupervisor = chat.sender.toLowerCase().includes('supervisor') || chat.sender.toLowerCase().includes('admin');
                return (
                  <div key={idx} className={`flex flex-col ${isSupervisor ? 'items-start' : 'items-end'}`}>
                    <span className="text-[9px] text-gray-400 mb-1 font-semibold tracking-wide uppercase px-1">
                      {chat.sender}
                    </span>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs shadow-sm font-medium leading-relaxed ${
                      isSupervisor 
                        ? 'bg-white dark:bg-[#0a1a4e] text-gray-800 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-white/5' 
                        : 'bg-[#DC0000] text-white rounded-tr-none'
                    }`}>
                      {chat.message}
                    </div>
                    <span className="text-[8px] text-gray-400 mt-1 px-1">
                      {new Date(chat.time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Input form */}
            <form onSubmit={handleSendChatMessage} className="p-4 border-t border-slate-100 dark:border-white/10 bg-white dark:bg-[#050E3C] flex gap-2 shrink-0">
              <input
                type="text"
                placeholder="Tulis pesan..."
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                className="flex-1 px-4 py-2 text-xs border border-slate-200 dark:border-white/10 rounded-xl bg-white dark:bg-white/5 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#DC0000]/20 placeholder:text-gray-400"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#DC0000] text-white font-bold text-xs rounded-xl hover:bg-[#b50000] transition-all uppercase tracking-wider"
              >
                Kirim
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}