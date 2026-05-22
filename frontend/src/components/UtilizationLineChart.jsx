import React, { useEffect, useState } from 'react';
import api from '../api';
import { FiTrendingUp } from 'react-icons/fi';

export default function UtilizationLineChart() {
  const [data, setData] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(false);

  const load = async (d = days) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/custom-views/utilization?days=${d}`);
      setData(data);
    } catch (e) {
      setData({ error: e.response?.data?.error || e.message });
    } finally { setLoading(false); }
  };
  useEffect(() => { load(days); /* eslint-disable-next-line */ }, [days]);

  const points = data?.points || [];
  const w = 720, h = 260, pad = 40;
  const xs = points.map((_, i) => pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1));
  const maxY = 100;
  const ys = points.map(p => h - pad - ((p.utilization_pct || 0) / maxY) * (h - pad * 2));
  const path = points.length
    ? xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${ys[i].toFixed(1)}`).join(' ')
    : '';

  return (
    <div className="bg-white rounded-2xl shadow p-5 border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <FiTrendingUp /> Equipment Utilization (Line Chart)
        </h3>
        <select value={days} onChange={e => setDays(parseInt(e.target.value))} className="border rounded px-2 py-1 text-sm">
          <option value={7}>7 days</option>
          <option value={14}>14 days</option>
          <option value={30}>30 days</option>
          <option value={60}>60 days</option>
        </select>
      </div>
      {loading && <p className="text-slate-500 text-sm">Loading…</p>}
      {data?.error && <p className="text-red-600 text-sm">{data.error}</p>}
      {points.length > 0 && (
        <>
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto">
            <rect x="0" y="0" width={w} height={h} fill="#f8fafc" />
            {[0, 25, 50, 75, 100].map(yv => {
              const y = h - pad - (yv / 100) * (h - pad * 2);
              return (
                <g key={yv}>
                  <line x1={pad} x2={w - pad} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3,3" />
                  <text x={4} y={y + 4} fontSize="10" fill="#64748b">{yv}%</text>
                </g>
              );
            })}
            <path d={path} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
            {xs.map((x, i) => (
              <circle key={i} cx={x} cy={ys[i]} r="3" fill="#4f46e5" />
            ))}
            <text x={pad} y={h - 6} fontSize="10" fill="#64748b">{points[0]?.date}</text>
            <text x={w - pad - 50} y={h - 6} fontSize="10" fill="#64748b">{points[points.length - 1]?.date}</text>
          </svg>
          <p className="text-xs text-slate-500 mt-2">
            Total equipment: <strong>{data.total_equipment}</strong> · Avg utilization: <strong>
              {(points.reduce((a, p) => a + p.utilization_pct, 0) / points.length).toFixed(1)}%
            </strong>
          </p>
        </>
      )}
    </div>
  );
}
