import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiDollarSign, FiTarget, FiTrendingUp, FiTool, FiFile, FiMessageSquare, FiShield,
  FiBarChart2, FiTag, FiThumbsUp, FiPackage, FiMap, FiAlertTriangle, FiEdit, FiUmbrella, FiCpu, FiSearch } from 'react-icons/fi';

const features = [
  { path: '/ai/price-optimization', label: 'Price Optimization', icon: FiDollarSign, desc: 'AI-powered pricing recommendations based on market analysis', color: 'from-green-500 to-emerald-600' },
  { path: '/ai/equipment-matching', label: 'Equipment Matching', icon: FiTarget, desc: 'Match customers with perfect equipment for their projects', color: 'from-blue-500 to-blue-600' },
  { path: '/ai/demand-forecast', label: 'Demand Forecast', icon: FiTrendingUp, desc: 'Predict rental demand and market trends', color: 'from-purple-500 to-purple-600' },
  { path: '/ai/maintenance-predictor', label: 'Maintenance Predictor', icon: FiTool, desc: 'Predict maintenance needs and prevent breakdowns', color: 'from-orange-500 to-orange-600' },
  { path: '/ai/contract-generator', label: 'Contract Generator', icon: FiFile, desc: 'Generate professional rental contracts instantly', color: 'from-teal-500 to-teal-600' },
  { path: '/ai/chatbot', label: 'AI Chatbot', icon: FiMessageSquare, desc: 'Intelligent customer support assistant', color: 'from-indigo-500 to-indigo-600' },
  { path: '/ai/fraud-detection', label: 'Fraud Detection', icon: FiShield, desc: 'Detect suspicious rental transactions', color: 'from-red-500 to-red-600' },
  { path: '/ai/market-analysis', label: 'Market Analysis', icon: FiBarChart2, desc: 'Comprehensive equipment rental market insights', color: 'from-cyan-500 to-cyan-600' },
  { path: '/ai/equipment-valuation', label: 'Equipment Valuation', icon: FiTag, desc: 'AI-powered equipment value estimation', color: 'from-amber-500 to-amber-600' },
  { path: '/ai/review-analyzer', label: 'Review Analyzer', icon: FiThumbsUp, desc: 'Analyze customer reviews for insights', color: 'from-pink-500 to-pink-600' },
  { path: '/ai/inventory-optimizer', label: 'Inventory Optimizer', icon: FiPackage, desc: 'Optimize equipment inventory levels', color: 'from-violet-500 to-violet-600' },
  { path: '/ai/route-planner', label: 'Route Planner', icon: FiMap, desc: 'Plan optimal delivery routes', color: 'from-lime-500 to-lime-600' },
  { path: '/ai/risk-assessment', label: 'Risk Assessment', icon: FiAlertTriangle, desc: 'Assess rental transaction risks', color: 'from-rose-500 to-rose-600' },
  { path: '/ai/description-generator', label: 'Description Generator', icon: FiEdit, desc: 'Generate compelling equipment listings', color: 'from-sky-500 to-sky-600' },
  { path: '/ai/insurance-advisor', label: 'Insurance Advisor', icon: FiUmbrella, desc: 'AI insurance recommendations for rentals', color: 'from-fuchsia-500 to-fuchsia-600' },
  { path: '/ai/fleet-analytics', label: 'Fleet Analytics', icon: FiBarChart2, desc: 'Utilization trends and idle-time analytics', color: 'from-cyan-500 to-cyan-600' },
  { path: '/ai/insurance-claim-assist', label: 'Insurance Claim Assist', icon: FiFile, desc: 'Generate structured claim narrative from damage reports', color: 'from-fuchsia-500 to-fuchsia-600' },
  { path: '/ai/dynamic-seasonal-pricing', label: 'Dynamic Seasonal Pricing', icon: FiTrendingUp, desc: 'Demand-aware seasonal price multipliers', color: 'from-emerald-500 to-emerald-600' },
  { path: '/ai/agentic-marketplace-search', label: 'Agentic Marketplace Search', icon: FiSearch, desc: 'Ranked picks plus negotiation strategy from a free-text need', color: 'from-indigo-500 to-indigo-600' },
];

export default function AICenter() {
  const navigate = useNavigate();

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center">
            <FiCpu className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-bold">AI Center</h1>
            <p className="text-gray-500">19 AI-powered features at your fingertips</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f) => (
          <div
            key={f.path}
            onClick={() => navigate(f.path)}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 cursor-pointer hover:shadow-lg hover:-translate-y-1 transition-all group"
          >
            <div className={`w-12 h-12 bg-gradient-to-br ${f.color} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              <f.icon className="text-white" size={22} />
            </div>
            <h3 className="font-bold text-lg mb-1">{f.label}</h3>
            <p className="text-gray-500 text-sm">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
