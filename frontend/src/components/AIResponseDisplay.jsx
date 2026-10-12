import React from 'react';
import NativeAIReport from './NativeAIReport';
import { FiCpu, FiLoader } from 'react-icons/fi';

export default function AIResponseDisplay({ response, loading, type }) {
  if (loading) {
    return (
      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-8 mt-6">
        <div className="flex items-center justify-center gap-3">
          <FiLoader className="animate-spin text-indigo-600" size={24} />
          <span className="text-indigo-700 font-medium">AI is analyzing...</span>
        </div>
        <div className="mt-4 flex justify-center">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    );
  }

  if (response === null || response === undefined) return null;

  const typeLabels = {
    'price-optimization': 'Price Optimization Analysis',
    'equipment-matching': 'Equipment Matching Results',
    'demand-forecast': 'Demand Forecast Report',
    'maintenance-predictor': 'Maintenance Prediction',
    'contract-generator': 'Generated Contract',
    'chatbot': 'AI Assistant Response',
    'fraud-detection': 'Fraud Detection Report',
    'market-analysis': 'Market Analysis Report',
    'equipment-valuation': 'Equipment Valuation',
    'review-analyzer': 'Review Analysis',
    'inventory-optimizer': 'Inventory Optimization',
    'route-planner': 'Route Plan',
    'risk-assessment': 'Risk Assessment Report',
    'description-generator': 'Generated Description',
    'insurance-advisor': 'Insurance Advisory',
    'fleet-analytics': 'Fleet Analytics Report',
    'insurance-claim-assist': 'Insurance Claim Draft',
    'dynamic-seasonal-pricing': 'Seasonal Pricing Analysis',
    'agentic-marketplace-search': 'Marketplace Search Analysis',
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg mt-6 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
            <FiCpu className="text-white" size={20} />
          </div>
          <div>
            <h3 className="text-white font-semibold">{typeLabels[type] || 'AI Analysis'}</h3>
            <p className="text-indigo-200 text-xs">Powered by AI • Generated just now</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 ai-response prose prose-indigo max-w-none">
        <NativeAIReport response={response} title={typeLabels[type] || 'AI Analysis'} compact />
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-6 py-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 flex items-center gap-1">
          <FiCpu size={12} />
          AI-generated analysis — review recommendations before taking action
        </p>
      </div>
    </div>
  );
}
