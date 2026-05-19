// ============================================================
// useRealtimeFiles.js — Custom hook untuk Supabase Realtime
// Mendengarkan perubahan pada tabel 'files' secara real-time
// menggunakan WebSocket dari Supabase.
//
// Events yang didengarkan:
//   INSERT — berkas baru diunggah oleh user
//   UPDATE — status berkas berubah (approve/reject/reupload)
//
// Cara aktifkan di Supabase:
//   Dashboard → Database → Replication → toggle tabel 'files' ON
//
// Cara pakai:
//   const { notifications, unreadCount, markAllRead, clearAll } = useRealtimeFiles();
// ============================================================

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useRealtimeFiles() {
  const [notifications, setNotifications] = useState([]); // Daftar notifikasi masuk
  const [unreadCount, setUnreadCount]     = useState(0);  // Jumlah belum dibaca

  const addNotification = useCallback((type, payload) => {
    const newNotif = {
      id:        Date.now(),           // ID unik berdasarkan timestamp
      type,                            // 'insert' | 'update'
      fileName:  payload.new?.file_name || 'Berkas baru',
      mitraId:   payload.new?.mitra_id,
      status:    payload.new?.status,
      createdAt: new Date(),
      read:      false,
    };

    setNotifications(prev => [newNotif, ...prev].slice(0, 50)); // Simpan max 50 notifikasi
    setUnreadCount(prev => prev + 1);

    // Tampilkan browser notification jika user memberi izin
    if (Notification.permission === 'granted') {
      const body = type === 'insert'
        ? `Berkas baru diunggah: ${newNotif.fileName}`
        : `Status berkas diperbarui: ${newNotif.fileName} → ${newNotif.status}`;

      new Notification('Telkom SV — Notifikasi', {
        body,
        icon: '/favicon.ico',
      });
    }
  }, []);

  useEffect(() => {
    // Minta izin browser notification saat pertama kali hook dipasang
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    // Subscribe ke channel Supabase Realtime untuk tabel 'files'
    const channel = supabase
      .channel('files-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'files' },
        (payload) => {
          // Ada berkas baru diunggah
          addNotification('insert', payload);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'files' },
        (payload) => {
          // =========================================================================
          // [PRESENTATION NOTE FOR PROGRAMMERS & TEAM]
          // Filter Keamanan & Spam Notifikasi Chat:
          // Agar database tidak kebanjiran notifikasi spam setiap kali ada chat baru,
          // kita membedakan antara "Update Chat" dengan "Perubahan Status Berkas".
          //
          // - Chat revisi baru ditandai dengan string format JSON array (dimulai '[').
          // - Kami mengabaikan update chat dari pusat notifikasi utama (agar tetap hening).
          // - Notifikasi HANYA dikirim jika status berubah menjadi:
          //   1. 'approved' (Berkas disetujui penuh oleh supervisor)
          //   2. 'pending' (Berkas dalam peninjauan / diajukan ulang)
          //   3. 'rejected' (Ditolak pertama kali dengan catatan non-chat)
          // =========================================================================
          const status = payload.new?.status;
          const note = payload.new?.supervisor_note?.trim() || '';
          const isChat = note.startsWith('[');

          const shouldNotify = status === 'approved' || status === 'pending' || (status === 'rejected' && !isChat);

          if (shouldNotify) {
            addNotification('update', payload);
          }
        }
      )
      .subscribe();

    // Bersihkan subscription saat komponen di-unmount agar tidak memory leak
    return () => {
      supabase.removeChannel(channel);
    };
  }, [addNotification]);

  // Tandai semua notifikasi sebagai sudah dibaca
  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  // Hapus semua notifikasi dari daftar
  const clearAll = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  return { notifications, unreadCount, markAllRead, clearAll };
}
