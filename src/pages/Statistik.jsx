// ============================================================
// Statistik.jsx — Halaman Work Statistik
// Menampilkan ringkasan data berkas dalam bentuk visual:
//   - Summary row (total, approved, pending, rejected)
//   - Bar chart perbandingan status berkas
//   - Area chart tren aktivitas per bulan
//   - Tabel riwayat aktivitas terbaru (ActivityLog)
// Bisa diakses oleh admin maupun user biasa.
// ============================================================

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { supabase } from '../lib/supabase';
import ActivityLog from '../components/ActivityLog';
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';

export default function Statistik() {
  const [counts, setCounts] = useState({ approved: 0, pending: 0, rejected: 0 });
  const [dataStats, setDataStats] = useState([]);

  const total = counts.approved + counts.pending + counts.rejected;

  const trendData = [
    { name: 'Jan', total: 4 },
    { name: 'Feb', total: 7 },
    { name: 'Mar', total: 5 },
    { name: 'Apr', total: total },
  ];

  useEffect(() => {
    async function fetchStats() {
      const { data } = await supabase.from('files').select('status');
      if (data) {
        const c = data.reduce(
          (acc, f) => { acc[f.status] = (acc[f.status] || 0) + 1; return acc; },
          { approved: 0, pending: 0, rejected: 0 }
        );
        setCounts(c);
        setDataStats([
          { name: 'Approved', total: c.approved, fill: '#10b981' },
          { name: 'Pending',  total: c.pending,  fill: '#f59e0b' },
          { name: 'Rejected', total: c.rejected, fill: '#DC0000' },
        ]);
      }
    }
    fetchStats();
  }, []);

  const statRows = [
    { label: 'Approved', value: counts.approved, color: '#10b981' },
    { label: 'Pending',  value: counts.pending,  color: '#f59e0b' },
    { label: 'Rejected', value: counts.rejected, color: '#DC0000' },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#050E3C]">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="w-full max-w-[1600px] mx-auto px-6 py-8 pt-16 lg:pt-8">

          {/* HEADER */}
          <div className="mb-8">
            <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
              Work Statistik
            </h1>
            <p className="text-sm text-gray-400 mt-0.5">Ringkasan status berkas supervisi</p>
          </div>

          {/* SUMMARY ROW */}
          <div className="grid grid-cols-4 gap-px bg-gray-200 dark:bg-white/10 rounded-xl overflow-hidden mb-8">
            <div className="bg-white dark:bg-[#0a1a4e] px-5 py-5">
              <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{total}</p>
              <p className="text-xs text-gray-400 mt-1 uppercase tracking-wide">Total</p>
            </div>
            {statRows.map((s) => (
              <div key={s.label} className="bg-white dark:bg-[#0a1a4e] px-5 py-5">
                <p className="text-2xl font-bold tabular-nums" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs text-gray-400 mt-1 uppercase tracking-wide">{s.label}</p>
              </div>
            ))}
          </div>

          {/* BAR CHART */}
          <div className="bg-white dark:bg-[#0a1a4e] rounded-xl border border-gray-100 dark:border-white/8 p-6 mb-4">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-5">
              Performance Overview
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataStats} barCategoryGap="50%" barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                    width={28}
                  />
                  <Tooltip
                    cursor={{ fill: '#f3f4f6' }}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      background: '#fff',
                      color: '#111',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                    {dataStats.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* TREND CHART */}
          <div className="bg-white dark:bg-[#0a1a4e] rounded-xl border border-gray-100 dark:border-white/8 p-6 mb-4">
            <div className="flex items-center justify-between mb-5">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                Activity Trend
              </p>
              <span className="text-[10px] text-gray-400 uppercase tracking-wider">Jan – Apr</span>
            </div>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#DC0000" stopOpacity={0.1} />
                      <stop offset="95%" stopColor="#DC0000" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} width={28} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      background: '#fff',
                      color: '#111',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#DC0000"
                    strokeWidth={1.5}
                    fill="url(#trendGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ACTIVITY LOG */}
          <ActivityLog limit={15} />

        </div>
      </main>
    </div>
  );
}
