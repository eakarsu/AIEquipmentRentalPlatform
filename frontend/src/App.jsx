import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Equipment from './pages/Equipment';
import EquipmentDetail from './pages/EquipmentDetail';
import Rentals from './pages/Rentals';
import RentalDetail from './pages/RentalDetail';
import Reviews from './pages/Reviews';
import ReviewDetail from './pages/ReviewDetail';
import AICenter from './pages/AICenter';
import AIPriceOptimization from './pages/ai/AIPriceOptimization';
import AIEquipmentMatching from './pages/ai/AIEquipmentMatching';
import AIDemandForecast from './pages/ai/AIDemandForecast';
import AIMaintenancePredictor from './pages/ai/AIMaintenancePredictor';
import AIContractGenerator from './pages/ai/AIContractGenerator';
import AIChatbot from './pages/ai/AIChatbot';
import AIFraudDetection from './pages/ai/AIFraudDetection';
import AIMarketAnalysis from './pages/ai/AIMarketAnalysis';
import AIEquipmentValuation from './pages/ai/AIEquipmentValuation';
import AIReviewAnalyzer from './pages/ai/AIReviewAnalyzer';
import AIInventoryOptimizer from './pages/ai/AIInventoryOptimizer';
import AIRoutePlanner from './pages/ai/AIRoutePlanner';
import AIRiskAssessment from './pages/ai/AIRiskAssessment';
import AIDescriptionGenerator from './pages/ai/AIDescriptionGenerator';
import AIInsuranceAdvisor from './pages/ai/AIInsuranceAdvisor';
import AIFleetAnalytics from './pages/ai/AIFleetAnalytics';
import AIInsuranceClaimAssist from './pages/ai/AIInsuranceClaimAssist';
import AIDynamicSeasonalPricing from './pages/ai/AIDynamicSeasonalPricing';
import AIAgenticMarketplaceSearch from './pages/ai/AIAgenticMarketplaceSearch';
import AIInsights from './pages/AIInsights';
import NearbyEquipment from './pages/NearbyEquipment';
import DamageReports from './pages/DamageReports';
import Bids from './pages/Bids';
import Identity from './pages/Identity';
import ReturnInspection from './pages/ReturnInspection';

import Batch03Features from './pages/Batch03Features';
import CustomViewsPage from './pages/CustomViewsPage';

import CodexCustomVizFeature from './pages/CodexCustomVizFeature';
import CodexOperationsFeature from './pages/CodexOperationsFeature';

import TimelineView from './pages/TimelineView';

function App() {
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData, token) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    navigate('/dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  if (!user && location.pathname !== '/login') {
    return <Navigate to="/login" />;
  }

  if (location.pathname === '/login') {
    return (
      <>
        <Toaster position="top-right" />
        <Login onLogin={handleLogin} />
      </>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Toaster position="top-right" />
      <Sidebar user={user} onLogout={handleLogout} isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
      <main className={`flex-1 overflow-y-auto transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <div className="p-6">
          <Routes>
        <Route path="/insights/timeline" element={<TimelineView />} />
        <Route path="/codex/custom-viz" element={<CodexCustomVizFeature />} />
        <Route path="/codex/operations" element={<CodexOperationsFeature />} />

          <Route path="/batch03" element={<Batch03Features />} />
          <Route path="/custom-views" element={<CustomViewsPage />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/equipment" element={<Equipment />} />
            <Route path="/equipment/:id" element={<EquipmentDetail />} />
            <Route path="/rentals" element={<Rentals />} />
            <Route path="/rentals/:id" element={<RentalDetail />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/reviews/:id" element={<ReviewDetail />} />
            <Route path="/ai-center" element={<AICenter />} />
            <Route path="/ai/price-optimization" element={<AIPriceOptimization />} />
            <Route path="/ai/equipment-matching" element={<AIEquipmentMatching />} />
            <Route path="/ai/demand-forecast" element={<AIDemandForecast />} />
            <Route path="/ai/maintenance-predictor" element={<AIMaintenancePredictor />} />
            <Route path="/ai/contract-generator" element={<AIContractGenerator />} />
            <Route path="/ai/chatbot" element={<AIChatbot />} />
            <Route path="/ai/fraud-detection" element={<AIFraudDetection />} />
            <Route path="/ai/market-analysis" element={<AIMarketAnalysis />} />
            <Route path="/ai/equipment-valuation" element={<AIEquipmentValuation />} />
            <Route path="/ai/review-analyzer" element={<AIReviewAnalyzer />} />
            <Route path="/ai/inventory-optimizer" element={<AIInventoryOptimizer />} />
            <Route path="/ai/route-planner" element={<AIRoutePlanner />} />
            <Route path="/ai/risk-assessment" element={<AIRiskAssessment />} />
            <Route path="/ai/description-generator" element={<AIDescriptionGenerator />} />
            <Route path="/ai/insurance-advisor" element={<AIInsuranceAdvisor />} />
            <Route path="/ai/fleet-analytics" element={<AIFleetAnalytics />} />
            <Route path="/ai/insurance-claim-assist" element={<AIInsuranceClaimAssist />} />
            <Route path="/ai/dynamic-seasonal-pricing" element={<AIDynamicSeasonalPricing />} />
            <Route path="/ai/agentic-marketplace-search" element={<AIAgenticMarketplaceSearch />} />
            <Route path="/ai-insights" element={<AIInsights />} />
            <Route path="/nearby" element={<NearbyEquipment />} />
            <Route path="/damage-reports" element={<DamageReports />} />
            <Route path="/bids" element={<Bids />} />
            <Route path="/identity" element={<Identity />} />
            <Route path="/return-inspection" element={<ReturnInspection />} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
