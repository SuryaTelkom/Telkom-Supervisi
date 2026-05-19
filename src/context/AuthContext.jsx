// ============================================================
// AuthContext.jsx — Manajemen sesi dan role pengguna
// Menyimpan data login (session) dan peran pengguna (role)
// secara global agar bisa diakses dari komponen manapun.
// Role diambil dari user_metadata Supabase saat login.
// ============================================================

import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

// Membuat context kosong sebagai wadah data autentikasi
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);  // Data sesi login dari Supabase
  const [role, setRole]       = useState(null);  // Role pengguna: 'admin' atau 'user'
  const [loading, setLoading] = useState(true);  // Status loading saat pertama kali cek sesi

  // Fungsi untuk mengambil role dari metadata user Supabase
  // Jika tidak ada role di metadata, default ke 'user'
  const extractRole = (session) => {
    if (!session) return null;
    return session.user?.user_metadata?.role || 'user';
  };

  useEffect(() => {
    // Ambil sesi yang mungkin sudah tersimpan di browser (refresh page)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setRole(extractRole(session));
      setLoading(false);
    });

    // Listener otomatis: update state setiap kali status login berubah
    // (login, logout, token refresh, dsb.)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setRole(extractRole(session));
    });

    // Bersihkan listener saat komponen di-unmount agar tidak memory leak
    return () => subscription.unsubscribe();
  }, []);

  // Helper boolean untuk pengecekan role yang lebih mudah
  const isAdmin = role === 'admin';
  const isUser  = role === 'user';

  // Sediakan data ke seluruh komponen yang ada di dalam AuthProvider
  return (
    <AuthContext.Provider value={{ session, role, isAdmin, isUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — cara mudah mengambil data autentikasi di komponen mana saja
// Contoh pakai: const { session, isAdmin } = useAuth();
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
