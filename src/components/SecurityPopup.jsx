// ============================================================
// SecurityPopup.jsx — Pop-up peringatan keamanan siber
// Tampil otomatis satu kali setelah login berhasil (admin & user).
// Berisi 2 slide: tips keamanan siber + waspada malware.
// Fitur: auto-slide, swipe mobile, progress bar 5 detik,
// tombol X / Tutup, dan auto-close setelah 5 detik.
// Menggunakan sessionStorage agar hanya muncul sekali per sesi.
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, ShieldAlert, AlertTriangle } from 'lucide-react';

const SLIDES = [
  {
    id: 1,
    badge: 'Keamanan Siber',
    title: (
      <>
        Tips keamanan agar terhindar dari{' '}
        <span className="bg-yellow-400 text-[#050E3C] px-2 rounded-sm">kejahatan siber</span>
      </>
    ),
    icon: ShieldAlert,
    iconColor: '#10b981',
    accent: '#3b82f6',
    items: [
      'Jangan instal aplikasi atau membuka link dari sumber tidak resmi',
      'Perbarui software secara rutin',
      'Waspada saat gunakan WiFi gratis di tempat umum',
      'Perbarui password secara berkala',
      'Waspada pesan dan email yang mencurigakan',
      'Gunakan antivirus',
    ],
  },
  {
    id: 2,
    badge: 'Peringatan',
    title: (
      <>
        Waspada bahaya{' '}
        <span className="bg-yellow-400 text-[#050E3C] px-2 rounded-sm">MALWARE!</span>
      </>
    ),
    icon: AlertTriangle,
    iconColor: '#f59e0b',
    accent: '#DC0000',
    body: 'Pastikan perangkat Anda aman sebelum kembali bekerja.',
    tips: [
      'Scan file sebelum dibuka',
      'Jangan klik link mencurigakan di email',
      'Backup data secara rutin',
      'Laporkan segera jika ada aktivitas mencurigakan',
    ],
  },
];

const AUTO_CLOSE_MS = 5000;

export default function SecurityPopup({ onClose }) {
  const [slide, setSlide]     = useState(0);
  const [progress, setProgress] = useState(0);
  const startRef = useRef(Date.now());
  const rafRef   = useRef(null);

  const handleClose = () => {
    sessionStorage.setItem('security_popup_shown', '1');
    onClose();
  };

  // Progress bar & auto-close
  useEffect(() => {
    startRef.current = Date.now();

    const tick = () => {
      const elapsed = Date.now() - startRef.current;
      const pct = Math.min((elapsed / AUTO_CLOSE_MS) * 100, 100);
      setProgress(pct);

      // Auto-advance to slide 2 halfway
      if (elapsed >= AUTO_CLOSE_MS / 2 && slide === 0) {
        setSlide(1);
      }

      if (elapsed >= AUTO_CLOSE_MS) {
        handleClose();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);  // run once

  const goTo = (idx) => setSlide(Math.max(0, Math.min(SLIDES.length - 1, idx)));

  // Touch/swipe
  const touchStartX = useRef(null);
  const handleTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd   = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) goTo(slide + (diff > 0 ? 1 : -1));
    touchStartX.current = null;
  };

  const s = SLIDES[slide];
  const Icon = s.icon;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        className="relative w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Progress bar */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gray-100 z-10">
          <div
            className="h-full bg-[#DC0000] transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Close */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-black/10 hover:bg-black/20 text-gray-700 transition-colors"
        >
          <X size={16} />
        </button>

        {/* Slide content */}
        <div className="pt-6 px-6 pb-5">
          {/* Badge */}
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg" style={{ background: `${s.iconColor}20` }}>
              <Icon size={16} style={{ color: s.iconColor }} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
              {s.badge}
            </span>
          </div>

          {/* Title */}
          <h2 className="text-xl font-black text-gray-900 leading-snug mb-5">
            {s.title}
          </h2>

          {/* Slide 1 — checklist */}
          {s.items && (
            <ul className="space-y-2">
              {s.items.map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span
                    className="flex-shrink-0 mt-0.5 w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ background: '#10b98120' }}
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2.5 2.5L8 3" stroke="#10b981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                  <span className="text-sm text-gray-600 leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Slide 2 — malware warning */}
          {s.body && (
            <>
              <div className="bg-[#3b82f6] text-white rounded-xl px-5 py-4 mb-4">
                <p className="text-sm font-semibold italic text-center leading-relaxed">{s.body}</p>
              </div>
              <ul className="space-y-2">
                {s.tips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="flex-shrink-0 mt-0.5 w-5 h-5 rounded-full bg-yellow-100 flex items-center justify-center">
                      <AlertTriangle size={10} className="text-yellow-500" />
                    </span>
                    <span className="text-sm text-gray-600 leading-snug">{tip}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Footer — nav */}
        <div className="px-6 pb-5 flex items-center justify-between">
          {/* Dots */}
          <div className="flex gap-1.5">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === slide ? 'w-5 bg-[#DC0000]' : 'w-1.5 bg-gray-300'
                }`}
              />
            ))}
          </div>

          {/* Arrows */}
          <div className="flex gap-1">
            <button
              onClick={() => goTo(slide - 1)}
              disabled={slide === 0}
              className="p-1.5 rounded-lg bg-gray-100 text-gray-500 disabled:opacity-30 hover:bg-gray-200 transition-colors"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              onClick={() => goTo(slide + 1)}
              disabled={slide === SLIDES.length - 1}
              className="p-1.5 rounded-lg bg-gray-100 text-gray-500 disabled:opacity-30 hover:bg-gray-200 transition-colors"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Close text */}
          <button
            onClick={handleClose}
            className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors"
          >
            Tutup
          </button>
        </div>

        {/* Source credit */}
        <div className="border-t border-gray-100 px-6 py-2">
          <span className="text-[10px] text-gray-400">Sumber: Kominfo Tangsel / Diskominfo</span>
        </div>
      </div>
    </div>
  );
}
