import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, CheckCircle, X, History, Camera } from 'lucide-react';
import api from '../services/api';

interface ComplaintsPageProps {
  user: any;
  complaints: any[];
  categories: any[];
  staffs: any[];
  isManagement: boolean;
  isStaff: boolean;
  isResident: boolean;
  onPreviewImage: (url: string) => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function ComplaintsPage({
  user,
  complaints,
  categories,
  staffs,
  isManagement,
  isStaff,
  isResident,
  onPreviewImage,
  onRefresh,
  showToast,
}: ComplaintsPageProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [resolveModalItem, setResolveModalItem] = useState<any>(null);
  const [resolveNote, setResolveNote] = useState('Đã kiểm tra và khắc phục xong sự cố');
  const [resolveFile, setResolveFile] = useState<File | null>(null);
  const [resolvePreview, setResolvePreview] = useState<string | null>(null);

  useEffect(() => {
    if (categories.length > 0 && !categoryId) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const handleCreateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const aptId = user.apartments?.[0]?.apartmentId;
      if (!aptId) return showToast('Tài khoản chưa được gán căn hộ!', 'error');

      const formData = new FormData();
      formData.append('apartmentId', aptId);
      formData.append('title', title);
      formData.append('description', description);
      if (categoryId) formData.append('categoryId', categoryId);
      if (imageFile) formData.append('image', imageFile);

      await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setTitle('');
      setDescription('');
      setImageFile(null);
      setImagePreview(null);
      onRefresh();
      showToast('Đã gửi phản ánh thành công! Ban Quản Lý sẽ sớm tiếp nhận xử lý.');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi gửi phản ánh', 'error');
    }
  };

  const handleUpdateComplaint = async (id: string, status: string, assigneeId?: string, customNote?: string) => {
    try {
      await api.patch(`/complaints/${id}/status`, { status, assigneeId, note: customNote });
      onRefresh();
      showToast('Đã cập nhật trạng thái xử lý sự cố!');
    } catch (err: any) {
      showToast('Không thể cập nhật trạng thái', 'error');
    }
  };

  const handleStaffSubmitResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveModalItem) return;
    try {
      const formData = new FormData();
      formData.append('status', 'RESOLVED');
      formData.append('note', resolveNote);
      if (resolveFile) formData.append('resolvedImage', resolveFile);

      await api.patch(`/complaints/${resolveModalItem.id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setResolveModalItem(null);
      setResolveNote('Đã kiểm tra và khắc phục xong sự cố');
      setResolveFile(null);
      setResolvePreview(null);
      onRefresh();
      showToast('Đã gửi báo cáo hoàn thành kèm ảnh nghiệm thu!');
    } catch (err: any) {
      showToast('Lỗi khi gửi báo cáo hoàn thành', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {isResident && (
        <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-base text-slate-800 mb-3">Gửi Phản ánh / Yêu cầu Bảo trì mới</h3>
          <form onSubmit={handleCreateComplaint} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                placeholder="Tiêu đề sự cố (VD: Hỏng khóa từ cửa chính)"
                className="md:col-span-2 border px-3 py-2 rounded-lg text-sm"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="border px-3 py-2 rounded-lg text-sm bg-white"
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              placeholder="Mô tả chi tiết vị trí, tình trạng sự cố..."
              className="w-full border px-3 py-2 rounded-lg text-sm"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            <div className="flex flex-wrap items-center gap-4">
              <label className="cursor-pointer inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 transition">
                <Camera className="w-4 h-4 text-indigo-600" />
                Chọn ảnh hiện trường từ máy tính
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setImageFile(file);
                    setImagePreview(file ? URL.createObjectURL(file) : null);
                  }}
                />
              </label>
              {imageFile && <span className="text-xs text-slate-500 font-medium">{imageFile.name}</span>}
            </div>

            {imagePreview && (
              <div className="relative inline-block mt-2">
                <img src={imagePreview} alt="Xem trước" className="h-32 rounded-lg border object-cover shadow-sm" />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(null); }}
                  className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center shadow hover:bg-red-700"
                >
                  ×
                </button>
              </div>
            )}

            <div>
              <button className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700">
                Gửi yêu cầu xử lý
              </button>
            </div>
          </form>
        </section>
      )}

      <h2 className="text-xl font-bold text-slate-800">
        {isStaff ? 'Danh sách Công việc Kỹ thuật được giao' : 'Theo dõi Sự cố & Cam kết SLA'}
      </h2>

      {complaints.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border text-center text-sm text-slate-500">
          Chưa có phiếu phản ánh nào trong danh sách.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {complaints.map((item) => {
            const isFinished = item.status === 'RESOLVED' || item.status === 'CLOSED';
            return (
              <div
                key={item.id}
                className={`bg-white border rounded-xl p-5 shadow-sm flex flex-col justify-between ${
                  !isFinished && item.slaStatus === 'EXPIRED' ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-mono font-bold text-slate-400">{item.code}</span>
                    <span className={`text-xs px-2 py-0.5 rounded font-bold ${
                      item.priority === 'CRITICAL' ? 'bg-red-600 text-white' : 'bg-indigo-100 text-indigo-700'
                    }`}>
                      {item.priority}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-800 mt-2">{item.title}</h4>
                  <p className="text-xs text-slate-600 mt-1">{item.description}</p>

                  {(item.imageUrl || item.resolvedImageUrl) && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {item.imageUrl && (
                        <div className="relative">
                          <span className="absolute top-1.5 left-1.5 bg-slate-900/75 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                            Trước xử lý
                          </span>
                          <img
                            src={item.imageUrl}
                            alt="Ảnh hiện trường"
                            onClick={() => onPreviewImage(item.imageUrl)}
                            className="w-full h-36 object-cover rounded-lg border border-slate-200 cursor-zoom-in hover:opacity-95 transition"
                          />
                        </div>
                      )}
                      {item.resolvedImageUrl && (
                        <div className="relative">
                          <span className="absolute top-1.5 left-1.5 bg-emerald-600/90 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                            Sau sửa chữa
                          </span>
                          <img
                            src={item.resolvedImageUrl}
                            alt="Ảnh nghiệm thu"
                            onClick={() => onPreviewImage(item.resolvedImageUrl)}
                            className="w-full h-36 object-cover rounded-lg border border-emerald-300 cursor-zoom-in hover:opacity-95 transition"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="bg-slate-50 p-3 rounded-lg mt-3 text-xs space-y-1.5 border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Căn hộ phản ánh:</span>
                      <span className="font-bold text-slate-700">{item.apartment?.code}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Danh mục:</span>
                      <span className="font-semibold text-slate-700">{item.category?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kỹ thuật phụ trách:</span>
                      <span className="font-semibold text-indigo-600">{item.assignee?.fullName || 'Chưa phân công'}</span>
                    </div>
                    <div className="flex justify-between items-center pt-1.5 border-t">
                      <span className="text-slate-500">Cam kết SLA:</span>
                      {isFinished ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Hoàn thành đúng quy trình
                        </span>
                      ) : item.slaStatus === 'EXPIRED' ? (
                        <span className="text-red-600 font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Trễ hạn ({Math.abs(item.remainingHours)}h)
                        </span>
                      ) : (
                        <span className="text-amber-600 font-semibold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Còn {item.remainingHours} giờ
                        </span>
                      )}
                    </div>
                  </div>

                  {item.history?.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-dashed">
                      <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mb-1">
                        <History className="w-3 h-3" /> Lịch sử xử lý:
                      </div>
                      <div className="space-y-1 max-h-24 overflow-y-auto text-[11px] text-slate-600">
                        {item.history.map((h: any) => (
                          <div key={h.id} className="flex justify-between">
                            <span>• <strong>{h.actor?.fullName}:</strong> {h.note}</span>
                            <span className="text-slate-400">
                              {new Date(h.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t flex justify-between items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">{item.status}</span>

                  {isManagement && (
                    <div className="flex items-center gap-2">
                      {item.status === 'SUBMITTED' && (
                        <>
                          <select
                            id={`staff-${item.id}`}
                            className="border rounded text-xs py-1 px-2 bg-white"
                            defaultValue={staffs[0]?.id || ''}
                          >
                            {staffs.map((st) => (
                              <option key={st.id} value={st.id}>{st.fullName}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => {
                              const selectEl = document.getElementById(`staff-${item.id}`) as HTMLSelectElement;
                              handleUpdateComplaint(item.id, 'IN_PROGRESS', selectEl?.value, 'BQL tiếp nhận và điều phối kỹ thuật viên');
                            }}
                            className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded font-semibold hover:bg-indigo-700"
                          >
                            Giao việc
                          </button>
                        </>
                      )}
                      {item.status === 'IN_PROGRESS' && (
                        <button
                          onClick={() => handleUpdateComplaint(item.id, 'RESOLVED', undefined, 'BQL xác nhận đã khắc phục xong')}
                          className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded font-semibold hover:bg-emerald-700"
                        >
                          Nghiệm thu
                        </button>
                      )}
                    </div>
                  )}

                  {isStaff && item.status === 'IN_PROGRESS' && (
                    <button
                      onClick={() => setResolveModalItem(item)}
                      className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded font-semibold hover:bg-emerald-700"
                    >
                      Báo cáo Hoàn thành
                    </button>
                  )}

                  {isResident && item.status === 'RESOLVED' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateComplaint(item.id, 'IN_PROGRESS', undefined, 'Cư dân yêu cầu kiểm tra lại')}
                        className="text-xs bg-amber-100 text-amber-700 px-2.5 py-1.5 rounded font-semibold hover:bg-amber-200"
                      >
                        Chưa đạt (Mở lại)
                      </button>
                      <button
                        onClick={() => handleUpdateComplaint(item.id, 'CLOSED', undefined, 'Cư dân hài lòng và xác nhận đóng phiếu')}
                        className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded font-semibold hover:bg-indigo-700"
                      >
                        Xác nhận Đóng phiếu
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL BÁO CÁO HOÀN THÀNH CỦA KỸ THUẬT VIÊN */}
      {resolveModalItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleStaffSubmitResolve}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-base text-slate-800">
                Báo cáo Hoàn thành ({resolveModalItem.code})
              </h3>
              <button
                type="button"
                onClick={() => {
                  setResolveModalItem(null);
                  setResolveFile(null);
                  setResolvePreview(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Nội dung kết quả sửa chữa</label>
              <textarea
                required
                rows={3}
                value={resolveNote}
                onChange={(e) => setResolveNote(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
                placeholder="Mô tả công việc đã xử lý..."
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Ảnh chụp kết quả sau sửa chữa (Khuyến khích)
              </label>
              <label className="cursor-pointer inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 transition">
                <Camera className="w-4 h-4 text-emerald-600" />
                Chọn ảnh nghiệm thu từ máy
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setResolveFile(file);
                    setResolvePreview(file ? URL.createObjectURL(file) : null);
                  }}
                />
              </label>
              {resolvePreview && (
                <div className="mt-2 relative inline-block">
                  <img src={resolvePreview} alt="Xem trước" className="h-32 rounded-lg border object-cover" />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setResolveModalItem(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Xác nhận Hoàn tất
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}