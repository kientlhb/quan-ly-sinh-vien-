import React, { useState } from 'react';
import { Building } from 'lucide-react';
import api from '../services/api';

interface LoginPageProps {
  onLoginSuccess: (user: any) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function LoginPage({ onLoginSuccess, showToast }: LoginPageProps) {
  const [email, setEmail] = useState('manager@ctx.vn');
  const [password, setPassword] = useState('password123');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('ctx_token', res.data.data.token);
      onLoginSuccess(res.data.data.user);
      showToast(`Chào mừng ${res.data.data.user.fullName} quay trở lại!`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Đăng nhập thất bại', 'error');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-200 p-4">
      <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-6 text-indigo-700">
          <Building className="w-8 h-8" />
          <h1 className="text-xl font-bold">Chung cư CTX Management</h1>
        </div>
        <div className="mb-4">
          <label className="text-sm font-semibold">Tài khoản (Email)</label>
          <input
            className="w-full border px-3 py-2 rounded-lg mt-1 text-sm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="mb-6">
          <label className="text-sm font-semibold">Mật khẩu</label>
          <input
            type="password"
            className="w-full border px-3 py-2 rounded-lg mt-1 text-sm"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-semibold hover:bg-indigo-700 transition">
          Đăng nhập hệ thống
        </button>

        <div className="mt-5 pt-4 border-t text-xs text-slate-600 space-y-2">
          <div className="font-semibold text-slate-700">Chọn nhanh tài khoản Demo (Pass: password123):</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => { setEmail('manager@ctx.vn'); setPassword('password123'); }}
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-1.5 px-2 rounded font-semibold border border-indigo-200"
            >
              1. Ban Quản Lý
            </button>
            <button
              type="button"
              onClick={() => { setEmail('staff@ctx.vn'); setPassword('password123'); }}
              className="bg-amber-50 hover:bg-amber-100 text-amber-700 py-1.5 px-2 rounded font-semibold border border-amber-200"
            >
              2. Kỹ thuật viên
            </button>
            <button
              type="button"
              onClick={() => { setEmail('resident@ctx.vn'); setPassword('password123'); }}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-1.5 px-2 rounded font-semibold border border-emerald-200"
            >
              3. Cư dân
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}