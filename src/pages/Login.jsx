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

  // Tampilan form login utama
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="max-w-md w-full">

        {/* Card form login */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-300 dark:border-gray-700 shadow-lg p-8">

          {/* Logo dan judul sistem */}
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-0.5 mb-4">
              <span className="text-xl font-bold text-gray-900 dark:text-white">TELKOM</span>
              <span className="text-xl font-bold text-red-600">SV</span>
            </div>
            <div className="h-px w-full bg-gray-300 dark:bg-gray-700 mb-4" />
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Internal Supervision System
            </p>
          </div>

          {/* Notifikasi error login */}
          {errorMsg && (
            <div className="flex items-center gap-2 bg-red-100 dark:bg-red-900/20 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold rounded-lg px-3 py-2 mb-5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">

            {/* Input email */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="email"
                  autoComplete="email"
                  className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-red-500 text-gray-900 dark:text-white text-sm"
                  placeholder="nama@telkom.co.id"
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Input password dengan toggle show/hide */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="w-full pl-9 pr-10 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-red-500 text-gray-900 dark:text-white text-sm"
                  placeholder="••••••••"
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {/* Tombol toggle tampil/sembunyikan password */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Tombol submit login */}
            <button
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg font-semibold uppercase text-xs tracking-wide flex items-center justify-center gap-2 transition-colors disabled:opacity-50 mt-6"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Tunggu...
                </>
              ) : 'Masuk'}
            </button>
          </form>
        </div>

        {/* Footer copyright */}
        <p className="mt-4 text-center text-xs font-semibold text-gray-500 dark:text-gray-400">
          © 2026 Telkom SV System
        </p>
      </div>
    </div>
  )
}
