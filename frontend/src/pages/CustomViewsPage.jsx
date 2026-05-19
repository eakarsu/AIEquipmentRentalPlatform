import React from 'react';
import UtilizationLineChart from '../components/UtilizationLineChart';
import AvailabilityHeatmap from '../components/AvailabilityHeatmap';
import RentalAgreementPDF from '../components/RentalAgreementPDF';
import PricingRulesEditor from '../components/PricingRulesEditor';
import { FiLayers } from 'react-icons/fi';

export default function CustomViewsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white">
          <FiLayers size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Rental Views</h1>
          <p className="text-slate-500 text-sm">Custom analytics and operational tools for equipment rentals</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UtilizationLineChart />
        <AvailabilityHeatmap />
        <RentalAgreementPDF />
        <PricingRulesEditor />
      </div>
    </div>
  );
}
