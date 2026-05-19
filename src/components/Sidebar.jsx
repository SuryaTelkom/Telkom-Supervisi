// ============================================================
// Sidebar.jsx — Navigasi utama aplikasi (kiri layar)
// Menangani: navigasi antar halaman, toggle dark/light mode,
// konfirmasi logout, tampilan berbeda antara admin dan user,
// serta drawer menu untuk tampilan mobile (hamburger).
// ============================================================

import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, LogOut, HardDrive,
  BarChart3, Sun, Moon, Menu, X, ShieldCheck, UserCircle2, ScanSearch
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export default function Sidebar() {
  const location = useLocation();
  const navigate  = useNavigate();
  const { role }  = useAuth();
  const isAdmin   = role === 'admin';
  const activePage = location.pathname; // Path aktif untuk highlight menu

  // State dark mode — baca dari localStorage, fallback ke preferensi sistem
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // State drawer mobile — false = tertutup, true = terbuka
  const [isOpen, setIsOpen] = useState(false);

  // Terapkan/hapus class 'dark' ke <html> setiap kali isDark berubah
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Tutup drawer otomatis saat user berpindah halaman (mobile)
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Tutup drawer otomatis saat layar diperlebar ke ukuran desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setIsOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Kunci scroll body saat drawer mobile terbuka agar halaman tidak ikut scroll
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Proses logout dengan konfirmasi SweetAlert
  const handleLogout = async () => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    MySwal.fire({
      title: <span className="text-gray-800 dark:text-white font-black text-xl tracking-tight">Yakin ingin keluar?</span>,
      html: <p className="text-gray-500 dark:text-gray-400 font-medium text-center text-sm">Sesi kamu akan berakhir, Daf. Sampai jumpa lagi!</p>,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'YA, KELUAR',
      cancelButtonText: 'BATAL',
      customClass: {
        confirmButton: 'bg-[#DC0000] text-white px-7 py-3 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-[#b50000] transition-all shadow-lg shadow-red-100 dark:shadow-none ml-3',
        cancelButton: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-7 py-3 rounded-xl font-bold uppercase text-xs tracking-widest transition-all',
        popup: 'rounded-2xl p-8 bg-white dark:bg-[#050E3C] border border-slate-200 dark:border-white/10 shadow-2xl',
      },
      buttonsStyling: false,
      background: isDarkMode ? '#050E3C' : '#ffffff',
      backdrop: `rgba(5,14,60,0.5) backdrop-blur-sm`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        // Hapus flag popup keamanan agar muncul lagi di login berikutnya
        sessionStorage.removeItem('security_popup_shown');
        await supabase.auth.signOut();
        navigate('/login');
      }
    });
  };

  // Menu navigasi admin — akses ke seluruh fitur
  const adminNavItems = [
    { key: '/dashboard', label: 'Dashboard',     icon: LayoutDashboard },
    { key: '/mitra',     label: 'Daftar Mitra',  icon: Users },
    { key: '/storage',   label: 'Storage',        icon: HardDrive },
    { key: '/statistik', label: 'Work Statistik', icon: BarChart3 },
    { key: '/file-checker', label: 'File Checker', icon: ScanSearch },
  ];

  // Menu navigasi user biasa — akses terbatas
  const userNavItems = [
    { key: '/user-dashboard', label: 'Dashboard',     icon: LayoutDashboard },
    { key: '/statistik',      label: 'Work Statistik', icon: BarChart3 },
    { key: '/file-checker',   label: 'File Checker',    icon: ScanSearch },
  ];

  // Pilih menu berdasarkan role yang sedang login
  const navItems = isAdmin ? adminNavItems : userNavItems;

  // Komponen isi sidebar (dipakai ulang untuk desktop dan mobile)
  const SidebarContent = () => (
    <div className="flex flex-col h-full">

      {/* Logo aplikasi + tombol tutup (mobile only) */}
      <div className="px-6 pt-6 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold flex items-center gap-1">
            <span className="text-gray-900 dark:text-white">TELKOM</span>
            <span className="text-red-600">SV</span>
          </h1>
          <div className="h-0.5 w-5 bg-red-600 mt-1 rounded-full" />
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <X size={20} />
        </button>
      </div>

      {/* Badge role — menampilkan apakah pengguna adalah admin atau user */}
      <div className="px-3 mb-3">
        <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-gray-100 dark:bg-gray-700/60">
          {isAdmin
            ? <ShieldCheck size={18} className="text-red-500 shrink-0" />
            : <UserCircle2 size={18} className="text-blue-400 shrink-0" />
          }
          <div>
            <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500">Role</p>
            <p className="text-xs font-black uppercase text-gray-900 dark:text-white">{role || 'user'}</p>
          </div>
        </div>
      </div>

      {/* Daftar menu navigasi — highlight otomatis pada halaman aktif */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          // Aktif jika path sama persis atau dimulai dengan key menu
          const isActive = activePage === item.key || activePage.startsWith(`${item.key}/`);
          return (
            <Link
              key={item.key}
              to={item.key}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-colors ${
                isActive
                  ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Icon size={18} />
              <span className="text-xs uppercase tracking-wide">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer sidebar: toggle tema dan tombol keluar */}
      <div className="px-3 pb-4 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-1">
        {/* Toggle dark/light mode */}
        <button
          onClick={() => setIsDark(!isDark)}
          className="flex items-center gap-3 px-3 py-2.5 w-full text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-sm"
        >
          <div className="p-1 bg-gray-100 dark:bg-gray-700 rounded">
            {isDark ? <Sun size={14} className="text-yellow-500" /> : <Moon size={14} />}
          </div>
          <span className="text-xs uppercase tracking-wide">
            {isDark ? 'Light' : 'Dark'}
          </span>
        </button>

        {/* Tombol logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 w-full text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors text-sm"
        >
          <LogOut size={16} />
          <span className="text-xs uppercase tracking-wide">Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Tombol hamburger — hanya tampil di mobile */}
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-md text-gray-900 dark:text-white transition-colors hover:bg-gray-50 dark:hover:bg-gray-700"
        aria-label="Buka menu"
      >
        <Menu size={20} />
      </button>

      {/* Overlay gelap di belakang drawer mobile saat terbuka */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/30"
        />
      )}

      {/* Sidebar desktop — selalu terlihat, posisi sticky di kiri */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 bg-white dark:bg-gray-800 h-screen border-r border-gray-200 dark:border-gray-700 sticky top-0 z-10 flex-col">
        <SidebarContent />
      </aside>

      {/* Sidebar mobile — drawer yang geser dari kiri */}
      <aside
        className={`lg:hidden fixed top-0 left-0 h-full w-72 z-50 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-lg flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
