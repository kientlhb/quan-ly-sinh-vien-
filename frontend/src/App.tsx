import React, { useState, useEffect } from 'react';
import api from './services/api';
import {
  Building, Clock, AlertTriangle, CheckCircle, LayoutDashboard,
  Home, Users, Receipt, Wrench, Plus, LogOut, UserCheck, QrCode, X, History, Camera, Megaphone, Trash2
} from 'lucide-react';

type TabType = 'DASHBOARD' | 'APARTMENTS' | 'RESIDENTS' | 'INVOICES' | 'COMPLAINTS' | 'ANNOUNCEMENTS';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('manager@ctx.vn');
  const [password, setPassword] = useState('password123');
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');

  // Dữ liệu hệ thống
  const [stats, setStats] = useState<any>(null);
  const [apartments, setApartments] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [staffs, setStaffs] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [period, setPeriod] = useState('2026-12');

  // Modal VietQR, Xem ảnh phóng to & Thông báo nổi (Toast)
  const [qrInvoice, setQrInvoice] = useState<any>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal báo cáo hoàn thành của Kỹ thuật viên
  const [resolveModalItem, setResolveModalItem] = useState<any>(null);
  const [resolveNote, setResolveNote] = useState('Đã kiểm tra và khắc phục xong sự cố');
  const [resolveFile, setResolveFile] = useState<File | null>(null);
  const [resolvePreview, setResolvePreview] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Form thêm Căn hộ
  const [newAptCode, setNewAptCode] = useState('');
  const [newAptFloor, setNewAptFloor] = useState('10');
  const [newAptArea, setNewAptArea] = useState('80');

  // Form thêm Cư dân
  const [resName, setResName] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resAptId, setResAptId] = useState('');

  // Bảng tin và Thông báo
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementContent, setAnnouncementContent] = useState('');
  const [announcementIsUrgent, setAnnouncementIsUrgent] = useState(false);

  // Form gửi phản ánh & Ảnh đính kèm (Cư dân)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('ctx_token');
    if (token) {
      api.get('/auth/me').then((res) => setUser(res.data.data)).catch(() => localStorage.clear());
    }
  }, []);

  useEffect(() => {
    if (user) loadAllData();
  }, [user]);

  const loadAllData = async () => {
    try {
      const [cRes, invRes, catRes, annRes] = await Promise.all([
        api.get('/complaints'),
        api.get('/invoices'),
        api.get('/management/complaint-categories'),
        api.get('/announcements'),
      ]);
      setComplaints(cRes.data.data);
      setInvoices(invRes.data.data);
      setCategories(catRes.data.data);
      setAnnouncements(annRes.data.data);
      if (catRes.data.data.length > 0 && !categoryId) {
        setCategoryId(catRes.data.data[0].id);
      }

      if (user?.role === 'MANAGER' || user?.role === 'ADMIN') {
        const [sRes, aptRes, resRes, staffRes] = await Promise.all([
          api.get('/reports/dashboard'),
          api.get('/management/apartments'),
          api.get('/management/residents'),
          api.get('/management/staffs'),
        ]);
        setStats(sRes.data.data);
        setApartments(aptRes.data.data);
        setResidents(resRes.data.data);
        setStaffs(staffRes.data.data);
      }
    } catch (error) {
      console.error('Lỗi tải dữ liệu:', error);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('ctx_token', res.data.data.token);
      setUser(res.data.data.user);
      showToast(`Chào mừng ${res.data.data.user.fullName} quay trở lại!`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Đăng nhập thất bại', 'error');
    }
  };

  const handleCreateApartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/management/apartments', {
        code: newAptCode,
        floorNumber: newAptFloor,
        areaM2: newAptArea,
      });
      setNewAptCode('');
      loadAllData();
      showToast('Đã thêm căn hộ mới thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tạo căn hộ', 'error');
    }
  };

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
      loadAllData();
      showToast('Đã thêm hồ sơ cư dân thành công (Mật khẩu: password123)');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi thêm cư dân', 'error');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/announcements', {
        title: announcementTitle,
        content: announcementContent,
        isUrgent: announcementIsUrgent,
      });
      setAnnouncementTitle('');
      setAnnouncementContent('');
      setAnnouncementIsUrgent(false);
      loadAllData();
      showToast('Đã đăng thông báo mới thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi đăng thông báo', 'error');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await api.delete(`/announcements/${id}`);
      loadAllData();
      showToast('Đã gỡ thông báo thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi xóa thông báo', 'error');
    }
  };

  const handleGenerateInvoices = async () => {
    try {
      const res = await api.post('/invoices/generate', { period });
      showToast(res.data.message);
      loadAllData();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tạo hóa đơn', 'error');
    }
  };

  const handlePayInvoice = async (id: string) => {
    if (!window.confirm('Xác nhận căn hộ đã thanh toán đủ hóa đơn này?')) return;
    try {
      await api.patch(`/invoices/${id}/pay`);
      loadAllData();
      showToast('Đã xác nhận thanh toán hóa đơn thành công!');
    } catch (err: any) {
      showToast('Lỗi cập nhật thanh toán', 'error');
    }
  };

  const handleUpdateComplaint = async (id: string, status: string, assigneeId?: string, customNote?: string) => {
    try {
      await api.patch(`/complaints/${id}/status`, { status, assigneeId, note: customNote });
      loadAllData();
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
      if (resolveFile) {
        formData.append('resolvedImage', resolveFile);
      }

      await api.patch(`/complaints/${resolveModalItem.id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setResolveModalItem(null);
      setResolveNote('Đã kiểm tra và khắc phục xong sự cố');
      setResolveFile(null);
      setResolvePreview(null);
      loadAllData();
      showToast('Đã gửi báo cáo hoàn thành kèm ảnh nghiệm thu!');
    } catch (err: any) {
      showToast('Lỗi khi gửi báo cáo hoàn thành', 'error');
    }
  };

  const handleCreateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const aptId = user.apartments?.[0]?.apartmentId;
      if (!aptId) return showToast('Tài khoản chưa được gán căn hộ!', 'error');

      const formData = new FormData();
      formData.append('apartmentId', aptId);
      formData.append('title', title);
      formData.append('description', description);
      if (categoryId) {
        formData.append('categoryId', categoryId);
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setTitle('');
      setDescription('');
      setImageFile(null);
      setImagePreview(null);
      loadAllData();
      showToast('Đã gửi phản ánh thành công! Ban Quản Lý sẽ sớm tiếp nhận xử lý.');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi gửi phản ánh', 'error');
    }
  };

  const isManagement = user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const isStaff = user?.role === 'STAFF';
  const isResident = user?.role === 'RESIDENT';

  return (
    <>
      {/* ================= MÀN HÌNH ĐĂNG NHẬP ================= */}
      {!user ? (
        <div className="min-h-screen flex items-center justify-center bg-slate-200 p-4">
          <form onSubmit={handleLogin} className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
            <div className="flex items-center gap-2.5 mb-6 text-indigo-700">
              <Building className="w-8 h-8" />
              <h1 className="text-xl font-bold">Chung cư CTX Management</h1>
            </div>
            <div className="mb-4">
              <label className="text-sm font-semibold">Tài khoản (Email)</label>
              <input className="w-full border px-3 py-2 rounded-lg mt-1 text-sm" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="mb-6">
              <label className="text-sm font-semibold">Mật khẩu</label>
              <input type="password" className="w-full border px-3 py-2 rounded-lg mt-1 text-sm" value={password} onChange={(e) => setPassword(e.target.value)} />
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
      ) : (
        /* ================= GIAO DIỆN CHÍNH ================= */
        <div className="min-h-screen flex bg-slate-100">
          {/* SIDEBAR TRÁI (Chỉ hiện với Ban Quản Lý / Admin) */}
          {isManagement && (
            <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0">
              <div>
                <div className="p-5 flex items-center gap-2.5 text-white border-b border-slate-800">
                  <Building className="w-7 h-7 text-indigo-400" />
                  <div>
                    <div className="font-bold text-base leading-tight">CTX COMPLEX</div>
                    <div className="text-[11px] text-slate-400">Hệ thống Quản trị BQL</div>
                  </div>
                </div>

                <nav className="p-3 space-y-1">
                  <button
                    onClick={() => setActiveTab('DASHBOARD')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      activeTab === 'DASHBOARD' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4" /> Tổng quan & Báo cáo
                  </button>
                  <button
                    onClick={() => setActiveTab('ANNOUNCEMENTS')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      activeTab === 'ANNOUNCEMENTS' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                    }`}
                  >
                    <Megaphone className="w-4 h-4" /> Bảng tin Tòa nhà
                  </button>
                  <button
                    onClick={() => setActiveTab('APARTMENTS')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      activeTab === 'APARTMENTS' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                    }`}
                  >
                    <Home className="w-4 h-4" /> Quản lý Căn hộ
                  </button>
                  <button
                    onClick={() => setActiveTab('RESIDENTS')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      activeTab === 'RESIDENTS' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                    }`}
                  >
                    <Users className="w-4 h-4" /> Quản lý Cư dân
                  </button>
                  <button
                    onClick={() => setActiveTab('INVOICES')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      activeTab === 'INVOICES' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                    }`}
                  >
                    <Receipt className="w-4 h-4" /> Phí & Hóa đơn
                  </button>
                  <button
                    onClick={() => setActiveTab('COMPLAINTS')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      activeTab === 'COMPLAINTS' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                    }`}
                  >
                    <Wrench className="w-4 h-4" /> Phản ánh & SLA
                  </button>
                </nav>
              </div>

              <div className="p-4 border-t border-slate-800">
                <div className="text-xs text-slate-400 mb-2">Tài khoản: <strong className="text-white">{user.fullName}</strong></div>
                <button
                  onClick={() => { localStorage.clear(); setUser(null); }}
                  className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-red-600 text-white py-2 rounded-lg text-xs font-semibold transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                </button>
              </div>
            </aside>
          )}

          {/* NỘI DUNG CHÍNH */}
          <div className="flex-1 flex flex-col">
            {!isManagement && (
              <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-2 text-indigo-700 font-bold text-lg">
                  <Building className="w-6 h-6" />
                  {isStaff ? 'Cổng Kỹ Thuật Viên Bảo Trì CTX' : 'Cổng Thông Tin Cư Dân CTX'}
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium">
                    {user.fullName} <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold">({user.role})</span>
                  </span>
                  <button
                    onClick={() => { localStorage.clear(); setUser(null); }}
                    className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded-lg font-semibold hover:bg-red-200"
                  >
                    Đăng xuất
                  </button>
                </div>
              </header>
            )}

            <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
              {/* BANNER BẢNG TIN DÀNH CHO CƯ DÂN & KỸ THUẬT VIÊN */}
              {!isManagement && announcements.length > 0 && (
                <section className="bg-white rounded-xl border border-indigo-200 shadow-sm p-5 space-y-3">
                  <div className="flex items-center gap-2 text-indigo-700 font-bold text-base">
                    <Megaphone className="w-5 h-5" /> Bảng tin & Thông báo từ Ban Quản Lý
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className={`p-4 rounded-xl border ${
                          ann.isUrgent
                            ? 'bg-red-50/70 border-red-300'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <h4 className={`font-bold text-sm ${ann.isUrgent ? 'text-red-700' : 'text-slate-800'}`}>
                            {ann.isUrgent && (
                              <span className="inline-block bg-red-600 text-white text-[10px] px-2 py-0.5 rounded mr-2 uppercase">
                                Khẩn cấp
                              </span>
                            )}
                            {ann.title}
                          </h4>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {new Date(ann.createdAt).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{ann.content}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* ================= TAB 1: DASHBOARD TỔNG QUAN (BQL) ================= */}
              {isManagement && activeTab === 'DASHBOARD' && stats && (
                <>
                  <h1 className="text-2xl font-bold text-slate-800">Tổng quan Vận hành Tòa nhà</h1>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                      <span className="text-xs text-slate-500 font-medium">Quy mô Căn hộ / Cư dân</span>
                      <p className="text-2xl font-bold mt-1 text-slate-800">{stats.totalApartments} căn / {stats.totalResidents} người</p>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                      <span className="text-xs text-slate-500 font-medium">Sự cố đang xử lý</span>
                      <p className="text-2xl font-bold mt-1 text-amber-600">{stats.openComplaints}</p>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-red-200 bg-red-50/40 shadow-sm">
                      <span className="text-xs text-red-600 font-semibold">Vi phạm SLA trễ hạn</span>
                      <p className="text-2xl font-bold mt-1 text-red-600">{stats.overdueComplaints}</p>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                      <span className="text-xs text-slate-500 font-medium">Công nợ chưa thu</span>
                      <p className="text-2xl font-bold mt-1 text-indigo-600">
                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.totalDebt)}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-slate-800">Phát hành Kỳ phí Hàng tháng Tự động</h3>
                      <p className="text-xs text-slate-500">Tính phí quản lý theo diện tích từng căn hộ đang có người ở và chống phát hành trùng</p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        className="border px-3 py-2 rounded-lg text-sm font-mono w-32"
                        placeholder="YYYY-MM"
                      />
                      <button
                        onClick={handleGenerateInvoices}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700"
                      >
                        Tạo hóa đơn kỳ {period}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* ================= TAB BẢNG TIN & THÔNG BÁO (BQL) ================= */}
              {isManagement && activeTab === 'ANNOUNCEMENTS' && (
                <div className="space-y-6">
                  <h1 className="text-2xl font-bold text-slate-800">Bảng tin & Thông báo Cư dân</h1>

                  <form onSubmit={handleCreateAnnouncement} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        required
                        value={announcementTitle}
                        onChange={(e) => setAnnouncementTitle(e.target.value)}
                        placeholder="Tiêu đề thông báo (VD: Lịch tạm ngưng cấp nước bảo trì bồn chứa)"
                        className="flex-1 min-w-[260px] border px-3 py-2 rounded-lg text-sm"
                      />
                      <label className="flex items-center gap-2 text-xs font-semibold text-red-600 cursor-pointer bg-red-50 px-3 py-2 rounded-lg border border-red-200">
                        <input
                          type="checkbox"
                          checked={announcementIsUrgent}
                          onChange={(e) => setAnnouncementIsUrgent(e.target.checked)}
                        />
                        Đánh dấu Tin khẩn cấp
                      </label>
                    </div>

                    <textarea
                      required
                      rows={3}
                      value={announcementContent}
                      onChange={(e) => setAnnouncementContent(e.target.value)}
                      placeholder="Nhập nội dung chi tiết thông báo gửi tới cư dân..."
                      className="w-full border px-3 py-2 rounded-lg text-sm"
                    />

                    <button className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700">
                      Đăng thông báo
                    </button>
                  </form>

                  <div className="space-y-3">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className={`bg-white p-4 rounded-xl border flex justify-between items-start gap-4 shadow-sm ${
                          ann.isUrgent ? 'border-red-300 bg-red-50/30' : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            {ann.isUrgent && (
                              <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                                KHẨN CẤP
                              </span>
                            )}
                            <h4 className="font-bold text-slate-800 text-sm">{ann.title}</h4>
                            <span className="text-xs text-slate-400">
                              • {new Date(ann.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1.5">{ann.content}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition"
                          title="Gỡ thông báo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= TAB 2: QUẢN LÝ CĂN HỘ (BQL) ================= */}
              {isManagement && activeTab === 'APARTMENTS' && (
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
              )}

              {/* ================= TAB 3: QUẢN LÝ CƯ DÂN (BQL) ================= */}
              {isManagement && activeTab === 'RESIDENTS' && (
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
              )}

              {/* ================= TAB 4: HÓA ĐƠN & THANH TOÁN (BQL & CƯ DÂN) ================= */}
              {((isManagement && activeTab === 'INVOICES') || isResident) && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-slate-800">
                    {isResident ? 'Hóa đơn Phí dịch vụ Căn hộ' : 'Quản lý Hóa đơn & Đối soát Thanh toán'}
                  </h2>
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
                        <tr>
                          <th className="p-4">Mã Hóa Đơn</th>
                          <th className="p-4">Căn Hộ</th>
                          <th className="p-4">Kỳ Phí</th>
                          <th className="p-4">Chi Tiết Khoản Thu</th>
                          <th className="p-4">Tổng Tiền</th>
                          <th className="p-4">Trạng Thái</th>
                          <th className="p-4 text-right">Thao Tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-slate-700">
                        {invoices.map((inv) => (
                          <tr key={inv.id} className="hover:bg-slate-50">
                            <td className="p-4 font-mono text-xs font-bold">{inv.code}</td>
                            <td className="p-4 font-semibold">{inv.apartment?.code}</td>
                            <td className="p-4">{inv.period}</td>
                            <td className="p-4 text-xs text-slate-500">
                              {inv.items?.map((it: any) => it.description).join(', ')}
                            </td>
                            <td className="p-4 font-bold text-slate-900">
                              {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(inv.totalAmount))}
                            </td>
                            <td className="p-4">
                              <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                                inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                              }`}>
                                {inv.status === 'PAID' ? 'ĐÃ THANH TOÁN' : 'CHỜ THANH TOÁN'}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              {inv.status !== 'PAID' ? (
                                isManagement ? (
                                  <button
                                    onClick={() => handlePayInvoice(inv.id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold"
                                  >
                                    Xác nhận đã thu
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setQrInvoice(inv)}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1"
                                  >
                                    <QrCode className="w-3.5 h-3.5" /> Thanh toán VietQR
                                  </button>
                                )
                              ) : (
                                <span className="text-xs text-slate-400 italic">Hoàn tất</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ================= TAB 5: PHẢN ÁNH & SLA (BQL, KỸ THUẬT, CƯ DÂN) ================= */}
              {((isManagement && activeTab === 'COMPLAINTS') || isStaff || isResident) && (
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

                        {/* CHỌN ẢNH TRỰC TIẾP TỪ MÁY TÍNH & XEM TRƯỚC */}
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

                              {/* HIỂN THỊ ẢNH TRƯỚC XỬ LÝ & SAU SỬA CHỮA (BẤM ĐỂ PHÓNG TO) */}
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
                                        onClick={() => setPreviewImageUrl(item.imageUrl)}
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
                                        onClick={() => setPreviewImageUrl(item.resolvedImageUrl)}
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

                              {/* Nhật ký lịch sử xử lý */}
                              {item.history?.length > 0 && (
                                <div className="mt-3 pt-2 border-t border-dashed">
                                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mb-1">
                                    <History className="w-3 h-3" /> Lịch sử xử lý:
                                  </div>
                                  <div className="space-y-1 max-h-24 overflow-y-auto text-[11px] text-slate-600">
                                    {item.history.map((h: any) => (
                                      <div key={h.id} className="flex justify-between">
                                        <span>• <strong>{h.actor?.fullName}:</strong> {h.note}</span>
                                        <span className="text-slate-400">{new Date(h.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Khu vực nút hành động theo từng vai trò */}
                            <div className="mt-4 pt-3 border-t flex justify-between items-center gap-2">
                              <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">{item.status}</span>

                              {/* 1. Hành động của Ban Quản Lý */}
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

                              {/* 2. Hành động của Kỹ thuật viên (STAFF) */}
                              {isStaff && item.status === 'IN_PROGRESS' && (
                                <button
                                  onClick={() => setResolveModalItem(item)}
                                  className="text-xs bg-emerald-600 text-white px-3 py-1.5 rounded font-semibold hover:bg-emerald-700"
                                >
                                  Báo cáo Hoàn thành
                                </button>
                              )}

                              {/* 3. Hành động của Cư dân (RESIDENT) */}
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
                </div>
              )}
            </main>
          </div>
        </div>
      )}

      {/* MODAL BÁO CÁO HOÀN THÀNH & TẢI ẢNH NGHIỆM THU (KỸ THUẬT VIÊN) */}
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

      {/* MODAL XEM ẢNH HIỆN TRƯỜNG PHÓNG TO */}
      {previewImageUrl && (
        <div
          onClick={() => setPreviewImageUrl(null)}
          className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full flex flex-col items-center"
          >
            <button
              onClick={() => setPreviewImageUrl(null)}
              className="self-end mb-2 bg-white text-slate-800 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-lg transition"
            >
              <X className="w-4 h-4" /> Đóng ảnh
            </button>
            <img
              src={previewImageUrl}
              alt="Chi tiết hiện trường"
              className="max-h-[82vh] w-auto object-contain rounded-xl shadow-2xl border border-white/20"
            />
          </div>
        </div>
      )}

      {/* MODAL THANH TOÁN VIETQR ĐỘNG CHO CƯ DÂN */}
      {qrInvoice && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl relative text-center">
            <button
              onClick={() => setQrInvoice(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-bold text-lg text-slate-800">Thanh toán Hóa đơn VietQR</h3>
            <p className="text-xs text-slate-500 mt-1">Quét mã bằng ứng dụng Ngân hàng bất kỳ</p>

            <div className="my-4 bg-slate-50 p-3 rounded-xl border inline-block">
              <img
                src={`https://img.vietqr.io/image/MB-0901000001-compact2.png?amount=${Number(qrInvoice.totalAmount)}&addInfo=${encodeURIComponent(qrInvoice.code)}&accountName=BQL%20CHUNG%20CU%20CTX`}
                alt="VietQR Code"
                className="w-56 h-56 object-contain mx-auto"
              />
            </div>

            <div className="bg-indigo-50 p-3 rounded-lg text-xs text-left space-y-1 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã hóa đơn:</span>
                <span className="font-mono font-bold text-indigo-700">{qrInvoice.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số tiền thanh toán:</span>
                <span className="font-bold text-red-600">
                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(qrInvoice.totalAmount))}
                </span>
              </div>
            </div>

            <button
              onClick={() => setQrInvoice(null)}
              className="w-full bg-slate-800 text-white py-2 rounded-lg text-sm font-semibold hover:bg-slate-900"
            >
              Đóng cửa sổ
            </button>
          </div>
        </div>
      )}

      {/* THÔNG BÁO NỔI (TOAST NOTIFICATION) */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-red-600 text-white border-red-500'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className="w-5 h-5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 opacity-80 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}