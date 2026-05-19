// ============================================================
// MitraPage.jsx — Halaman manajemen data mitra/instansi
// Admin dapat melihat, menambah, mengedit, dan menghapus
// data instansi mitra yang terdaftar di sistem.
// Data mitra digunakan sebagai referensi saat upload berkas.
// Hanya bisa diakses oleh pengguna dengan role 'admin'.
// ============================================================

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { supabase } from '../lib/supabase';
import { Plus, Edit3, Trash2, Search, Building2, Loader2, X, Check } from 'lucide-react';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export default function MitraPage() {
  const [mitra, setMitra]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // State modal tambah/edit
  const [modal, setModal]       = useState({ open: false, mode: 'add', item: null });
  const [inputName, setInputName] = useState('');
  const [saving, setSaving]     = useState(false);

  // Ambil semua data mitra dari Supabase, diurutkan alfabetis
  const fetchMitra = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('mitra')
      .select('*')
      .order('nama_mitra', { ascending: true });
    if (!error) setMitra(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchMitra(); }, []);

  // Filter data mitra berdasarkan kata kunci pencarian
  const filteredMitra = mitra.filter(m =>
    m.nama_mitra.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Buka modal tambah baru
  const openAdd  = () => { setInputName(''); setModal({ open: true, mode: 'add', item: null }); };
  // Buka modal edit dengan data mitra yang dipilih
  const openEdit = (item) => { setInputName(item.nama_mitra); setModal({ open: true, mode: 'edit', item }); };
  // Tutup modal dan reset form
  const closeModal = () => { setModal({ open: false, mode: 'add', item: null }); setInputName(''); };

  // Simpan data baru atau update data yang sudah ada ke Supabase
  const handleSave = async (e) => {
    e.preventDefault();
    const name = inputName.trim();
    if (!name) return;
    setSaving(true);
    try {
      if (modal.mode === 'add') {
        const { error } = await supabase.from('mitra').insert([{ nama_mitra: name }]);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('mitra').update({ nama_mitra: name }).eq('id', modal.item.id);
        if (error) throw error;
      }
      closeModal();
      fetchMitra(); // Refresh tabel setelah menyimpan
    } catch (err) {
      const isDark = document.documentElement.classList.contains('dark');
      MySwal.fire({ title: 'Gagal menyimpan', text: err.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } });
    } finally {
      setSaving(false);
    }
  };

  // Hapus data mitra setelah konfirmasi SweetAlert
  const handleDelete = async (item) => {
    const isDark = document.documentElement.classList.contains('dark');
    const result = await MySwal.fire({
      title: <span className="font-bold text-gray-900 dark:text-white text-lg">Hapus Instansi?</span>,
      html: <p className="text-sm text-gray-500 dark:text-gray-400">
        <span className="font-semibold text-gray-700 dark:text-gray-300">{item.nama_mitra}</span> akan dihapus permanen.
      </p>,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-6 py-2.5 rounded-lg font-semibold text-sm ml-2',
        cancelButton:  'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-6 py-2.5 rounded-lg font-semibold text-sm',
        popup: 'rounded-xl p-8 bg-white dark:bg-[#050E3C] border border-gray-200 dark:border-white/10',
      },
      buttonsStyling: false,
      background: isDark ? '#050E3C' : '#ffffff',
    });

    if (result.isConfirmed) {
      const { error } = await supabase.from('mitra').delete().eq('id', item.id);
      if (error) { MySwal.fire({ title: 'Gagal hapus', text: error.message, icon: 'error', background: isDark ? '#050E3C' : '#fff', buttonsStyling: false, confirmButtonText: 'Tutup', customClass: { popup: 'rounded-xl p-8', confirmButton: 'bg-gray-800 text-white px-5 py-2 rounded-lg text-sm font-medium' } }); return; }
      fetchMitra();
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#050E3C]">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="w-full max-w-[1600px] mx-auto px-6 py-8 pt-16 lg:pt-8">

          {/* Header halaman */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Daftar Mitra</h1>
              <p className="text-sm text-gray-400 mt-0.5">{mitra.length} instansi terdaftar</p>
            </div>
            {/* Tombol buka modal tambah instansi */}
            <button
              onClick={openAdd}
              className="self-start bg-[#050E3C] dark:bg-white dark:text-[#050E3C] text-white px-4 py-2 rounded-lg font-semibold text-sm flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Plus size={15} strokeWidth={2.5} />
              Tambah Instansi
            </button>
          </div>

          {/* Input pencarian nama mitra */}
          <div className="relative mb-6 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Cari nama instansi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg outline-none focus:ring-2 focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40 transition-all text-gray-900 dark:text-white placeholder:text-gray-400"
            />
          </div>

          {/* Tabel daftar mitra */}
          <div className="bg-white dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
            {loading ? (
              <div className="py-20 flex justify-center">
                <Loader2 className="animate-spin text-[#DC0000]" size={28} />
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-white/8">
                    <th className="px-6 py-4 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Nama Mitra</th>
                    <th className="px-6 py-4 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-4 text-right text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {filteredMitra.length > 0 ? filteredMitra.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-gray-100 dark:bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Building2 size={16} className="text-gray-500 dark:text-gray-400" />
                          </div>
                          <span className="font-medium text-gray-900 dark:text-white text-sm">{item.nama_mitra}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-gray-400 bg-gray-50 dark:bg-white/5 px-3 py-1 rounded border border-gray-100 dark:border-white/8">
                          {item.id}
                        </span>
                      </td>
                      {/* Tombol aksi muncul saat hover pada baris */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(item)}
                            className="p-2 text-gray-400 hover:text-[#050E3C] dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                            title="Edit"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-2 text-gray-400 hover:text-[#DC0000] rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="3" className="py-16 text-center text-sm text-gray-400">
                        {searchQuery ? `Tidak ada hasil untuk "${searchQuery}"` : 'Belum ada data mitra.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </main>

      {/* Modal tambah / edit instansi */}
      {modal.open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white dark:bg-[#050E3C] rounded-xl w-full max-w-sm border border-gray-200 dark:border-white/10 shadow-xl">

            {/* Header modal */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/8">
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                {modal.mode === 'add' ? 'Tambah Instansi' : 'Edit Nama Instansi'}
              </h3>
              <button
                onClick={closeModal}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form input nama instansi */}
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wider">
                  Nama Instansi / Mitra
                </label>
                <input
                  type="text"
                  value={inputName}
                  onChange={(e) => setInputName(e.target.value)}
                  placeholder="Contoh: PT. Mitratel"
                  autoFocus
                  required
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg outline-none focus:ring-2 focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40 text-gray-900 dark:text-white placeholder:text-gray-400 transition-all"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-white/10 rounded-lg hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || !inputName.trim()}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#050E3C] dark:bg-white dark:text-[#050E3C] rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
