// ============================================================
// FileTable.jsx — Tabel daftar berkas untuk halaman admin
// Menampilkan semua berkas yang diupload oleh user, lengkap
// dengan fitur: approve, reject (+ catatan), upload ulang,
// preview PDF, dan lihat catatan revisi.
// Props:
//   refreshKey      — angka yang berubah saat perlu refresh data
//   filterStatus    — filter status: 'all' | 'pending' | 'approved' | 'rejected'
//   searchQuery     — kata kunci pencarian nama file
//   isSelectionMode — aktifkan mode pilih banyak berkas
//   selectedIds     — array ID berkas yang dipilih
//   setSelectedIds  — fungsi untuk update pilihan
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { FileText, Loader2, Check, X, Maximize2, FileUp, Upload } from 'lucide-react';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export default function FileTable({ refreshKey, filterStatus, searchQuery, isSelectionMode, selectedIds, setSelectedIds }) {
  const [files, setFiles]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [loadingFileId, setLoadingFileId] = useState(null); // ID file yang sedang di-preview

  // State untuk modal preview berkas
  const [previewData, setPreviewData] = useState(null);
  // State untuk modal catatan revisi (supervisor_note)
  const [noteModal, setNoteModal]   = useState({ isOpen: false, note: '', fileName: '' });
  // State untuk modal upload ulang berkas yang ditolak
  const [reuploadFile, setReuploadFile] = useState(null);
  const [uploading, setUploading]       = useState(false);

  // State untuk chat obrolan revisi
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatFile, setActiveChatFile] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const chatScrollRef = useRef(null);

  // Ambil daftar berkas dari Supabase dengan filter dan pencarian
  const fetchFiles = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('files')
        .select(`*, mitra (nama_mitra), supervisor_note`)
        .order('created_at', { ascending: false });

      // Terapkan filter status jika bukan 'all'
      if (filterStatus !== 'all') query = query.eq('status', filterStatus);
      // Terapkan pencarian nama file (case-insensitive)
      if (searchQuery) query = query.ilike('file_name', `%${searchQuery}%`);

      const { data, error } = await query;
      if (error) throw error;
      setFiles(data || []);
    } catch (err) {
      console.error("Gagal ambil data:", err.message);
    } finally {
      setLoading(false);
    }
  };

  // Refresh otomatis setiap kali filter, pencarian, atau refreshKey berubah
  useEffect(() => { fetchFiles(); }, [refreshKey, filterStatus, searchQuery]);

  // Subscribe Supabase Realtime — admin menerima pesan chat baru secara langsung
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

  // Efek scroll otomatis ke bawah saat ada pesan baru atau modal dibuka di sisi admin
  useEffect(() => {
    if (isChatOpen && chatScrollRef.current) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [activeChatFile?.supervisor_note, isChatOpen]);

  // Sinkronisasi activeChatFile dengan data files terbaru (menjamin realtime jika data di-fetch ulang)
  useEffect(() => {
    if (isChatOpen && activeChatFile && files.length > 0) {
      const current = files.find(f => f.id === activeChatFile.id);
      if (current && current.supervisor_note !== activeChatFile.supervisor_note) {
        setActiveChatFile(current);
      }
    }
  }, [files, isChatOpen, activeChatFile]);

  const handleApprove = async (id, fileName) => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    MySwal.fire({
      title: <span className="text-gray-800 dark:text-white font-black text-xl tracking-tight text-left block w-full">Setujui Berkas?</span>,
      html: <p className="text-left text-gray-600 dark:text-gray-400 font-medium">Kamu akan menyetujui berkas <span className="text-green-600 font-bold">{fileName}</span>. Lanjutkan?</p>,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'YA, SETUJUI',
      cancelButtonText: 'BATAL',
      customClass: {
        confirmButton: 'bg-green-600 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-green-700 ml-3',
        cancelButton: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-8 py-4 rounded-2xl font-bold uppercase text-xs tracking-widest',
        popup: 'rounded-[2.5rem] p-10 bg-white dark:bg-[#050E3C] border dark:border-white/10 shadow-2xl',
      },
      buttonsStyling: false,
      background: isDarkMode ? '#050E3C' : '#ffffff',
      backdrop: `rgba(5,14,60,0.5) backdrop-blur-sm`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        const { error } = await supabase
          .from('files')
          .update({ status: 'approved', supervisor_note: 'Dokumen telah disetujui.' })
          .eq('id', id);
        if (!error) {
          MySwal.fire({ title: 'BERHASIL', text: 'Berkas telah disetujui.', icon: 'success', background: isDarkMode ? '#050E3C' : '#ffffff', customClass: { popup: 'rounded-[2.5rem]' } });
          fetchFiles();
        }
      }
    });
  };

  // --- LOGIC REJECT ---
  const handleReject = async (id, fileName) => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    const { value: note } = await MySwal.fire({
      title: <span className="text-gray-800 dark:text-white font-black text-xl tracking-tight text-left block w-full">Tolak & Beri Catatan</span>,
      input: 'textarea',
      inputPlaceholder: 'Tulis alasan penolakan di sini...',
      inputAttributes: { 'aria-label': 'Tulis alasan penolakan di sini' },
      showCancelButton: true,
      confirmButtonText: 'TOLAK BERKAS',
      cancelButtonText: 'BATAL',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-[#b50000] ml-3',
        cancelButton: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-8 py-4 rounded-2xl font-bold uppercase text-xs tracking-widest',
        popup: 'rounded-[2.5rem] p-10 bg-white dark:bg-[#050E3C] border dark:border-white/10 shadow-2xl',
        input: 'rounded-2xl border-gray-200 dark:border-white/10 dark:bg-white/5 dark:text-white font-medium p-4 focus:ring-[#DC0000]/20'
      },
      buttonsStyling: false,
      background: isDarkMode ? '#050E3C' : '#ffffff',
      backdrop: `rgba(5,14,60,0.5) backdrop-blur-sm`,
      inputValidator: (value) => { if (!value) return 'Alasan penolakan wajib diisi!'; }
    });

    if (note) {
      const { error } = await supabase.from('files').update({ status: 'rejected', supervisor_note: note }).eq('id', id);
      if (!error) {
        MySwal.fire({ title: 'DITOLAK', text: 'Berkas telah dikembalikan untuk revisi.', icon: 'error', background: isDarkMode ? '#050E3C' : '#ffffff' });
        fetchFiles();
      }
    }
  };

  // --- LOGIC REUPLOAD ---
  const handleReupload = async (e) => {
    const file = e.target.files[0];
    if (!file || !reuploadFile) return;
    const isDarkMode = document.documentElement.classList.contains('dark');

    MySwal.fire({
      title: <span className="text-gray-800 dark:text-white font-black text-xl tracking-tight text-left block w-full">Konfirmasi Upload</span>,
      html: (
        <div className="text-left bg-gray-50 dark:bg-white/5 p-5 rounded-2xl border border-slate-100 dark:border-white/10 mt-4">
          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1">File Baru yang dipilih:</p>
          <p className="text-sm font-bold text-[#DC0000] break-all">{file.name}</p>
        </div>
      ),
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'YA, UPLOAD!',
      cancelButtonText: 'BATAL',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-[#b50000] ml-3',
        cancelButton: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-8 py-4 rounded-2xl font-bold uppercase text-xs tracking-widest',
        popup: 'rounded-[2.5rem] p-10 bg-white dark:bg-[#050E3C] border dark:border-white/10 shadow-2xl',
      },
      buttonsStyling: false,
      background: isDarkMode ? '#050E3C' : '#ffffff',
    }).then(async (result) => {
      if (result.isConfirmed) {
        setUploading(true);
        MySwal.fire({
          title: <Loader2 className="animate-spin text-[#DC0000] mx-auto" size={48} />,
          html: <p className="text-gray-600 dark:text-gray-400 font-medium">Memperbarui berkas...</p>,
          showConfirmButton: false,
          allowOutsideClick: false,
          background: isDarkMode ? '#050E3C' : '#ffffff',
          customClass: { popup: 'rounded-[2.5rem] p-10' },
        });
        try {
          const fileName = `${Date.now()}_${file.name}`;
          const { data: uploadData, error: uploadError } = await supabase.storage.from('supervisi-files').upload(fileName, file);
          if (uploadError) throw uploadError;
          const { error: updateError } = await supabase.from('files').update({ file_name: file.name, file_path: uploadData.path, status: 'pending', supervisor_note: null }).eq('id', reuploadFile.id);
          if (updateError) throw updateError;
          MySwal.fire({ title: 'SUKSES!', icon: 'success', background: isDarkMode ? '#050E3C' : '#ffffff' });
          setReuploadFile(null);
          fetchFiles();
        } catch (err) {
          MySwal.fire({ title: 'Gagal', text: err.message, icon: 'error' });
        } finally {
          setUploading(false);
        }
      } else { e.target.value = ""; }
    });
  };

  // Helper untuk parsing obrolan revisi dari JSON atau plain text
  const parseChat = (note) => {
    if (!note) return [];
    try {
      if (note.trim().startsWith('[')) {
        return JSON.parse(note);
      }
    } catch (e) {
      // Gagal parse, berarti plain text versi lama
    }
    return [{ sender: 'Supervisor', message: note, time: new Date().toISOString() }];
  };

  const handleOpenChat = (file) => {
    setActiveChatFile(file);
    setIsChatOpen(true);
  };

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || !activeChatFile) return;

    const currentChat = parseChat(activeChatFile.supervisor_note);
    const newMsg = {
      sender: 'Supervisor',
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
      MySwal.fire({ title: 'Gagal', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
    }
  };

  const handleOpenPreview = async (filePath, fileId) => {
    try {
      setLoadingFileId(fileId);
      const { data, error } = await supabase.storage.from('supervisi-files').createSignedUrl(filePath, 60);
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

  if (loading) return (
    <div className="flex justify-center items-center h-64 bg-white dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 transition-colors">
      <Loader2 className="animate-spin text-[#DC0000]" size={40} />
    </div>
  );

  return (
    <div className="space-y-4">
      {files.map((file) => (
        <div 
          key={file.id} 
          className={`bg-white dark:bg-white/5 rounded-xl p-4 border transition-colors ${
            selectedIds.includes(file.id) 
              ? 'border-[#DC0000]/50 ring-2 ring-[#DC0000]/15' 
              : 'border-slate-200/80 dark:border-white/10'
          }`}
        >
          {/* Selection mode checkbox */}
          {isSelectionMode && (
            <div className="mb-3 pb-2 border-b border-slate-100 dark:border-white/8">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={selectedIds.includes(file.id)} 
                  onChange={(e) => {
                    if (e.target.checked) setSelectedIds([...selectedIds, file.id]);
                    else setSelectedIds(selectedIds.filter(id => id !== file.id));
                  }} 
                  className="w-4 h-4 accent-[#DC0000] cursor-pointer rounded-lg" 
                />
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Pilih Berkas</span>
              </label>
            </div>
          )}

          {/* Icon dan Nama File */}
          <div className="flex items-start gap-3 mb-3">
            <div className="p-2.5 bg-[#DC0000]/10 dark:bg-[#DC0000]/15 text-[#DC0000] rounded-lg shrink-0">
              <FileText size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-[#050E3C] dark:text-slate-200 leading-tight mb-1.5 break-words text-sm">
                {file.file_name}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button 
                  onClick={() => handleOpenPreview(file.file_path, file.id)} 
                  className="text-[11px] text-[#DC0000] font-black hover:underline uppercase tracking-wider flex items-center gap-1"
                >
                  {loadingFileId === file.id ? <Loader2 size={12} className="animate-spin" /> : <Maximize2 size={12}/>}
                  LIHAT BERKAS
                </button>
                {file.status === 'rejected' && file.supervisor_note && (() => {
                  const isJsonChat = file.supervisor_note.trim().startsWith('[');
                  const chatHistory = parseChat(file.supervisor_note);
                  return (
                    <button 
                      onClick={() => handleOpenChat(file)} 
                      className={`text-[11px] font-black hover:underline uppercase tracking-wider flex items-center gap-1 ${
                        isJsonChat ? 'text-orange-500' : 'text-[#002455] dark:text-blue-400'
                      }`}
                    >
                      {isJsonChat ? `💬 DISKUSI REVISI (${chatHistory.length})` : '💬 TANYA / REVISI'}
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Info Mitra dan Status */}
          <div className="grid grid-cols-2 gap-3 mb-3 p-3 bg-gray-50 dark:bg-white/5 rounded-lg border border-gray-100 dark:border-white/8 items-center">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">MITRA</p>
              <p className="text-xs font-bold text-[#050E3C] dark:text-slate-300">
                {file.mitra?.nama_mitra || '-'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">STATUS</p>
              <span className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase ${
                file.status === 'approved' ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 
                file.status === 'rejected' ? 'bg-[#DC0000]/10 text-[#DC0000] dark:bg-[#DC0000]/20' : 
                'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
              }`}>
                {file.status}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-white/8">
            {file.status === 'pending' && (
              <div className="flex gap-2">
                <button 
                  onClick={() => handleApprove(file.id, file.file_name)} 
                  className="flex-1 py-2 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-lg font-black text-[11px] uppercase tracking-widest hover:bg-green-600 hover:text-white transition-all flex items-center justify-center gap-1.5"
                >
                  <Check size={14} strokeWidth={3} /> SETUJUI
                </button>
                <button 
                  onClick={() => handleReject(file.id, file.file_name)} 
                  className="flex-1 py-2 bg-[#DC0000]/8 dark:bg-[#DC0000]/15 text-[#DC0000] rounded-lg font-black text-[11px] uppercase tracking-widest hover:bg-[#DC0000] hover:text-white transition-all flex items-center justify-center gap-1.5"
                >
                  <X size={14} strokeWidth={3} /> TOLAK
                </button>
              </div>
            )}
            {/* Upload ulang hanya untuk user — admin tidak perlu aksi saat berkas ditolak */}
            {file.status === 'rejected' && (
              <div className="py-2 bg-slate-50 dark:bg-white/5 rounded-lg text-center">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
                  ✕ Dikembalikan untuk revisi
                </span>
              </div>
            )}
            {file.status === 'approved' && (
              <div className="py-2 bg-slate-50 dark:bg-white/5 rounded-lg text-center">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">
                  ✓ Telah Disetujui
                </span>
              </div>
            )}
          </div>
        </div>
      ))}

      {/* MODAL UPLOAD ULANG — z-[9999] agar di atas sidebar */}
      {reuploadFile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-md p-8 shadow-2xl border border-slate-200 dark:border-white/10 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black text-[#050E3C] dark:text-white">Ganti Berkas</h3>
              <button onClick={() => setReuploadFile(null)} className="text-slate-400 hover:text-[#DC0000] transition-colors p-1">
                <X size={22}/>
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-6 font-medium text-left">
              Berkas yang diperbarui:<br/>
              <span className="text-[#DC0000] font-bold break-words">{reuploadFile.file_name}</span>
            </p>
            <label className="group cursor-pointer block">
              <div className="border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl p-10 flex flex-col items-center justify-center hover:border-[#DC0000] hover:bg-[#DC0000]/5 transition-all">
                <Upload className="text-slate-300 group-hover:text-[#DC0000] mb-2 transition-colors" size={28} />
                <span className="text-xs font-black text-slate-400 group-hover:text-[#DC0000] uppercase tracking-widest text-center transition-colors">
                  Pilih Berkas Baru
                </span>
                <input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={handleReupload} disabled={uploading} />
              </div>
            </label>
          </div>
        </div>
      )}

      {/* MODAL PREVIEW BERKAS — z-[9999] agar di atas sidebar */}
      {previewData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-5xl h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-white/10 animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex justify-between items-center bg-slate-50/80 dark:bg-white/5 flex-shrink-0">
              <h4 className="font-black text-[#050E3C] dark:text-white uppercase tracking-widest text-sm flex items-center gap-2">
                <FileText className="text-[#DC0000]" size={17}/> Pratinjau Berkas
              </h4>
              <div className="flex gap-2">
                <a 
                  href={previewData.url} 
                  download 
                  className="px-4 py-2 bg-[#002455] text-white font-black text-xs rounded-xl hover:bg-[#001a3d] transition-all uppercase tracking-widest"
                >
                  DOWNLOAD BERKAS
                </a>
                <button 
                  onClick={() => setPreviewData(null)} 
                  className="px-5 py-2 bg-[#DC0000] text-white font-black text-xs rounded-xl hover:bg-[#b50000] transition-all uppercase tracking-widest"
                >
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

      {/* MODAL NOTE REVISI — z-[9999] agar di atas sidebar */}
      {noteModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-white/10 animate-in fade-in zoom-in duration-200 text-left">
            <div className="bg-[#002455] p-7 text-white relative">
              <div className="absolute -bottom-5 right-7 p-3.5 bg-white dark:bg-[#050E3C] rounded-xl shadow-lg text-[#002455] dark:text-blue-400">
                <FileText size={26} />
              </div>
              <h4 className="text-xl font-black tracking-tight">Catatan Revisi</h4>
            </div>
            <div className="p-7 pt-9">
              <div className="mb-5">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2">
                  Nama Berkas
                </label>
                <p className="text-sm font-bold text-[#050E3C] dark:text-slate-300 truncate bg-slate-50 dark:bg-white/5 p-3 rounded-xl border border-slate-100 dark:border-white/10">
                  {noteModal.fileName}
                </p>
              </div>
              <div className="mb-7">
                <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2">
                  Pesan Supervisor
                </label>
                <div className="bg-[#002455]/8 dark:bg-[#002455]/30 border border-[#002455]/15 dark:border-[#002455]/40 p-4 rounded-xl">
                  <p className="text-[#050E3C] dark:text-slate-300 font-medium leading-relaxed italic text-sm">
                    "{noteModal.note}"
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setNoteModal({ isOpen: false, note: '', fileName: '' })} 
                className="w-full py-3.5 bg-[#050E3C] dark:bg-[#002455] text-white font-black rounded-xl hover:bg-[#002455] transition-all uppercase text-xs tracking-widest"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL DISKUSI REVISI (CHAT) — SISI ADMIN */}
      {isChatOpen && activeChatFile && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-2xl w-full max-w-md h-[80vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200 dark:border-white/10 animate-in fade-in zoom-in duration-200 text-left">
            
            {/* Header chat */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex justify-between items-center bg-slate-50/80 dark:bg-white/5 flex-shrink-0">
              <div>
                <h4 className="font-black text-[#050E3C] dark:text-white uppercase tracking-widest text-xs flex items-center gap-1.5">
                  💬 Diskusi Revisi (Admin)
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
              {parseChat(activeChatFile.supervisor_note).map((chat, idx) => {
                const isSupervisor = chat.sender.toLowerCase().includes('supervisor') || chat.sender.toLowerCase().includes('admin');
                return (
                  <div key={idx} className={`flex flex-col ${isSupervisor ? 'items-end' : 'items-start'}`}>
                    <span className="text-[9px] text-gray-400 mb-1 font-semibold tracking-wide uppercase px-1">
                      {chat.sender}
                    </span>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs shadow-sm font-medium leading-relaxed ${
                      isSupervisor 
                        ? 'bg-[#DC0000] text-white rounded-tr-none'
                        : 'bg-white dark:bg-[#0a1a4e] text-gray-800 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-white/5'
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
                placeholder="Balas pesan revisi..."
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