import React, { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { FiCpu, FiSearch, FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const insightTypes = [
  '', 'price-optimization', 'equipment-matching', 'demand-forecast',
  'maintenance-predictor', 'fraud-detection', 'trust-score',
  'maintenance-scheduler', 'bundle-suggest',
];

export default function AIInsights() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [insightType, setInsightType] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, insightType]);

  const loadInsights = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 20 };
      if (insightType) params.insight_type = insightType;
      const { data } = await api.get('/ai/insights', { params });
      setItems(data.data || []);
      setPagination(data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      toast.error('Failed to load AI insights');
    } finally {
      setLoading(false);
    }
  };

  const renderPreview = (row) => {
    if (row.result_json) {
      const txt = JSON.stringify(row.result_json);
      return txt.length > 240 ? txt.substring(0, 240) + '…' : txt;
    }
    if (row.result_text) {
      return row.result_text.length > 240 ? row.result_text.substring(0, 240) + '…' : row.result_text;
    }
    return 'No content';
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center">
          <FiCpu className="text-white" size={24} />
        </div>
        <div>
          <h1 className="text-3xl font-bold">AI Insights History</h1>
          <p className="text-gray-500">{pagination.total} persisted AI results</p>
        </div>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <select
          value={insightType}
          onChange={(e) => { setInsightType(e.target.value); setPage(1); }}
          className="px-4 py-2.5 border border-gray-200 rounded-xl bg-white"
        >
          {insightTypes.map(t => (
            <option key={t} value={t}>{t || 'All Types'}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-gray-500">No insights yet. Run any AI feature to populate this list.</p>
      ) : (
        <div className="space-y-3">
          {items.map((row) => (
            <div
              key={row.id}
              onClick={() => setSelected(row)}
              className="bg-white rounded-xl border border-gray-100 p-4 cursor-pointer hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex gap-2 items-center">
                  <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs font-semibold">
                    {row.insight_type}
                  </span>
                  {row.entity_type && (
                    <span className="text-xs text-gray-500">
                      {row.entity_type}{row.entity_id ? ` #${row.entity_id}` : ''}
                    </span>
                  )}
                </div>
                <span className="text-xs text-gray-500">
                  {new Date(row.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-gray-700">{renderPreview(row)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-200 rounded-xl disabled:opacity-50"
        >
          <FiChevronLeft /> Previous
        </button>
        <span className="text-sm text-gray-600">
          Page {pagination.page} of {pagination.totalPages}
        </span>
        <button
          onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
          disabled={page >= pagination.totalPages}
          className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-200 rounded-xl disabled:opacity-50"
        >
          Next <FiChevronRight />
        </button>
      </div>

      {selected && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold">{selected.insight_type}</h3>
                <p className="text-xs text-gray-500">
                  {new Date(selected.created_at).toLocaleString()}
                  {selected.entity_type && ` · ${selected.entity_type}`}
                  {selected.entity_id && ` #${selected.entity_id}`}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-700">
                <FiX size={20} />
              </button>
            </div>
            <div className="text-xs text-gray-500 mb-4">
              Model: {selected.model_used}
            </div>
            {selected.result_json ? (
              <pre className="whitespace-pre-wrap break-words bg-gray-50 p-4 rounded-lg text-sm">
                {JSON.stringify(selected.result_json, null, 2)}
              </pre>
            ) : (
              <pre className="whitespace-pre-wrap break-words bg-gray-50 p-4 rounded-lg text-sm">
                {selected.result_text}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
