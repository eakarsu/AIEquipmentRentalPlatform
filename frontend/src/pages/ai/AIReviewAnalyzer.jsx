import NativeAIControls from "../../components/NativeAIControls";
import useNativeAIRequest from "../../components/useNativeAIRequest";
import React, { useState } from 'react';
import api from '../../api';
import toast from 'react-hot-toast';
import AIResponseDisplay from '../../components/AIResponseDisplay';
import { FiThumbsUp } from 'react-icons/fi';

export default function AIReviewAnalyzer() {
  const nativeAIRequest = useNativeAIRequest();

  const [reviews, setReviews] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true);
    try { const { data } = await nativeAIRequest.run((signal) => api.post('/ai/review-analyzer', { reviews }, { signal })); setResult(data); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); } finally { setLoading(false); }
  };

  return (
    <NativeAIControls busy={nativeAIRequest.busy} onCancel={nativeAIRequest.cancel} context="Equipment Rental Platform"><div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl flex items-center justify-center"><FiThumbsUp className="text-white" size={24} /></div>
        <div><h1 className="text-2xl font-bold">AI Review Analyzer</h1><p className="text-gray-500">Analyze customer reviews for insights</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Additional Reviews (optional - existing reviews will be included automatically)</label>
            <textarea data-ai-field="reviews" value={reviews} onChange={e => setReviews(e.target.value)} rows={4} className="w-full px-3 py-2 border rounded-lg" placeholder="Paste additional reviews here or leave blank to analyze existing platform reviews..." />
          </div>
          <button type="submit" disabled={loading} className="px-6 py-3 bg-gradient-to-r from-pink-500 to-pink-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50">{loading ? 'Analyzing...' : 'Analyze Reviews'}</button>
        </form>
      </div>
      <AIResponseDisplay response={result?.analysis} loading={loading} type="review-analyzer" />
    </div></NativeAIControls>
  );
}
