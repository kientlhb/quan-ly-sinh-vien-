import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../services/api';

interface ApartmentsPageProps {
  apartments: any[];
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function ApartmentsPage({ apartments, onRefresh, showToast }: ApartmentsPageProps) {
  const [newAptCode, setNewAptCode] = useState('');
  const [newAptFloor, setNewAptFloor] = useState('10');
  const [newAptArea, setNewAptArea] = useState('80');

  const handleCreateApartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/management/apartments', {
        code: newAptCode,
        floorNumber: newAptFloor,
        areaM2: newAptArea,
      });
      setNewAptCode('');
      onRefresh();
      showToast('Đã thêm căn hộ mới thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tạo căn hộ', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Danh mục Căn hộ Tòa nhà</h1>
      <form onSubmit={handleCreateApartment} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="text-xs font-semibold text-slate-600">Mã căn hộ (VD: A1001)</label>
          <input required value={newAptCode} onChange={(e) => setNewAptCode(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1" placeholder="A1001" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Tầng</label>
          <input required type="number" value={newAptFloor} onChange={(e) => setNewAptFloor(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Diện tích (m²)</label>
          <input required type="number" step="0.1" value={newAptArea} onChange={(e) => setNewAptArea(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1" />
        </div>
        <button className="bg-indigo-600 text-white py-2 px-4 rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> Thêm căn hộ
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
            <tr>
              <th className="p-4">Mã Căn Hộ</th>
              <th className="p-4">Tầng</th>
              <th className="p-4">Diện tích</th>
              <th className="p-4">Chủ hộ / Cư dân</th>
              <th className="p-4">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {apartments.map((apt) => (
              <tr key={apt.id} className="hover:bg-slate-50">
                <td className="p-4 font-bold text-indigo-700">{apt.code}</td>
                <td className="p-4">Tầng {apt.floor?.floorNumber}</td>
                <td className="p-4">{apt.areaM2} m²</td>
                <td className="p-4">
                  {apt.residents?.length > 0 ? (
                    apt.residents.map((r: any) => (
                      <span key={r.id} className="inline-block bg-slate-100 px-2 py-0.5 rounded text-xs font-medium mr-1">
                        {r.user.fullName} ({r.user.phoneNumber})
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa có cư dân</span>
                  )}
                </td>
                <td className="p-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                    apt.status === 'OCCUPIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {apt.status === 'OCCUPIED' ? 'Đang ở' : 'Căn trống'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}