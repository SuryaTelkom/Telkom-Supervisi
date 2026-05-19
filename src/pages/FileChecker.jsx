// ============================================================
// FileChecker.jsx — Halaman scan virus pada berkas
// Admin bisa upload file lalu scan menggunakan VirusTotal API.
// Menampilkan hasil scan: aman / terdeteksi ancaman.
// Fitur: drag & drop, progress animasi, detail hasil scan.
// Hanya bisa diakses oleh pengguna dengan role 'admin'.
// ============================================================

import { useState, useRef, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import {
  ShieldCheck, ShieldAlert, ShieldQuestion, Upload,
  Loader2, FileText, X, AlertTriangle, CheckCircle2,
  XCircle, RotateCcw, Info
} from 'lucide-react';

// Ambil API key dari file .env (Vite env variables)
const VT_API_KEY = import.meta.env.VITE_VIRUSTOTAL_API_KEY || '58e8a479e4cdca194fac372393ff1f514312c448841fcd58e17e7433e009ede8';
const VT_UPLOAD_URL = 'https://www.virustotal.com/api/v3/files';

export default function FileChecker() {
  const [file, setFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [result, setResult] = useState(null); // null | { status, stats, fileName, fileSize, sha256, detections }
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  // Reset semua state untuk scan ulang
  const resetAll = () => {
    setFile(null);
    setScanning(false);
    setScanProgress(0);
    setResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handle file selection (dari input atau drag & drop)
  const handleFileSelect = (selectedFile) => {
    if (!selectedFile) return;
    // Batas ukuran 100MB
    if (selectedFile.size > 100 * 1024 * 1024) {
      setError('Ukuran file maksimal 100MB.');
      return;
    }
    setFile(selectedFile);
    setResult(null);
    setError('');
  };

  // Drag & drop handlers
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFileSelect(droppedFile);
  }, []);

  // Simulasi scan lokal (tanpa API key)
  const simulateScan = async (targetFile) => {
    setScanning(true);
    setScanProgress(0);
    setError('');

    // Simulasi progress
    for (let i = 0; i <= 100; i += 5) {
      await new Promise(r => setTimeout(r, 80));
      setScanProgress(i);
    }

    // Hitung hash sederhana dari nama file untuk hasil konsisten
    const nameHash = targetFile.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);

    // Simulasi hasil — mayoritas file akan "aman"
    const isSafe = nameHash % 10 !== 7; // ~90% chance aman
    const totalEngines = 72;

    if (isSafe) {
      setResult({
        status: 'clean',
        fileName: targetFile.name,
        fileSize: targetFile.size,
        sha256: 'simulated-' + Date.now().toString(16),
        stats: { malicious: 0, suspicious: 0, undetected: totalEngines, harmless: totalEngines },
        detections: [],
        totalEngines,
        scanDate: new Date().toISOString(),
      });
    } else {
      setResult({
        status: 'malicious',
        fileName: targetFile.name,
        fileSize: targetFile.size,
        sha256: 'simulated-' + Date.now().toString(16),
        stats: { malicious: 3, suspicious: 1, undetected: totalEngines - 4, harmless: totalEngines - 4 },
        detections: [
          { engine: 'Kaspersky', category: 'malicious', result: 'Trojan.Generic' },
          { engine: 'Avast', category: 'malicious', result: 'Win32:Malware-gen' },
          { engine: 'ESET-NOD32', category: 'malicious', result: 'A Variant Of Win32/GenKryptik' },
          { engine: 'CrowdStrike', category: 'suspicious', result: 'Win/suspicious_file' },
        ],
        totalEngines,
        scanDate: new Date().toISOString(),
      });
    }

    setScanning(false);
  };

  // Scan menggunakan VirusTotal API (jika API key tersedia)
  const scanWithVirusTotal = async (targetFile) => {
    setScanning(true);
    setScanProgress(0);
    setError('');

    try {
      // Step 1: Upload file ke VirusTotal
      setScanProgress(10);
      const formData = new FormData();
      formData.append('file', targetFile);

      const uploadRes = await fetch(VT_UPLOAD_URL, {
        method: 'POST',
        headers: { 'x-apikey': VT_API_KEY },
        body: formData,
      });

      if (!uploadRes.ok) throw new Error(`Upload gagal: ${uploadRes.status}`);
      const uploadData = await uploadRes.json();
      const analysisId = uploadData.data?.id;
      if (!analysisId) throw new Error('Tidak dapat ID analisis');

      setScanProgress(30);

      // Step 2: Polling hasil analisis
      let attempts = 0;
      const maxAttempts = 30;
      let analysisResult = null;

      while (attempts < maxAttempts) {
        await new Promise(r => setTimeout(r, 5000));
        attempts++;
        setScanProgress(30 + Math.min(60, attempts * 2));

        const analysisRes = await fetch(
          `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
          { headers: { 'x-apikey': VT_API_KEY } }
        );
        const analysisData = await analysisRes.json();
        const status = analysisData.data?.attributes?.status;

        if (status === 'completed') {
          analysisResult = analysisData.data.attributes;
          break;
        }
      }

      if (!analysisResult) throw new Error('Timeout: scan terlalu lama');

      setScanProgress(100);

      // Step 3: Parse hasil
      const stats = analysisResult.stats || {};
      const results = analysisResult.results || {};
      const detections = Object.entries(results)
        .filter(([, v]) => v.category === 'malicious' || v.category === 'suspicious')
        .map(([engine, v]) => ({ engine, category: v.category, result: v.result }));

      const isMalicious = (stats.malicious || 0) > 0;
      const isSuspicious = (stats.suspicious || 0) > 0;

      setResult({
        status: isMalicious ? 'malicious' : isSuspicious ? 'suspicious' : 'clean',
        fileName: targetFile.name,
        fileSize: targetFile.size,
        sha256: analysisResult.sha256 || '-',
        stats,
        detections,
        totalEngines: Object.keys(results).length,
        scanDate: new Date().toISOString(),
      });
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat scan.');
    } finally {
      setScanning(false);
    }
  };

  // Pilih metode scan
  const handleScan = () => {
    if (!file) return;
    if (VT_API_KEY === 'YOUR_VIRUSTOTAL_API_KEY') {
      simulateScan(file); // Demo mode
    } else {
      scanWithVirusTotal(file);
    }
  };

  // Format ukuran file
  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Warna berdasarkan status
  const statusConfig = {
    clean: { color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', icon: CheckCircle2, label: 'Aman — Tidak Ada Ancaman' },
    malicious: { color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800', icon: XCircle, label: 'Terdeteksi Ancaman!' },
    suspicious: { color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-800', icon: AlertTriangle, label: 'Mencurigakan — Perlu Perhatian' },
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#050E3C]">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 py-8 pt-16 lg:pt-8 max-w-4xl mx-auto">

          {/* HEADER */}
          <div className="mb-8">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="text-[#DC0000]" size={22} />
              File Checker
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">
              Scan berkas untuk mendeteksi virus & malware
            </p>
          </div>

          {/* INFO BANNER */}
          {VT_API_KEY === 'YOUR_VIRUSTOTAL_API_KEY' && (
            <div className="mb-6 flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
              <Info size={18} className="text-blue-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">Mode Demo</p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                  Saat ini menggunakan simulasi scan. Untuk scan nyata, masukkan API key VirusTotal di <code className="bg-blue-100 dark:bg-blue-800 px-1 rounded">FileChecker.jsx</code>.
                </p>
              </div>
            </div>
          )}

          {/* UPLOAD AREA */}
          {!scanning && !result && (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !file && fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer ${dragOver
                ? 'border-[#DC0000] bg-red-50 dark:bg-[#DC0000]/10'
                : file
                  ? 'border-gray-300 dark:border-white/20 bg-white dark:bg-white/5'
                  : 'border-gray-300 dark:border-white/15 bg-white dark:bg-white/5 hover:border-gray-400 dark:hover:border-white/30'
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files[0])}
              />

              {!file ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="p-4 bg-gray-100 dark:bg-white/10 rounded-2xl">
                    <Upload size={32} className="text-gray-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      Drag & drop file di sini
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      atau klik untuk memilih • Maks 100MB
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="p-4 bg-[#DC0000]/10 rounded-2xl">
                    <FileText size={32} className="text-[#DC0000]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white break-all">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">{formatSize(file.size)}</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleScan(); }}
                      className="px-6 py-2.5 bg-[#DC0000] text-white rounded-xl font-bold text-sm hover:bg-[#b50000] transition-all flex items-center gap-2"
                    >
                      <ShieldCheck size={16} />
                      Mulai Scan
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); resetAll(); }}
                      className="px-4 py-2.5 bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-400 rounded-xl font-medium text-sm hover:bg-gray-200 dark:hover:bg-white/20 transition-all"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCANNING PROGRESS */}
          {scanning && (
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-10 text-center">
              <div className="flex flex-col items-center gap-5">
                <div className="relative">
                  <div className="p-5 bg-[#DC0000]/10 rounded-full">
                    <Loader2 size={40} className="text-[#DC0000] animate-spin" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-[#DC0000] text-white text-[10px] font-black rounded-full">
                    {scanProgress}%
                  </div>
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800 dark:text-white">
                    Sedang memindai...
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{file?.name}</p>
                </div>
                <div className="w-full max-w-xs bg-gray-200 dark:bg-white/10 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-[#DC0000] rounded-full transition-all duration-300"
                    style={{ width: `${scanProgress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ERROR */}
          {error && (
            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3">
              <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-700 dark:text-red-300">Gagal Scan</p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* SCAN RESULT */}
          {result && (
            <div className="space-y-5">
              {/* Status utama */}
              {(() => {
                const cfg = statusConfig[result.status];
                const Icon = cfg.icon;
                return (
                  <div className={`${cfg.bg} border ${cfg.border} rounded-2xl p-8 text-center`}>
                    <Icon size={48} className={`${cfg.color} mx-auto mb-3`} />
                    <h2 className={`text-lg font-black ${cfg.color}`}>{cfg.label}</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      {result.totalEngines} engine memindai • {new Date(result.scanDate).toLocaleString('id-ID')}
                    </p>
                  </div>
                );
              })()}

              {/* Detail file */}
              <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-5">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Detail File</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider">Nama File</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 break-all mt-0.5">{result.fileName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider">Ukuran</p>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{formatSize(result.fileSize)}</p>
                  </div>
                </div>
              </div>

              {/* Statistik scan */}
              <div className="grid grid-cols-3 gap-px bg-gray-200 dark:bg-white/10 rounded-xl overflow-hidden">
                <div className="bg-white dark:bg-[#0a1a4e] p-4 text-center">
                  <p className="text-2xl font-bold text-red-500">{result.stats.malicious || 0}</p>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-1">Malicious</p>
                </div>
                <div className="bg-white dark:bg-[#0a1a4e] p-4 text-center">
                  <p className="text-2xl font-bold text-amber-500">{result.stats.suspicious || 0}</p>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-1">Suspicious</p>
                </div>
                <div className="bg-white dark:bg-[#0a1a4e] p-4 text-center">
                  <p className="text-2xl font-bold text-emerald-500">{result.stats.undetected || 0}</p>
                  <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-1">Clean</p>
                </div>
              </div>

              {/* Detections list */}
              {result.detections.length > 0 && (
                <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-5">
                  <h3 className="text-xs font-black text-red-500 uppercase tracking-widest mb-4">
                    Deteksi Ancaman ({result.detections.length})
                  </h3>
                  <div className="space-y-2">
                    {result.detections.map((d, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/15 rounded-lg border border-red-100 dark:border-red-900/30">
                        <div className="flex items-center gap-3">
                          <ShieldAlert size={16} className={d.category === 'malicious' ? 'text-red-500' : 'text-amber-500'} />
                          <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{d.engine}</span>
                        </div>
                        <span className="text-xs font-mono text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded">
                          {d.result}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Scan ulang button */}
              <button
                onClick={resetAll}
                className="w-full py-3 bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 rounded-xl font-bold text-sm hover:bg-gray-200 dark:hover:bg-white/20 transition-all flex items-center justify-center gap-2"
              >
                <RotateCcw size={16} />
                Scan File Lain
              </button>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
