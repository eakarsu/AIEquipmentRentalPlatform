import React, { useEffect, useState } from 'react';
import api from '../api';
import { FiGrid } from 'react-icons/fi';

const COLORS = ['#dcfce7', '#fecaca', '#fde68a']; // 0 avail, 1 booked, 2 maint
const LABELS = ['Available', 'Booked', 'Maintenance'];

export default function AvailabilityHeatmap() {
  const [data, setData] = useState(null);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(false);

  const load = async (d = days) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/custom-views/availability-heatmap?days=${d}`);
      setData(data);
    } catch (e) {
      setData({ error: e.response?.data?.error || e.message });
    } finally { setLoading(false); }
  };
  useEffect(() => { load(days); /* eslint-disable-next-line */ }, [days]);

  return (
    <div className="bg-white rounded-2xl shadow p-5 border border-slate-200">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <FiGrid /> Availability Calendar Heatmap (Item × Day)
        </h3>
        <select value={days} onChange={e => setDays(parseInt(e.target.value))} className="border rounded px-2 py-1 text-sm">
          <option value={7}>7 days</option>
          <option value={14}>14 days</option>
          <option value={21}>21 days</option>
          <option value={30}>30 days</option>
        </select>
      </div>
      {loading && <p className="text-slate-500 text-sm">Loading…</p>}
      {data?.error && <p className="text-red-600 text-sm">{data.error}</p>}
      {data?.items && (
        <div className="overflow-x-auto">
          <table className="text-xs border-collapse">
            <thead>
              <tr>
                <th className="text-left p-1 sticky left-0 bg-white">Equipment</th>
                {data.days.map((d, i) => (
                  <th key={d} className="p-1 text-center font-normal text-slate-500" title={d}>
                    {d.slice(-2)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, ri) => (
                <tr key={item.id}>
                  <td className="p-1 pr-3 sticky left-0 bg-white whitespace-nowrap max-w-[180px] truncate" title={item.name}>
                    {item.name}
                  </td>
                  {data.matrix[ri].map((v, ci) => (
                    <td key={ci} className="p-0">
                      <div
                        title={`${item.name} · ${data.days[ci]} · ${LABELS[v]}`}
                        style={{ background: COLORS[v] }}
                        className="w-6 h-6 border border-white rounded-sm"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-4 mt-3 text-xs">
            {LABELS.map((l, i) => (
              <div key={l} className="flex items-center gap-1">
                <span className="inline-block w-4 h-4 rounded-sm" style={{ background: COLORS[i] }} />
                <span>{l}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
