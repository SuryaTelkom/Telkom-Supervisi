// ============================================================
// RoleGuard.jsx — Komponen proteksi halaman berdasarkan role
// Digunakan sebagai pembungkus (wrapper) route di App.jsx.
// Jika role pengguna tidak termasuk dalam allowedRoles,
// pengguna akan diarahkan ke halaman redirectTo.
//
// Cara pakai:
//   <RoleGuard allowedRoles={['admin']} redirectTo="/user-dashboard">
//     <HalamanAdmin />
//   </RoleGuard>
// ============================================================

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoleGuard({ children, allowedRoles = [], redirectTo = '/dashboard' }) {
  const { role, loading } = useAuth();

  // Tunggu sampai sesi selesai dimuat sebelum memutuskan akses
  if (loading) return null;

  // Tolak akses jika role tidak ada atau tidak termasuk yang diizinkan
  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  // Role valid — tampilkan halaman yang dilindungi
  return children;
}
