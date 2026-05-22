import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiHome, FiTruck, FiFileText, FiStar, FiCpu, FiLogOut, FiMenu, FiChevronDown, FiChevronRight,
  FiDollarSign, FiTarget, FiTrendingUp, FiTool, FiFile, FiMessageSquare, FiShield,
  FiBarChart2, FiTag, FiThumbsUp, FiPackage, FiMap, FiAlertTriangle, FiEdit, FiUmbrella, FiArchive,
  FiMapPin, FiAlertOctagon, FiUserCheck, FiLayers } from 'react-icons/fi';

const aiFeatures = [
  { path: '/ai/price-optimization', label: 'Price Optimization', icon: FiDollarSign },
  { path: '/ai/equipment-matching', label: 'Equipment Matching', icon: FiTarget },
  { path: '/ai/demand-forecast', label: 'Demand Forecast', icon: FiTrendingUp },
  { path: '/ai/maintenance-predictor', label: 'Maintenance Predictor', icon: FiTool },
  { path: '/ai/contract-generator', label: 'Contract Generator', icon: FiFile },
  { path: '/ai/chatbot', label: 'AI Chatbot', icon: FiMessageSquare },
  { path: '/ai/fraud-detection', label: 'Fraud Detection', icon: FiShield },
  { path: '/ai/market-analysis', label: 'Market Analysis', icon: FiBarChart2 },
  { path: '/ai/equipment-valuation', label: 'Equipment Valuation', icon: FiTag },
  { path: '/ai/review-analyzer', label: 'Review Analyzer', icon: FiThumbsUp },
  { path: '/ai/inventory-optimizer', label: 'Inventory Optimizer', icon: FiPackage },
  { path: '/ai/route-planner', label: 'Route Planner', icon: FiMap },
  { path: '/ai/risk-assessment', label: 'Risk Assessment', icon: FiAlertTriangle },
  { path: '/ai/description-generator', label: 'Description Generator', icon: FiEdit },
  { path: '/ai/insurance-advisor', label: 'Insurance Advisor', icon: FiUmbrella },
];

export default function Sidebar({ user, onLogout, isOpen, onToggle }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [aiExpanded, setAiExpanded] = useState(location.pathname.startsWith('/ai'));

  const mainNav = [
    { path: '/dashboard', label: 'Dashboard', icon: FiHome },
    { path: '/equipment', label: 'Equipment', icon: FiTruck },
    { path: '/nearby', label: 'Nearby', icon: FiMapPin },
    { path: '/rentals', label: 'Rentals', icon: FiFileText },
    { path: '/bids', label: 'Bids', icon: FiTrendingUp },
    { path: '/reviews', label: 'Reviews', icon: FiStar },
    { path: '/damage-reports', label: 'Damage Reports', icon: FiAlertOctagon },
    { path: '/return-inspection', label: 'Return Inspection', icon: FiTool },
    { path: '/identity', label: 'Identity', icon: FiUserCheck },
    { path: '/ai-insights', label: 'AI Insights', icon: FiArchive },
    { path: '/custom-views', label: 'Rental Views', icon: FiLayers },
  ];

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className={`fixed top-0 left-0 h-full bg-gradient-to-b from-slate-900 to-slate-800 text-white transition-all duration-300 z-50 flex flex-col ${isOpen ? 'w-64' : 'w-16'}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        {isOpen && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
              <FiTruck className="text-white" />
            </div>
            <span className="font-bold text-sm">AI Rental</span>
          </div>
        )}
        <button onClick={onToggle} className="p-1.5 hover:bg-slate-700 rounded-lg">
          <FiMenu size={18} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {/* Main Nav */}
        <div className="px-3 mb-2">
          {isOpen && <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-2">Main</p>}
          {mainNav.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-all text-sm
                ${isActive(item.path)
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                  : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                }`}
            >
              <item.icon size={18} className="flex-shrink-0" />
              {isOpen && <span>{item.label}</span>}
            </button>
          ))}
        </div>

        {/* AI Center */}
        <div className="px-3 mt-4">
          {isOpen && <p className="text-xs text-slate-400 uppercase tracking-wider mb-2 px-2">AI Center</p>}
          <button
            onClick={() => { navigate('/ai-center'); setAiExpanded(!aiExpanded); }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg mb-1 transition-all text-sm
              ${isActive('/ai-center')
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
                : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
              }`}
          >
            <div className="flex items-center gap-3">
              <FiCpu size={18} className="flex-shrink-0" />
              {isOpen && <span>AI Center</span>}
            </div>
            {isOpen && (aiExpanded ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />)}
          </button>

          {isOpen && aiExpanded && (
            <div className="ml-4 border-l border-slate-700 pl-2 mt-1 max-h-96 overflow-y-auto">
              {aiFeatures.map((item) => (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md mb-0.5 transition-all text-xs
                    ${isActive(item.path)
                      ? 'bg-indigo-600/50 text-white'
                      : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
                    }`}
                >
                  <item.icon size={14} className="flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* User */}
      <div className="p-3 border-t border-slate-700">
        {isOpen ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div>
                <p className="text-xs font-medium">{user?.name}</p>
                <p className="text-xs text-slate-400">{user?.role}</p>
              </div>
            </div>
            <button onClick={onLogout} className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-red-400">
              <FiLogOut size={16} />
            </button>
          </div>
        ) : (
          <button onClick={onLogout} className="w-full flex justify-center p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-red-400">
            <FiLogOut size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
