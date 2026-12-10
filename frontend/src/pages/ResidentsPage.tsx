import React, { useState } from 'react';
import { UserCheck } from 'lucide-react';
import api from '../services/api';

interface ResidentsPageProps {
  residents: any[];
  apartments: any[];
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function ResidentsPage({ residents, apartments, onRefresh, showToast }: ResidentsPageProps) {
  const [resName, setResName] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resAptId, setResAptId] = useState('');

  const handleCreateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/management/residents', {
        fullName: resName,
        email: resEmail,
        phoneNumber: resPhone,
        apartmentId: resAptId || undefined,
        isOwner: true,
      });
      setResName('');
      setResEmail('');
      setResPhone('');
      onRefresh();
      showToast('Đã thêm hồ sơ cư dân thành công (Mật khẩu: password123)');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi thêm cư dân', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Hồ sơ Cư dân & Cấp tài khoản</h1>
      <form onSubmit={handleCreateResident} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
        <div>
          <label className="text-xs font-semibold text-slate-600">Họ và tên</label>
          <input required value={resName} onChange={(e) => setResName(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1" placeholder="Nguyễn Văn C" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Email đăng nhập</label>
          <input required type="email" value={resEmail} onChange={(e) => setResEmail(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1" placeholder="c@ctx.vn" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
          <input required value={resPhone} onChange={(e) => setResPhone(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1" placeholder="0909123456" />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Gán vào căn hộ</label>
          <select value={resAptId} onChange={(e) => setResAptId(e.target.value)} className="w-full border px-3 py-2 rounded-lg text-sm mt-1 bg-white">
            <option value="">-- Chọn căn hộ --</option>
            {apartments.map((a) => (
              <option key={a.id} value={a.id}>{a.code} ({a.areaM2} m²)</option>
            ))}
          </select>
        </div>
        <button className="bg-indigo-600 text-white py-2 px-4 rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center justify-center gap-1">
          <UserCheck className="w-4 h-4" /> Thêm cư dân
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
            <tr>
              <th className="p-4">Họ Tên Cư Dân</th>
              <th className="p-4">Email</th>
              <th className="p-4">Số Điện Thoại</th>
              <th className="p-4">Căn Hộ Sở Hữu</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {residents.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="p-4 font-semibold text-slate-800">{r.fullName}</td>
                <td className="p-4 text-slate-600">{r.email}</td>
                <td className="p-4">{r.phoneNumber}</td>
                <td className="p-4">
                  {r.apartments?.map((a: any) => (
                    <span key={a.id} className="bg-indigo-50 text-indigo-700 font-bold px-2.5 py-1 rounded text-xs mr-1">
                      {a.apartment.code}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}