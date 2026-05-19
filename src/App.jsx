// ============================================================
// App.jsx — Root aplikasi Telkom SV
// Mengatur routing utama dan pembungkus AuthProvider.
// Semua halaman didefinisikan di sini beserta proteksi aksesnya.
// ============================================================

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import RoleGuard from './components/RoleGuard';

// Import semua halaman aplikasi
import Login        from './pages/Login';
import Dashboard    from './pages/Dashboard';      // Khusus admin
import MitraPage    from './pages/MitraPage';      // Khusus admin
import Storage      from './pages/Storage';        // Khusus admin
import Statistik    from './pages/Statistik';      // Admin & user
import UserDashboard from './pages/UserDashboard'; // Khusus user
import FileChecker  from './pages/FileChecker';    // Khusus admin

// AppRoutes dipisah dari App agar bisa menggunakan hook useAuth
// (hook hanya bisa dipakai di dalam AuthProvider)
function AppRoutes() {
  const { session, isAdmin, loading } = useAuth();

  // Tampilkan layar loading selama sesi pengguna sedang diperiksa
  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#F9FAFB] dark:bg-[#030712]">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="h-12 w-12 bg-red-600 rounded-2xl" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-400">
            Loading Telkom SV...
          </p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Halaman login — redirect ke dashboard jika sudah login */}
      <Route
        path="/login"
        element={!session
          ? <Login />
          : <Navigate to={isAdmin ? '/dashboard' : '/user-dashboard'} replace />
        }
      />

      {/* Dashboard utama — hanya bisa diakses role admin */}
      <Route
        path="/dashboard"
        element={
          session
            ? <RoleGuard allowedRoles={['admin']} redirectTo="/user-dashboard"><Dashboard /></RoleGuard>
            : <Navigate to="/login" replace />
        }
      />

      {/* Halaman manajemen mitra — hanya admin */}
      <Route
        path="/mitra"
        element={
          session
            ? <RoleGuard allowedRoles={['admin']} redirectTo="/user-dashboard"><MitraPage /></RoleGuard>
            : <Navigate to="/login" replace />
        }
      />

      {/* Halaman storage berkas — hanya admin */}
      <Route
        path="/storage"
        element={
          session
            ? <RoleGuard allowedRoles={['admin']} redirectTo="/user-dashboard"><Storage /></RoleGuard>
            : <Navigate to="/login" replace />
        }
      />

      {/* Halaman statistik — bisa diakses admin dan user */}
      <Route
        path="/statistik"
        element={
          session
            ? <RoleGuard allowedRoles={['admin', 'user']} redirectTo="/login"><Statistik /></RoleGuard>
            : <Navigate to="/login" replace />
        }
      />

      {/* Halaman file checker — hanya admin */}
      <Route
        path="/file-checker"
        element={
          session
            ? <RoleGuard allowedRoles={['admin']} redirectTo="/user-dashboard"><FileChecker /></RoleGuard>
            : <Navigate to="/login" replace />
        }
      />

      {/* Dashboard khusus user biasa */}
      <Route
        path="/user-dashboard"
        element={
          session
            ? <RoleGuard allowedRoles={['user', 'admin']} redirectTo="/login"><UserDashboard /></RoleGuard>
            : <Navigate to="/login" replace />
        }
      />

      {/* Catch-all: redirect ke halaman yang sesuai role, atau ke login jika belum login */}
      <Route
        path="/"
        element={
          !session
            ? <Navigate to="/login" replace />
            : <Navigate to={isAdmin ? '/dashboard' : '/user-dashboard'} replace />
        }
      />
      <Route
        path="*"
        element={
          !session
            ? <Navigate to="/login" replace />
            : <Navigate to={isAdmin ? '/dashboard' : '/user-dashboard'} replace />
        }
      />
    </Routes>
  );
}

// Komponen root — membungkus seluruh app dengan AuthProvider dan Router
export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
