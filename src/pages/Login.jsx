// ============================================================
// Login.jsx — Halaman autentikasi pengguna
// Menangani proses login menggunakan Supabase Auth.
// Setelah berhasil login, pengguna diarahkan ke /dashboard.
// Latar belakang halaman ini selalu putih (tidak mengikuti dark mode).
// ============================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Eye, EyeOff, Lock, Mail, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

export default function Login() {
  const [email, setEmail]               = useState('')
  const [password, setPassword]         = useState('')
  const [showPassword, setShowPassword] = useState(false)  // Toggle visibilitas password
  const [loading, setLoading]           = useState(false)  // Status proses login
  const [success, setSuccess]           = useState(false)  // Tampilkan layar sukses
  const [errorMsg, setErrorMsg]         = useState('')     // Pesan error dari Supabase
  const navigate = useNavigate()

  // Kirim kredensial ke Supabase Auth untuk diverifikasi
  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      // Tampilkan pesan error jika login gagal
      setErrorMsg(error.message)
      setLoading(false)
    } else {
      // Login berhasil — tampilkan layar sukses lalu redirect ke dashboard
      setLoading(false)
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 2000)
    }
  }

  // Layar transisi setelah login berhasil (tampil 2 detik sebelum redirect)
  if (success) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-300 dark:border-gray-700 shadow-lg p-8 flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center justify-center mb-4">
            <CheckCircle2 className="w-7 h-7 text-green-600 dark:text-green-400" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Login Berhasil!</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Sabar ya, lagi loading dashboard...</p>
          <Loader2 className="animate-spin text-green-600" size={24} />
        </div>
      </div>
    )
  }

  // Tampilan form login utama dengan layout split-pane premium untuk monitor besar (e.g. 23 inch)
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050E3C] flex lg:flex-row flex-col">
      
      {/* PANEL KIRI: Presentasi Brand & Keunggulan Sistem (Hanya muncul di desktop/layar lebar) */}
      <div className="hidden lg:flex lg:w-7/12 bg-gradient-to-br from-[#050E3C] via-[#091a4e] to-[#DC0000] p-16 flex-col justify-between relative overflow-hidden select-none">
        {/* Dekorasi Orb Ambient Latar Belakang */}
        <div className="absolute top-[-20%] left-[-20%] w-[600px] h-[600px] rounded-full bg-red-600/10 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-blue-500/15 blur-[100px] pointer-events-none" />

        {/* Header Panel Kiri */}
        <div className="z-10">
          <div className="inline-flex items-center gap-1.5 px-4 py-2 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10 text-white font-extrabold text-xs tracking-wider uppercase">
            <span>TELKOM</span>
            <span className="text-red-400">SV</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-1" />
            <span className="text-[9px] font-medium text-emerald-400 normal-case tracking-normal">Online</span>
          </div>
        </div>

        {/* Hero Copywriting */}
        <div className="z-10 max-w-lg my-auto space-y-6">
          <h1 className="text-4xl lg:text-5xl font-black text-white leading-tight tracking-tight">
            Sistem Supervisi <br />
            Dokumen Mitra <span className="text-red-500 font-extrabold text-5xl">Telkom</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed font-medium">
            Platform internal terintegrasi untuk verifikasi berkas kontrak, laporan kerja mitra, dan jaminan keamanan data secara real-time dan transparan.
          </p>

          {/* Bullet points keunggulan */}
          <div className="space-y-4 pt-6 border-t border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0 text-xs">🛡️</div>
              <p className="text-xs font-bold text-slate-200">Local Cryptographic File Checker (SHA-256)</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0 text-xs">⚡</div>
              <p className="text-xs font-bold text-slate-200">WebSocket Real-Time Notification & Discussion</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0 text-xs">📂</div>
              <p className="text-xs font-bold text-slate-200">Organized Multi-tenant Mitra Archive Management</p>
            </div>
          </div>
        </div>

        {/* Footer Panel Kiri */}
        <div className="z-10 flex items-center justify-between text-xs text-slate-400 font-medium">
          <p>© 2026 PT. Telkom Indonesia (Persero) Tbk.</p>
          <div className="flex gap-4">
            <span className="hover:text-white transition-colors cursor-pointer">Security Policy</span>
            <span className="hover:text-white transition-colors cursor-pointer">Helpdesk</span>
          </div>
        </div>
      </div>

      {/* PANEL KANAN: Form Autentikasi (Responsif dan dinamis mengisi ruang sisa) */}
      <div className="w-full lg:w-5/12 flex flex-col justify-center items-center p-6 sm:p-12 md:p-16 relative">
        <div className="max-w-md w-full">
          
          {/* Card form login */}
          <div className="bg-white dark:bg-[#0a1a4e] rounded-3xl border border-gray-200 dark:border-white/10 shadow-2xl p-8 sm:p-10 transition-all duration-300">
            
            {/* Logo dan judul sistem */}
            <div className="mb-8 text-center">
              <div className="inline-flex items-center gap-0.5 mb-2 lg:hidden">
                <span className="text-xl font-bold text-gray-900 dark:text-white">TELKOM</span>
                <span className="text-xl font-bold text-red-600">SV</span>
              </div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Selamat Datang</h2>
              <p className="text-xs font-semibold text-gray-400 mt-1 uppercase tracking-widest">
                Internal Supervision System
              </p>
            </div>

            {/* Notifikasi error login */}
            {errorMsg && (
              <div className="flex items-center gap-2.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 text-xs font-bold rounded-2xl px-4 py-3 mb-5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Input email */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="email"
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40 text-gray-900 dark:text-white text-sm font-semibold transition-all"
                    placeholder="nama@telkom.co.id"
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Input password dengan toggle show/hide */}
              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="w-full pl-10 pr-10 py-3 bg-gray-50 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-[#DC0000]/20 focus:border-[#DC0000]/40 text-gray-900 dark:text-white text-sm font-semibold transition-all"
                    placeholder="••••••••"
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  {/* Tombol toggle tampil/sembunyikan password */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Tombol submit login */}
              <button
                disabled={loading}
                className="w-full bg-[#DC0000] hover:bg-[#b50000] text-white py-3 rounded-2xl font-extrabold uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg shadow-red-500/10 active:scale-[0.98] disabled:opacity-50 mt-6"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={14} />
                    <span>Memproses Autentikasi...</span>
                  </>
                ) : 'MASUK KE DASHBOARD'}
              </button>
            </form>
          </div>

          {/* Footer copyright */}
          <p className="mt-8 text-center text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
            © 2026 Telkom SV System
          </p>
        </div>
      </div>

    </div>
  )
}
}
