import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { recordRows, recordTotal } from '../recordPayload';
import { FiTruck, FiFileText, FiStar, FiDollarSign, FiTrendingUp, FiUsers, FiActivity } from 'react-icons/fi';

export default function Dashboard() {
  const [stats, setStats] = useState({ equipment: 0, rentals: 0, reviews: 0, revenue: 0 });
  const [recentEquipment, setRecentEquipment] = useState([]);
  const [recentRentals, setRecentRentals] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [eqRes, rentalRes, reviewRes] = await Promise.all([
        api.get('/equipment', { params: { limit: 100 } }),
        api.get('/rentals', { params: { limit: 100 } }),
        api.get('/reviews'),
      ]);
      const equipment = recordRows(eqRes.data);
      const rentals = recordRows(rentalRes.data);
      const reviews = recordRows(reviewRes.data);
      const totalRevenue = rentals.reduce((sum, r) => sum + parseFloat(r.total_cost || 0), 0);
      setStats({
        equipment: recordTotal(eqRes.data),
        rentals: recordTotal(rentalRes.data),
        reviews: recordTotal(reviewRes.data),
        revenue: totalRevenue,
      });
      setRecentEquipment(equipment.slice(0, 15));
      setRecentRentals(rentals.slice(0, 15));
    } catch (err) {
      console.error(err);
    }
  };

  const statCards = [
    { label: 'Total Equipment', value: stats.equipment, icon: FiTruck, color: 'from-blue-500 to-blue-600', click: '/equipment' },
    { label: 'Active Rentals', value: stats.rentals, icon: FiFileText, color: 'from-emerald-500 to-emerald-600', click: '/rentals' },
    { label: 'Reviews', value: stats.reviews, icon: FiStar, color: 'from-amber-500 to-amber-600', click: '/reviews' },
    { label: 'Total Revenue', value: `$${stats.revenue.toLocaleString()}`, icon: FiDollarSign, color: 'from-purple-500 to-purple-600', click: '/rentals' },
  ];

  const statusColor = (s) => {
    const colors = { available: 'bg-emerald-100 text-emerald-700', rented: 'bg-blue-100 text-blue-700', maintenance: 'bg-amber-100 text-amber-700',
      active: 'bg-blue-100 text-blue-700', completed: 'bg-emerald-100 text-emerald-700', pending: 'bg-amber-100 text-amber-700', cancelled: 'bg-red-100 text-red-700' };
    return colors[s] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome to AI Equipment Rental Platform</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => (
          <div
            key={card.label}
            onClick={() => navigate(card.click)}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-2xl font-bold mt-1">{card.value}</p>
              </div>
              <div className={`w-12 h-12 bg-gradient-to-br ${card.color} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <card.icon className="text-white" size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Equipment */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-lg">Recent Equipment</h2>
            <button onClick={() => navigate('/equipment')} className="text-indigo-600 text-sm hover:underline">View All</button>
          </div>
          <div className="divide-y divide-gray-50">
            {recentEquipment.map((eq) => (
              <div
                key={eq.id}
                onClick={() => navigate(`/equipment/${eq.id}`)}
                className="p-4 hover:bg-gray-50 cursor-pointer flex items-center gap-4 transition-colors"
              >
                <img src={eq.image_url || 'https://placehold.co/60x60/e2e8f0/475569?text=EQ'} alt="" className="w-12 h-12 rounded-lg object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{eq.name}</p>
                  <p className="text-xs text-gray-500">{eq.category} • ${eq.daily_rate}/day</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(eq.status)}`}>{eq.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Rentals */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-lg">Recent Rentals</h2>
            <button onClick={() => navigate('/rentals')} className="text-indigo-600 text-sm hover:underline">View All</button>
          </div>
          <div className="divide-y divide-gray-50">
            {recentRentals.map((r) => (
              <div
                key={r.id}
                onClick={() => navigate(`/rentals/${r.id}`)}
                className="p-4 hover:bg-gray-50 cursor-pointer flex items-center gap-4 transition-colors"
              >
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <FiFileText className="text-indigo-600" size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{r.equipment_name}</p>
                  <p className="text-xs text-gray-500">{r.renter_name} • ${parseFloat(r.total_cost).toLocaleString()}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(r.status)}`}>{r.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
