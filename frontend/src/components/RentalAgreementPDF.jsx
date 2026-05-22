import React, { useState } from 'react';
import api from '../api';
import { FiFileText, FiDownload, FiPrinter } from 'react-icons/fi';

export default function RentalAgreementPDF() {
  const [form, setForm] = useState({
    rentalId: '1', renter: 'Demo Renter', equipment: 'CAT 320 Excavator',
    start: new Date().toISOString().slice(0, 10),
    end: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    total: '3150',
  });
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchDoc = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(form).toString();
      const r = await api.get(`/custom-views/rental-agreement?${params}`, { responseType: 'text', transformResponse: [d => d] });
      setText(typeof r.data === 'string' ? r.data : JSON.stringify(r.data));
    } catch (e) {
      setText(`Error: ${e.response?.data?.error || e.message}`);
    } finally { setLoading(false); }
  };

  const downloadTxt = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `rental-agreement-${form.rentalId}.txt`;
    a.click();
  };

  const printNow = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<pre style="font-family:monospace;font-size:11px;white-space:pre-wrap;">${text.replace(/[<&>]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</pre>`);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div className="bg-white rounded-2xl shadow p-5 border border-slate-200">
      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
        <FiFileText /> Rental Agreement (Printable PDF)
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3 text-sm">
        {Object.keys(form).map(k => (
          <div key={k}>
            <label className="block text-xs text-slate-500 mb-1 capitalize">{k}</label>
            <input
              value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })}
              className="w-full border border-slate-300 rounded px-2 py-1.5"
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2 mb-3">
        <button onClick={fetchDoc} disabled={loading}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm disabled:opacity-50">
          {loading ? 'Generating…' : 'Generate Agreement'}
        </button>
        {text && (
          <>
            <button onClick={downloadTxt} className="px-3 py-2 bg-slate-700 text-white rounded-lg text-sm flex items-center gap-1">
              <FiDownload /> Download
            </button>
            <button onClick={printNow} className="px-3 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm flex items-center gap-1">
              <FiPrinter /> Print / Save PDF
            </button>
          </>
        )}
      </div>
      {text && (
        <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs overflow-auto max-h-96 whitespace-pre-wrap font-mono">
          {text}
        </pre>
      )}
    </div>
  );
}
