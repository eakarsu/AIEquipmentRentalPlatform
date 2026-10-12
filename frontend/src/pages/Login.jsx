import React, { useRef, useState } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { FiTruck, FiMail, FiLock, FiLogIn, FiUserPlus } from 'react-icons/fi';

export default function Login({ onLogin }) {
  const demoLoginLock = useRef(false);
  const [demoLoginBusy, setDemoLoginBusy] = useState(false);
  const demoCredentials = {
    email: import.meta.env.VITE_DEMO_EMAIL || '',
    password: import.meta.env.VITE_DEMO_PASSWORD || '',
  };
  const demoLoginEnabled = import.meta.env.DEV && Boolean(demoCredentials.email && demoCredentials.password);

  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e, demoLoginCredentials) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = demoLoginCredentials ? '/auth/login' : isRegister ? '/auth/register' : '/auth/login';
      const { data } = await api.post(endpoint, demoLoginCredentials ? { ...form, ...demoLoginCredentials } : form);
      toast.success(demoLoginCredentials || !isRegister ? 'Welcome back!' : 'Account created!');
      onLogin(data.user, data.token);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (event) => {
    if (!demoLoginEnabled || demoLoginLock.current) return;
    demoLoginLock.current = true;
    setDemoLoginBusy(true);
    setForm((current) => ({ ...current, ...demoCredentials }));
    try {
      await handleSubmit(event, demoCredentials);
    } finally {
      demoLoginLock.current = false;
      setDemoLoginBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900 to-purple-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-500 rounded-2xl shadow-lg shadow-indigo-500/30 mb-4">
            <FiTruck className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white">AI Equipment Rental</h1>
          <p className="text-indigo-300 mt-2">Intelligent Equipment Marketplace</p>
        </div>

        {/* Form */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/10">
          <h2 className="text-xl font-bold text-white mb-6">{isRegister ? 'Create Account' : 'Sign In'}</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-sm text-indigo-200 mb-1">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="Your name"
                  required={isRegister}
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-indigo-200 mb-1">Email</label>
              <div className="relative">
                <FiMail className="absolute left-3 top-3.5 text-indigo-300" size={18} />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-indigo-200 mb-1">Password</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-3.5 text-indigo-300" size={18} />
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {!isRegister && (
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={demoLoginBusy || loading || !demoLoginEnabled}
                aria-label="Log In as Demo"
                title={demoLoginEnabled ? 'Use the configured local demo account' : 'Demo login is available only when local demo credentials are enabled'}
                className="w-full py-3 border border-indigo-300 text-indigo-100 rounded-xl font-semibold transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {demoLoginBusy ? 'Logging in…' : 'Log In as Demo'}
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30"
            >
              {loading ? 'Please wait...' : (
                <>
                  {isRegister ? <FiUserPlus size={18} /> : <FiLogIn size={18} />}
                  {isRegister ? 'Create Account' : 'Sign In'}
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="text-indigo-300 hover:text-white text-sm transition-colors"
            >
              {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
