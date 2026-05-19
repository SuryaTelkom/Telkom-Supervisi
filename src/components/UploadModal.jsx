// ============================================================
// UploadModal.jsx — Modal form upload berkas supervisi
// Digunakan oleh admin dan user untuk mengunggah dokumen.
// Validasi: tipe file (PDF/Word/Excel) dan ukuran max 100 MB.
// Alur: pilih mitra → pilih file → validasi → upload ke
// Supabase Storage → simpan metadata ke tabel 'files'.
// Props:
//   isOpen          — boolean tampil/sembunyikan modal
//   onClose         — fungsi menutup modal
//   onUploadSuccess — callback setelah upload berhasil (untuk refresh data)
// ============================================================

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, Loader2, Upload, Check, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export default function UploadModal({ isOpen, onClose, onUploadSuccess }) {
  const [file, setFile]                 = useState(null);       // File yang dipilih user
  const [mitraId, setMitraId]           = useState('');         // ID mitra tujuan upload
  const [mitraOptions, setMitraOptions] = useState([]);         // Daftar opsi mitra dari DB
  const [loading, setLoading]           = useState(false);      // Status proses upload
  const [fetchingMitra, setFetchingMitra] = useState(false);    // Status loading daftar mitra
  const [isSuccess, setIsSuccess]       = useState(false);      // Tampilkan layar sukses

  // Aturan validasi file yang diterima sistem
  const MAX_FILE_SIZE = 100 * 1024 * 1024; // Batas ukuran: 100 MB
  const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
  const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  useEffect(() => {
    if (isOpen) {
      const fetchMitra = async () => {
        setFetchingMitra(true);
        const { data, error } = await supabase
          .from('mitra')
          .select('id, nama_mitra')
          .order('nama_mitra', { ascending: true });
        if (!error) setMitraOptions(data || []);
        setFetchingMitra(false);
      };
      fetchMitra();
    } else {
      setFile(null);
      setMitraId('');
      setIsSuccess(false);
    }
  }, [isOpen]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    // 1. Validasi Ekstensi & MIME Type
    const fileExt = selectedFile.name.split('.').pop().toLowerCase();
    const isValidType = ALLOWED_MIME_TYPES.includes(selectedFile.type) || ALLOWED_EXTENSIONS.includes(fileExt);

    if (!isValidType) {
      MySwal.fire({
        title: <span className="text-gray-800 font-black tracking-tight uppercase">Format Ditolak</span>,
        html: <p className="text-sm font-medium text-gray-500 italic">Hanya PDF, Word, atau Excel yang diizinkan ya, Daf.</p>,
        icon: 'error',
        confirmButtonText: 'OKE SIAP',
        customClass: {
          confirmButton: 'bg-red-600 text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-red-200',
          popup: 'rounded-[2.5rem] p-10',
        },
        buttonsStyling: false
      });
      e.target.value = '';
      setFile(null);
      return;
    }

    // 2. Validasi Ukuran (100 MB)
    if (selectedFile.size > MAX_FILE_SIZE) {
      MySwal.fire({
        title: <span className="text-gray-800 font-black tracking-tight uppercase">File Kegedean!</span>,
        html: <p className="text-sm font-medium text-gray-500 italic">Maksimal upload 100 MB. File lu { (selectedFile.size / (1024 * 1024)).toFixed(2) } MB.</p>,
        icon: 'warning',
        confirmButtonText: 'SIAP, KECILIN DULU',
        customClass: {
          confirmButton: 'bg-amber-500 text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-amber-100',
          popup: 'rounded-[2.5rem] p-10',
        },
        buttonsStyling: false
      });
      e.target.value = '';
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !mitraId) return;

    setLoading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}-${Date.now()}.${fileExt}`;
      const filePath = `berkas/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('supervisi-files')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('files')
        .insert([{
          file_name: file.name,
          file_path: filePath,
          mitra_id: mitraId,
          status: 'pending',
      }]);

      if (dbError) throw dbError;

      setIsSuccess(true);
      setTimeout(() => {
        onUploadSuccess();
        onClose();
      }, 2000);

    } catch (err) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Gagal Upload', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-[200]">
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg p-8 shadow-lg border border-gray-200 dark:border-gray-700 animate-in fade-in zoom-in duration-300">
        
        {/* SUCCESS STATE */}
        {isSuccess && (
          <div className="absolute inset-0 bg-white dark:bg-gray-800 rounded-xl flex flex-col items-center justify-center z-[60]">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mb-4">
              <Check size={40} strokeWidth={3} />
            </div>
            <h4 className="text-2xl font-bold text-gray-900 dark:text-white">Berhasil!</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Menunggu supervisi admin</p>
          </div>
        )}

        {/* HEADER */}
        <div className="flex justify-between items-center mb-8">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Berkas</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleUpload} className="space-y-6">
          {/* SELECT MITRA */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Pilih Mitra
            </label>
            <select 
              value={mitraId}
              onChange={(e) => setMitraId(e.target.value)}
              className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-red-500 text-gray-900 dark:text-white text-sm"
              required
            >
              <option value="">-- Pilih Mitra Kerja --</option>
              {fetchingMitra ? (
                <option disabled>Loading...</option>
              ) : (
                mitraOptions.map((m) => (
                  <option key={m.id} value={m.id}>{m.nama_mitra}</option>
                ))
              )}
            </select>
          </div>

          {/* INPUT FILE */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Dokumen
            </label>
            <div className="flex items-center gap-2">
              <label className={`flex-1 flex items-center gap-3 p-4 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${file ? 'border-green-500 bg-green-50 dark:bg-green-900/10' : 'border-gray-300 dark:border-gray-600 hover:border-red-500 bg-gray-50 dark:bg-gray-700'}`}>
                <input 
                  type="file" 
                  className="hidden" 
                  accept=".pdf, .doc, .docx, .xls, .xlsx" 
                  onChange={handleFileChange} 
                />
                <div className={`p-2 rounded transition-colors ${file ? 'bg-green-500 text-white' : 'bg-white dark:bg-gray-600 text-red-600'}`}>
                  <Upload size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-200 truncate">
                    {file ? file.name : "Pilih file"}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Max 100MB</p>
                </div>
              </label>

              {file && (
                <button type="button" onClick={() => setFile(null)} className="p-3 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors">
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !file || !mitraId}
            className="w-full py-3 rounded-lg font-semibold text-white transition-colors flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                Upload...
              </>
            ) : (
              <>
                <Check size={16} />
                Kirim Dokumen
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}