import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  LogOut,
  HardDrive,
  BarChart3,
  Sun,
  Moon,
  Menu,
  X,
  Shield,
  UserCircle2
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const activePage = location.pathname;
  const { isAdmin, role } = useAuth();

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [isOpen, setIsOpen] = useState(false);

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

  useEffect(() => { setIsOpen(false); }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => { if (window.innerWidth >= 1024) setIsOpen(false); };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const handleLogout = async () => {
    const isDarkMode = document.documentElement.classList.contains('dark');
    MySwal.fire({
      title: <span className="text-gray-800 dark:text-white font-black text-xl tracking-tight">Yakin ingin keluar?</span>,
      html: <p className="text-gray-500 dark:text-gray-400 font-medium text-center text-sm">Sesi kamu akan berakhir. Sampai jumpa!</p>,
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
        await supabase.auth.signOut();
        navigate('/login');
      }
    });
  };

  // ── Nav items berdasarkan role ──
  const adminNavItems = [
    { key: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: '/mitra', label: 'Daftar Mitra', icon: Users },
    { key: '/storage', label: 'Storage', icon: HardDrive },
    { key: '/statistik', label: 'Work Statistik', icon: BarChart3 },
  ];

  // Konten sidebar (dipakai ulang di desktop & mobile drawer)
  const SidebarContent = () => (
    <div className="flex flex-col h-full">

      {/* LOGO AREA */}
      <div className="px-7 pt-8 pb-6 flex items-center justify-between">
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

      {/* ROLE BADGE */}
      <div className="mx-4 mb-4 px-4 py-2.5 rounded-xl border flex items-center gap-2.5 
        bg-slate-50 dark:bg-white/5 border-slate-200/80 dark:border-white/10">
        {isAdmin
          ? <Shield size={15} className="text-[#DC0000] shrink-0" />
          : <UserCircle2 size={15} className="text-slate-400 shrink-0" />
        }
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Role Aktif</p>
          <p className={`text-[11px] font-black uppercase tracking-wider ${isAdmin ? 'text-[#DC0000]' : 'text-slate-600 dark:text-slate-300'}`}>
            {isAdmin ? 'Administrator' : 'User'}
          </p>
        </div>
      </div>

      {/* NAV */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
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

      {/* FOOTER */}
      <div className="px-3 pb-4 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-1">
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
      {/* ── HAMBURGER BUTTON — hanya tampil di mobile ── */}
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-md text-gray-900 dark:text-white transition-colors hover:bg-gray-50 dark:hover:bg-gray-700"
        aria-label="Buka menu"
      >
        <Menu size={20} />
      </button>

      {/* OVERLAY */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/30"
        />
      )}

      {/* ── SIDEBAR DESKTOP (always visible, lg ke atas) ── */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 bg-white dark:bg-[#050E3C]/80 backdrop-blur-sm h-screen border-r border-slate-100 dark:border-white/8 sticky top-0 z-10 transition-colors duration-300 flex-col">
        <SidebarContent />
      </aside>

      {/* ── SIDEBAR MOBILE DRAWER (slide in dari kiri) ── */}
      <aside
        className={`lg:hidden fixed top-0 left-0 h-full w-72 z-50 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-lg flex flex-col transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* ── SPACER agar konten utama tidak ketimpa hamburger button di mobile ── */}
      <div className="lg:hidden w-0 h-0" />
    </>
  );
}