import React, { useState, useEffect } from 'react';
import api from './services/api';
import {
  Building, AlertTriangle, CheckCircle, LayoutDashboard,
  Home, Users, Receipt, Wrench, LogOut, X, Megaphone, KeyRound, ShieldCheck, Search
} from 'lucide-react';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AnnouncementsPage, { AnnouncementBanner } from './pages/AnnouncementsPage';
import ApartmentsPage from './pages/ApartmentsPage';
import ResidentsPage from './pages/ResidentsPage';
import InvoicesPage from './pages/InvoicesPage';
import ComplaintsPage from './pages/ComplaintsPage';
import UsersPage from './pages/UsersPage';

type TabType =
  | 'DASHBOARD'
  | 'APARTMENTS'
  | 'RESIDENTS'
  | 'INVOICES'
  | 'COMPLAINTS'
  | 'ANNOUNCEMENTS'
  | 'USERS';

// =========================================================================
// CẤU HÌNH TÀI KHOẢN NGÂN HÀNG NHẬN THANH TOÁN VIETQR CỦA BẠN
// Mã ngân hàng phổ biến: MB, VCB, TCB, BIDV, ICB (VietinBank), ACB, TPB, VPB
// =========================================================================
const BANK_CONFIG = {
  bankId: 'MB',
  accountNo: '0946892616',
  accountName: 'NGUYEN HONG KIEN',
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<TabType>('DASHBOARD');

  // Dữ liệu hệ thống dùng chung
  const [stats, setStats] = useState<any>(null);
  const [apartments, setApartments] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [staffs, setStaffs] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  // Modal Tra cứu thông tin cư dân, VietQR, Xem ảnh phóng to, Đổi mật khẩu & Toast
  const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
  const [qrInvoice, setQrInvoice] = useState<any>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const token = localStorage.getItem('ctx_token');
    if (token) {
      api.get('/auth/me').then((res) => setUser(res.data.data)).catch(() => localStorage.clear());
    }
  }, []);

  useEffect(() => {
    if (user) {
      if (user.role !== 'ADMIN' && activeTab === 'USERS') {
        setActiveTab('DASHBOARD');
      }
      loadAllData();
    }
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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return showToast('Mật khẩu mới và xác nhận mật khẩu không khớp!', 'error');
    }
    if (newPassword.length < 6) {
      return showToast('Mật khẩu mới phải có ít nhất 6 ký tự!', 'error');
    }

    setIsChangingPass(true);
    try {
      const res = await api.patch('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setIsPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast(res.data.message || 'Đổi mật khẩu thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Không thể đổi mật khẩu', 'error');
    } finally {
      setIsChangingPass(false);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isManagement = user?.role === 'MANAGER' || user?.role === 'ADMIN';
  const isStaff = user?.role === 'STAFF';
  const isResident = user?.role === 'RESIDENT';

  // Tính số tiền cần thanh toán còn lại cho VietQR
  const qrRemainingAmount = qrInvoice
    ? Math.max(0, Number(qrInvoice.totalAmount) - Number(qrInvoice.paidAmount || 0))
    : 0;

  return (
    <>
      {!user ? (
        <LoginPage onLoginSuccess={setUser} showToast={showToast} />
      ) : (
        <div className="min-h-screen flex bg-slate-100">
          {/* SIDEBAR TRÁI CỐ ĐỊNH (Ban Quản Lý / Admin) */}
          {isManagement && (
            <aside className="w-64 h-screen sticky top-0 bg-slate-900 text-slate-300 flex flex-col justify-between shrink-0">
              <div className="overflow-y-auto">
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
                  {isAdmin && (
                    <button
                      onClick={() => setActiveTab('USERS')}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                        activeTab === 'USERS' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" /> Quản lý Tài khoản
                    </button>
                  )}
                </nav>
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-900 space-y-2.5">
                <div className="text-xs text-slate-400 flex items-center justify-between gap-2">
                  <span className="truncate">
                    Tài khoản: <strong className="text-white">{user.fullName}</strong>
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700 shrink-0">
                    {String(user.role || 'UNKNOWN')}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-indigo-600 text-white py-2 rounded-lg text-xs font-semibold transition"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Đổi MK
                  </button>
                  <button
                    onClick={() => { localStorage.clear(); setUser(null); }}
                    className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-red-600 text-white py-2 rounded-lg text-xs font-semibold transition"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                  </button>
                </div>
              </div>
            </aside>
          )}

          {/* NỘI DUNG CHÍNH */}
          <div className="flex-1 flex flex-col min-w-0">
            {!isManagement && (
              <header className="sticky top-0 z-30 bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-2 text-indigo-700 font-bold text-lg">
                  <Building className="w-6 h-6" />
                  {isStaff ? 'Cổng Kỹ Thuật Viên Bảo Trì CTX' : 'Cổng Thông Tin Cư Dân CTX'}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">
                    {user.fullName}{' '}
                    <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold font-mono">
                      ({String(user.role || 'UNKNOWN')})
                    </span>
                  </span>
                  <button
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Đổi mật khẩu
                  </button>
                  <button
                    onClick={() => { localStorage.clear(); setUser(null); }}
                    className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded-lg font-semibold hover:bg-red-200 transition"
                  >
                    Đăng xuất
                  </button>
                </div>
              </header>
            )}

            <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
              {!isManagement && <AnnouncementBanner announcements={announcements} />}

              {/* NÚT TRA CỨU THÔNG TIN CÁ NHÂN & CĂN HỘ CHO CƯ DÂN */}
              {isResident && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3.5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-xs text-slate-500">
                    Cần xem nhanh thông tin cá nhân hoặc căn hộ thuộc quyền truy cập?
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsLookupModalOpen(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Search className="w-3.5 h-3.5" /> Tra cứu thông tin cá nhân & Căn hộ
                  </button>
                </div>
              )}

              {isManagement && activeTab === 'DASHBOARD' && (
                <DashboardPage
                  stats={stats}
                  complaints={complaints}
                  invoices={invoices}
                  onNavigateTab={setActiveTab}
                  onRefresh={loadAllData}
                  showToast={showToast}
                />
              )}

              {isManagement && activeTab === 'ANNOUNCEMENTS' && (
                <AnnouncementsPage announcements={announcements} onRefresh={loadAllData} showToast={showToast} />
              )}

              {isManagement && activeTab === 'APARTMENTS' && (
                
                <ApartmentsPage
                  apartments={apartments}
                  residents={residents}
                  onRefresh={loadAllData}
                  showToast={showToast}
                />
              )}

              {isManagement && activeTab === 'RESIDENTS' && (
                <ResidentsPage
                  residents={residents}
                  apartments={apartments}
                  onRefresh={loadAllData}
                  showToast={showToast}
                />
              )}

              {((isManagement && activeTab === 'INVOICES') || isResident) && (
                <InvoicesPage
                  invoices={invoices}
                  isManagement={isManagement}
                  isResident={isResident}
                  onSelectQr={setQrInvoice}
                  onRefresh={loadAllData}
                  showToast={showToast}
                />
              )}

              {((isManagement && activeTab === 'COMPLAINTS') || isStaff || isResident) && (
                <ComplaintsPage
                  user={user}
                  complaints={complaints}
                  categories={categories}
                  staffs={staffs}
                  isManagement={isManagement}
                  isStaff={isStaff}
                  isResident={isResident}
                  onPreviewImage={setPreviewImageUrl}
                  onRefresh={loadAllData}
                  showToast={showToast}
                />
              )}

              {isAdmin && activeTab === 'USERS' && (
                <UsersPage currentUserId={user.id} showToast={showToast} />
              )}
            </main>
          </div>
        </div>
      )}

      {/* MODAL TRA CỨU THÔNG TIN CÁ NHÂN & CĂN HỘ (CƯ DÂN) */}
      {isLookupModalOpen && user && (
        <div
          onClick={() => setIsLookupModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Tra cứu Thông tin Cư dân</h3>
                <p className="text-xs text-slate-500">
                  Thông tin cá nhân và căn hộ thuộc phạm vi được phép truy cập
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLookupModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                <p className="font-bold uppercase text-slate-500 text-[11px]">Thông tin cá nhân</p>
                <p>
                  <span className="text-slate-500">Họ và tên:</span>{' '}
                  <strong className="text-slate-800">{user.fullName}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Email:</span>{' '}
                  <span className="text-slate-700">{user.email}</span>
                </p>
                <p>
                  <span className="text-slate-500">Số điện thoại:</span>{' '}
                  <span className="text-slate-700">{user.phoneNumber || '—'}</span>
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <p className="font-bold uppercase text-slate-500 text-[11px]">Căn hộ thuộc phạm vi truy cập</p>
                {user.apartments?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {user.apartments.map((item: any) => (
                      <div
                        key={item.id || item.apartmentId}
                        className="bg-white border border-indigo-100 rounded-lg px-2.5 py-1.5 shadow-sm"
                      >
                        <span className="font-bold text-indigo-700">
                          Căn {item.apartment?.code || item.apartmentId}
                        </span>
                        {item.apartment?.areaM2 && (
                          <span className="text-slate-500 ml-1.5">({item.apartment.areaM2} m²)</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 italic">Tài khoản hiện chưa được gắn căn hộ nào.</p>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setIsLookupModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ĐỔI MẬT KHẨU */}
      {isPasswordModalOpen && (
        <div
          onClick={() => !isChangingPass && setIsPasswordModalOpen(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <form
            onSubmit={handleChangePassword}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-100"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Đổi mật khẩu tài khoản</h3>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                disabled={isChangingPass}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Mật khẩu hiện tại</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm"
                placeholder="Nhập mật khẩu hiện tại (VD: password123)"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Mật khẩu mới (tối thiểu 6 ký tự)</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm"
                placeholder="Nhập mật khẩu mới"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Xác nhận mật khẩu mới</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border px-3 py-2 rounded-lg text-sm"
                placeholder="Nhập lại mật khẩu mới"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                disabled={isChangingPass}
                onClick={() => setIsPasswordModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isChangingPass}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
              >
                {isChangingPass ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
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
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-4xl w-full flex flex-col items-center">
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
                src={`https://img.vietqr.io/image/${BANK_CONFIG.bankId}-${BANK_CONFIG.accountNo}-compact2.png?amount=${qrRemainingAmount}&addInfo=${encodeURIComponent(qrInvoice.code)}&accountName=${encodeURIComponent(BANK_CONFIG.accountName)}`}
                alt="VietQR Code"
                className="w-56 h-56 object-contain mx-auto"
              />
            </div>

            <div className="bg-indigo-50 p-3 rounded-lg text-xs text-left space-y-1.5 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Chủ tài khoản:</span>
                <span className="font-bold text-slate-800">{BANK_CONFIG.accountName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số tài khoản ({BANK_CONFIG.bankId}):</span>
                <span className="font-mono font-bold text-slate-800">{BANK_CONFIG.accountNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nội dung CK:</span>
                <span className="font-mono font-bold text-indigo-700">{qrInvoice.code}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-indigo-100">
                <span className="text-slate-500">Số tiền thanh toán:</span>
                <span className="font-bold text-red-600">
                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(qrRemainingAmount)}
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