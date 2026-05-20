// ============================================================
// swalHelpers.js — Utilitas Pembungkus SweetAlert2 Premium
// Standardisasi desain seluruh dialog alert, konfirmasi, dan input.
// Desain terpadu: responsif dark/light mode, rounded corners premium,
// efek backdrop blur, dan animasi transisi yang modern.
// ============================================================

import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

export const MySwal = withReactContent(Swal);

// Cek status dark mode aktif di dokumen
export const isDark = () => document.documentElement.classList.contains('dark');

// Konfigurasi dasar gaya SweetAlert2 premium terpadu
export const getSwalConfig = () => {
  const dark = isDark();
  return {
    background: dark ? '#050E3C' : '#ffffff',
    color: dark ? '#ffffff' : '#1f2937',
    buttonsStyling: false,
    backdrop: `rgba(5, 14, 60, 0.4) backdrop-blur-[6px]`,
    customClass: {
      popup: 'rounded-[2rem] p-8 border border-gray-200 dark:border-white/10 shadow-2xl transition-all duration-300 font-sans select-none',
      title: 'text-lg font-black text-gray-900 dark:text-white mb-2 tracking-tight block w-full text-center',
      htmlContainer: 'text-sm font-semibold text-gray-500 dark:text-gray-400 mb-6 text-center block w-full',
      confirmButton: 'bg-[#DC0000] text-white hover:bg-[#b50000] px-6 py-3 rounded-2xl font-bold uppercase text-[10px] tracking-wider transition-all duration-200 shadow-lg shadow-red-500/10 active:scale-[0.98] mr-3 outline-none',
      cancelButton: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700 px-6 py-3 rounded-2xl font-bold uppercase text-[10px] tracking-wider transition-all duration-200 active:scale-[0.98] outline-none',
      denyButton: 'bg-amber-500 text-white hover:bg-amber-600 px-6 py-3 rounded-2xl font-bold uppercase text-[10px] tracking-wider transition-all duration-200 active:scale-[0.98] outline-none',
      input: 'rounded-2xl border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50 text-gray-900 dark:text-white font-semibold p-4 text-sm focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40 transition-all w-full mt-3'
    }
  };
};

// Helper pembungkus siap pakai
export const showAlert = {
  success: (title, text = '', timer = 2200) => {
    return MySwal.fire({
      ...getSwalConfig(),
      icon: 'success',
      title: title,
      text: text,
      showConfirmButton: false,
      timer: timer,
    });
  },
  error: (title, text = '') => {
    return MySwal.fire({
      ...getSwalConfig(),
      icon: 'error',
      title: title,
      text: text,
      confirmButtonText: 'TUTUP',
    });
  },
  info: (title, text = '') => {
    return MySwal.fire({
      ...getSwalConfig(),
      icon: 'info',
      title: title,
      text: text,
      confirmButtonText: 'TUTUP',
    });
  },
  warning: (title, text = '') => {
    return MySwal.fire({
      ...getSwalConfig(),
      icon: 'warning',
      title: title,
      text: text,
      confirmButtonText: 'TUTUP',
    });
  },
  confirm: async (title, text = '', confirmText = 'YA, LANJUTKAN', cancelText = 'BATAL') => {
    const result = await MySwal.fire({
      ...getSwalConfig(),
      icon: 'warning',
      title: title,
      text: text,
      showCancelButton: true,
      confirmButtonText: confirmText,
      cancelButtonText: cancelText,
    });
    return result.isConfirmed;
  }
};
