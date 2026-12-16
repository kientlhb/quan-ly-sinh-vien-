import React, { useState } from 'react';
import { Plus, Pencil, X } from 'lucide-react';
import api from '../services/api';

interface ApartmentsPageProps {
  apartments: any[];
  residents?: any[];
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function ApartmentsPage({
  apartments,
  residents = [],
  onRefresh,
  showToast,
}: ApartmentsPageProps) {
  // Form thêm mới
  const [newAptCode, setNewAptCode] = useState('');
  const [newAptFloor, setNewAptFloor] = useState('10');
  const [newAptArea, setNewAptArea] = useState('80');
  const [newAptStatus, setNewAptStatus] = useState('VACANT');
  const [selectedResidentId, setSelectedResidentId] = useState('');
  const [isOwner, setIsOwner] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State modal sửa căn hộ
  const [editingApt, setEditingApt] = useState<any>(null);
  const [editCode, setEditCode] = useState('');
  const [editFloor, setEditFloor] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editStatus, setEditStatus] = useState('VACANT');
  const [editResidentId, setEditResidentId] = useState('');
  const [editIsOwner, setEditIsOwner] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const handleCreateApartment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post('/management/apartments', {
        code: newAptCode.trim().toUpperCase(),
        floorNumber: Number(newAptFloor),
        areaM2: Number(newAptArea),
        status: selectedResidentId ? 'OCCUPIED' : newAptStatus,
        residentId: selectedResidentId || undefined,
        isOwner: selectedResidentId ? isOwner : false,
      });
      setNewAptCode('');
      setSelectedResidentId('');
      onRefresh();
      showToast('Đã thêm căn hộ mới thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tạo căn hộ', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (apt: any) => {
    const primaryResident = apt.residents?.[0];
    setEditingApt(apt);
    setEditCode(apt.code || '');
    setEditFloor(String(apt.floor?.floorNumber ?? ''));
    setEditArea(String(apt.areaM2 ?? ''));
    setEditStatus(apt.status || 'VACANT');
    setEditResidentId(primaryResident?.user?.id || primaryResident?.userId || '');
    setEditIsOwner(Boolean(primaryResident?.isOwner ?? true));
  };

  const handleUpdateApartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApt) return;
    setIsSavingEdit(true);
    try {
      const res = await api.patch(`/management/apartments/${editingApt.id}`, {
        code: editCode.trim().toUpperCase(),
        floorNumber: Number(editFloor),
        areaM2: Number(editArea),
        status: editResidentId ? 'OCCUPIED' : editStatus,
        residentId: editResidentId,
        isOwner: editResidentId ? editIsOwner : false,
      });
      setEditingApt(null);
      onRefresh();
      showToast(res.data.message || 'Đã cập nhật căn hộ!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi cập nhật căn hộ', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Danh mục Căn hộ Tòa nhà</h1>

      <form
        onSubmit={handleCreateApartment}
        className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-4 items-end"
      >
        <div>
          <label className="text-xs font-semibold text-slate-600">Mã căn hộ (VD: A1001)</label>
          <input
            required
            value={newAptCode}
            onChange={(e) => setNewAptCode(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
            placeholder="A1001"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600">Tầng</label>
          <input
            required
            type="number"
            min={1}
            value={newAptFloor}
            onChange={(e) => setNewAptFloor(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600">Diện tích (m²)</label>
          <input
            required
            type="number"
            step="0.1"
            min={1}
            value={newAptArea}
            onChange={(e) => setNewAptArea(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600">Trạng thái</label>
          <select
            value={selectedResidentId ? 'OCCUPIED' : newAptStatus}
            disabled={Boolean(selectedResidentId)}
            onChange={(e) => setNewAptStatus(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1 bg-white disabled:bg-slate-100"
          >
            <option value="VACANT">Căn trống</option>
            <option value="OCCUPIED">Đang ở</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-600">Chủ hộ / Cư dân (tùy chọn)</label>
          <select
            value={selectedResidentId}
            onChange={(e) => setSelectedResidentId(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1 bg-white"
          >
            <option value="">-- Để trống --</option>
            {residents.map((r: any) => (
              <option key={r.id} value={r.id}>
                {r.fullName} ({r.phoneNumber})
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-indigo-600 text-white py-2 px-4 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> {isSubmitting ? 'Đang lưu...' : 'Thêm căn hộ'}
        </button>

        {selectedResidentId && (
          <div className="md:col-span-6 flex items-center gap-2 text-xs text-slate-600 pt-1">
            <input
              id="new-apt-owner"
              type="checkbox"
              checked={isOwner}
              onChange={(e) => setIsOwner(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="new-apt-owner">Đặt cư dân này làm Chủ hộ của căn hộ</label>
          </div>
        )}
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
              <th className="p-4 text-right">Thao tác</th>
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
                      <span
                        key={r.id}
                        className="inline-block bg-slate-100 px-2 py-0.5 rounded text-xs font-medium mr-1"
                      >
                        {r.user.fullName} ({r.user.phoneNumber})
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa có cư dân</span>
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      apt.status === 'OCCUPIED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {apt.status === 'OCCUPIED' ? 'Đang ở' : 'Căn trống'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => openEditModal(apt)}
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

      {/* MODAL SỬA CĂN HỘ */}
      {editingApt && (
        <div
          onClick={() => !isSavingEdit && setEditingApt(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <form
            onSubmit={handleUpdateApartment}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Cập nhật Căn hộ {editingApt.code}</h3>
                <p className="text-xs text-slate-500">Chỉnh sửa thông tin, trạng thái và cư dân ở</p>
              </div>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingApt(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Mã căn hộ</label>
                <input
                  required
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="w-full border px-3 py-2 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Tầng</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={editFloor}
                  onChange={(e) => setEditFloor(e.target.value)}
                  className="w-full border px-3 py-2 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Diện tích (m²)</label>
                <input
                  required
                  type="number"
                  step="0.1"
                  min={1}
                  value={editArea}
                  onChange={(e) => setEditArea(e.target.value)}
                  className="w-full border px-3 py-2 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Trạng thái</label>
                <select
                  value={editResidentId ? 'OCCUPIED' : editStatus}
                  disabled={Boolean(editResidentId)}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full border px-3 py-2 rounded-lg text-sm bg-white disabled:bg-slate-100"
                >
                  <option value="VACANT">Căn trống</option>
                  <option value="OCCUPIED">Đang ở</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Chủ hộ / Cư dân</label>
              <select
                value={editResidentId}
                onChange={(e) => setEditResidentId(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm bg-white"
              >
                <option value="">-- Không gán cư dân --</option>
                {residents.map((r: any) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName} ({r.phoneNumber})
                  </option>
                ))}
              </select>
            </div>

            {editResidentId && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  id="edit-apt-owner"
                  type="checkbox"
                  checked={editIsOwner}
                  onChange={(e) => setEditIsOwner(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600"
                />
                <label htmlFor="edit-apt-owner">Đặt làm Chủ hộ</label>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingApt(null)}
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