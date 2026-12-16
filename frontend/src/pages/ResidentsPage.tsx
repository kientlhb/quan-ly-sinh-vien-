import React, { useState } from 'react';
import { UserCheck, Pencil, X } from 'lucide-react';
import api from '../services/api';

interface ResidentsPageProps {
  residents: any[];
  apartments: any[];
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function ResidentsPage({
  residents,
  apartments,
  onRefresh,
  showToast,
}: ResidentsPageProps) {
  // Form thêm mới
  const [resName, setResName] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resAptId, setResAptId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State modal sửa cư dân
  const [editingResident, setEditingResident] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAptId, setEditAptId] = useState('');
  const [editIsOwner, setEditIsOwner] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const handleCreateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post('/management/residents', {
        fullName: resName.trim(),
        email: resEmail.trim(),
        phoneNumber: resPhone.trim(),
        apartmentId: resAptId || undefined,
        isOwner: true,
      });
      setResName('');
      setResEmail('');
      setResPhone('');
      setResAptId('');
      onRefresh();
      showToast('Đã thêm hồ sơ cư dân thành công (Mật khẩu: password123)');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi thêm cư dân', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (resident: any) => {
    const primaryApt = resident.apartments?.[0];
    setEditingResident(resident);
    setEditName(resident.fullName || '');
    setEditEmail(resident.email || '');
    setEditPhone(resident.phoneNumber || '');
    setEditAptId(primaryApt?.apartment?.id || primaryApt?.apartmentId || '');
    setEditIsOwner(Boolean(primaryApt?.isOwner ?? true));
  };

  const handleUpdateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResident) return;
    setIsSavingEdit(true);
    try {
      const res = await api.patch(`/management/residents/${editingResident.id}`, {
        fullName: editName.trim(),
        email: editEmail.trim(),
        phoneNumber: editPhone.trim(),
        apartmentId: editAptId,
        isOwner: editIsOwner,
      });
      setEditingResident(null);
      onRefresh();
      showToast(res.data.message || 'Đã cập nhật hồ sơ cư dân!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi cập nhật cư dân', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Hồ sơ Cư dân &amp; Cấp tài khoản</h1>

      <form
        onSubmit={handleCreateResident}
        className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
      >
        <div>
          <label className="text-xs font-semibold text-slate-600">Họ và tên</label>
          <input
            required
            value={resName}
            onChange={(e) => setResName(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
            placeholder="Nguyễn Văn C"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Email đăng nhập</label>
          <input
            required
            type="email"
            value={resEmail}
            onChange={(e) => setResEmail(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
            placeholder="c@ctx.vn"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
          <input
            required
            value={resPhone}
            onChange={(e) => setResPhone(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
            placeholder="0909123456"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Gán vào căn hộ</label>
          <select
            value={resAptId}
            onChange={(e) => setResAptId(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1 bg-white"
          >
            <option value="">-- Chọn căn hộ --</option>
            {apartments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} ({a.areaM2} m²)
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-indigo-600 text-white py-2 px-4 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-1"
        >
          <UserCheck className="w-4 h-4" /> {isSubmitting ? 'Đang lưu...' : 'Thêm cư dân'}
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
              <th className="p-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {residents.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="p-4 font-semibold text-slate-800">{r.fullName}</td>
                <td className="p-4 text-slate-600">{r.email}</td>
                <td className="p-4">{r.phoneNumber}</td>
                <td className="p-4">
                  {r.apartments?.length > 0 ? (
                    r.apartments.map((a: any) => (
                      <span
                        key={a.id}
                        className="bg-indigo-50 text-indigo-700 font-bold px-2.5 py-1 rounded text-xs mr-1"
                      >
                        {a.apartment?.code}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa gắn căn hộ</span>
                  )}
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => openEditModal(r)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Sửa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL SỬA CƯ DÂN */}
      {editingResident && (
        <div
          onClick={() => !isSavingEdit && setEditingResident(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <form
            onSubmit={handleUpdateResident}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Cập nhật Hồ sơ Cư dân</h3>
                <p className="text-xs text-slate-500">Chỉnh sửa thông tin liên hệ và căn hộ sở hữu</p>
              </div>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingResident(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Họ và tên</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Email đăng nhập</label>
              <input
                required
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Số điện thoại</label>
              <input
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Căn hộ sở hữu</label>
              <select
                value={editAptId}
                onChange={(e) => setEditAptId(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm bg-white"
              >
                <option value="">-- Không gán căn hộ --</option>
                {apartments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} ({a.areaM2} m²)
                  </option>
                ))}
              </select>
            </div>

            {editAptId && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  id="edit-res-owner"
                  type="checkbox"
                  checked={editIsOwner}
                  onChange={(e) => setEditIsOwner(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <label htmlFor="edit-res-owner">Là Chủ hộ của căn hộ này</label>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingResident(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
              >
                {isSavingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}