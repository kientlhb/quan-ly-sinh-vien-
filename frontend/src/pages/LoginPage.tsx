import React, { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Home,
  FileText,
  Megaphone,
  Bell,
  Users,
  X,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import api from '../services/api';

interface LoginPageProps {
  onLoginSuccess: (user: any) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const REMEMBERED_EMAIL_KEY = 'ctx_remembered_email';

export default function LoginPage({ onLoginSuccess, showToast }: LoginPageProps) {
  const [email, setEmail] = useState('manager@ctx.vn');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State cho modal Quên mật khẩu qua Gmail + OTP
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotConfirmPass, setForgotConfirmPass] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isResettingPass, setIsResettingPass] = useState(false);

  const [showContactModal, setShowContactModal] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY);
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const openForgotModal = () => {
    setForgotEmail(email || '');
    setForgotOtp('');
    setForgotNewPass('');
    setForgotConfirmPass('');
    setOtpSent(false);
    setShowForgotModal(true);
  };

  const handleSendForgotOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingOtp(true);
    try {
      const res = await api.post('/auth/forgot-password', {
        email: forgotEmail.trim(),
      });
      setOtpSent(true);
      showToast(res.data.message || 'Đã gửi mã xác nhận về Gmail!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Không thể gửi mã xác nhận', 'error');
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleResetPasswordWithOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotNewPass !== forgotConfirmPass) {
      return showToast('Mật khẩu mới và xác nhận mật khẩu không khớp!', 'error');
    }
    if (forgotNewPass.length < 6) {
      return showToast('Mật khẩu mới phải có ít nhất 6 ký tự!', 'error');
    }

    setIsResettingPass(true);
    try {
      const res = await api.post('/auth/reset-password', {
        email: forgotEmail.trim(),
        otp: forgotOtp.trim(),
        newPassword: forgotNewPass,
      });
      setEmail(forgotEmail.trim());
      setPassword(forgotNewPass);
      setShowForgotModal(false);
      showToast(res.data.message || 'Đổi mật khẩu thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Đặt lại mật khẩu thất bại', 'error');
    } finally {
      setIsResettingPass(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });
      localStorage.setItem('ctx_token', res.data.data.token);

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      onLoginSuccess(res.data.data.user);
      showToast(`Chào mừng ${res.data.data.user.fullName} quay trở lại!`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Đăng nhập thất bại', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 flex items-center justify-center p-4 md:p-8">
      {/* KHUNG CHÍNH CHIA 2 CỘT */}
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-white/80">
        {/* CỘT TRÁI: GIỚI THIỆU CHUNG CƯ & TÍNH NĂNG */}
        <div className="lg:col-span-7 relative min-h-[380px] lg:min-h-[660px] flex flex-col justify-between p-8 md:p-11 text-white overflow-hidden bg-slate-800">
          <img
            src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80"
            alt="Chung cư CTX"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />

          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(22, 78, 155, 0.88) 0%, rgba(30, 102, 196, 0.72) 52%, rgba(15, 23, 42, 0.35) 100%)',
            }}
          />

          <div className="relative z-10 space-y-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight drop-shadow-sm">
                Chung cư CTX
              </h1>
              <p className="text-3xl md:text-4xl font-light text-sky-100 leading-tight">
                Management
              </p>
              <p className="mt-3 text-sm md:text-base text-sky-100/95 font-normal">
                Kết nối cư dân – Nâng tầm cuộc sống
              </p>
            </div>

            <div className="w-16 h-0.5 bg-white/60 rounded-full" />

            <ul className="space-y-4 pt-1">
              <li className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0">
                  <Home className="w-5 h-5 text-white" />
                </div>
                <span className="text-sm md:text-base font-medium leading-snug text-white/95">
                  Quản lý cư dân và căn hộ
                </span>
              </li>

              <li className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <span className="text-sm md:text-base font-medium leading-snug text-white/95">
                  Tra cứu phí &amp; hóa đơn nhanh chóng
                </span>
              </li>

              <li className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5 text-white" />
                </div>
                <span className="text-sm md:text-base font-medium leading-snug text-white/95">
                  Gửi phản ánh, theo dõi tiến độ
                </span>
              </li>

              <li className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <span className="text-sm md:text-base font-medium leading-snug text-white/95">
                  Nhận thông báo kịp thời
                </span>
              </li>
            </ul>
          </div>

          <div className="relative z-10 pt-8 flex items-end justify-between">
            <div className="inline-flex flex-col items-center bg-blue-950/75 backdrop-blur-md border border-white/20 px-4 py-2.5 rounded-2xl shadow-lg">
              <Building2 className="w-7 h-7 text-sky-300 mb-0.5" />
              <span className="text-base font-extrabold tracking-wider text-white leading-none">
                CTX
              </span>
              <span className="text-[9px] tracking-[0.22em] text-sky-200 uppercase mt-1">
                APARTMENT
              </span>
            </div>
          </div>

          <svg
            viewBox="0 0 600 140"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 w-full h-24 z-0"
          >
            <path
              d="M0,45 Q180,10 380,85 T600,60 L600,140 L0,140 Z"
              fill="rgba(37, 99, 235, 0.55)"
            />
            <path
              d="M0,75 Q210,45 410,105 T600,90 L600,140 L0,140 Z"
              fill="rgba(15, 58, 125, 0.88)"
            />
          </svg>
        </div>

        {/* CỘT PHẢI: FORM ĐĂNG NHẬP */}
        <div className="lg:col-span-5 relative bg-white flex flex-col justify-center p-8 sm:p-10 md:p-12 overflow-hidden">
          <div className="relative z-10 w-full max-w-sm mx-auto space-y-5">
            {/* Logo phía trên */}
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-blue-600/20 mb-2">
                <Building2 className="w-9 h-9" />
              </div>
              <div className="text-3xl font-black tracking-tight text-blue-800 leading-none">
                CTX
              </div>
              <div className="text-[11px] font-semibold tracking-[0.26em] text-blue-600/80 uppercase mt-1">
                MANAGEMENT
              </div>
            </div>

            {/* Tiêu đề form */}
            <div className="text-center space-y-1">
              <h2 className="text-2xl font-bold text-slate-800">Đăng nhập hệ thống</h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Vui lòng đăng nhập để tiếp tục sử dụng hệ thống
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="sr-only">
                  Tên đăng nhập (Email)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Tên đăng nhập (Email)"
                    autoComplete="username"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="sr-only">
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="text-slate-400 hover:text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2 p-1 transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Ghi nhớ đăng nhập & Quên mật khẩu */}
              <div className="flex items-center justify-between text-xs sm:text-sm pt-0.5">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>

                <button
                  type="button"
                  onClick={openForgotModal}
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline transition"
                >
                  Quên mật khẩu?
                </button>
              </div>

              {/* Nút Đăng nhập */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60 text-white py-3 px-4 rounded-xl font-semibold text-sm shadow-md shadow-blue-600/25 flex items-center justify-center gap-2 transition"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              </button>
            </form>

            
            {/* Phân cách Hoặc & Nút Liên hệ Ban quản lý */}
            <div className="space-y-3 pt-1">
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-xs text-slate-400 shrink-0">Hoặc</span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <button
                type="button"
                onClick={() => setShowContactModal(true)}
                className="w-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition"
              >
                <Users className="w-4 h-4 text-slate-500" />
                <span>Liên hệ Ban quản lý</span>
              </button>
            </div>
          </div>

          <svg
            viewBox="0 0 400 70"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 w-full h-14 text-sky-100/80 z-0"
          >
            <path
              fill="currentColor"
              d="M0,70 L0,42 L28,42 L28,24 L54,24 L54,48 L82,48 L82,16 L112,16 L112,44 L144,44 L144,28 L174,28 L174,50 L208,50 L208,12 L242,12 L242,40 L274,40 L274,22 L306,22 L306,46 L342,46 L342,30 L372,30 L372,48 L400,48 L400,70 Z"
            />
          </svg>
        </div>
      </div>

      {/* MODAL QUÊN MẬT KHẨU QUA GMAIL + OTP */}
      {showForgotModal && (
        <div
          onClick={() => !isSendingOtp && !isResettingPass && setShowForgotModal(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Khôi phục mật khẩu qua Gmail</h3>
                <p className="text-xs text-slate-500">
                  {otpSent
                    ? 'Nhập mã xác nhận 6 số đã gửi về Gmail và mật khẩu mới'
                    : 'Nhập Gmail tài khoản để nhận mã xác nhận 6 số'}
                </p>
              </div>
              <button
                type="button"
                disabled={isSendingOtp || isResettingPass}
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!otpSent ? (
              <form onSubmit={handleSendForgotOtp} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Địa chỉ Gmail tài khoản
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="nhap-email@gmail.com"
                    className="w-full border px-3 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    disabled={isSendingOtp}
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingOtp}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition"
                  >
                    {isSendingOtp ? 'Đang gửi mã...' : 'Gửi mã xác nhận'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPasswordWithOtp} className="space-y-3.5">
                <div className="text-xs bg-blue-50 text-blue-800 px-3 py-2 rounded-xl flex items-center justify-between gap-2">
                  <span className="truncate">
                    Gmail: <strong>{forgotEmail}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="text-blue-600 font-semibold hover:underline shrink-0"
                  >
                    Đổi email
                  </button>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Mã xác nhận (6 số)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value)}
                    placeholder="Nhập 6 số trong Gmail"
                    className="w-full border px-3 py-2.5 rounded-xl text-sm font-mono tracking-widest"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Mật khẩu mới (tối thiểu 6 ký tự)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={forgotNewPass}
                    onChange={(e) => setForgotNewPass(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
                    className="w-full border px-3 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Xác nhận mật khẩu mới
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={forgotConfirmPass}
                    onChange={(e) => setForgotConfirmPass(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full border px-3 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    disabled={isSendingOtp || isResettingPass}
                    onClick={handleSendForgotOtp}
                    className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                  >
                    Gửi lại mã
                  </button>
                  <button
                    type="submit"
                    disabled={isResettingPass}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition"
                  >
                    {isResettingPass ? 'Đang đổi...' : 'Xác nhận đổi mật khẩu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL LIÊN HỆ BAN QUẢN LÝ */}
      {showContactModal && (
        <div
          onClick={() => setShowContactModal(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-800">Liên hệ Ban Quản Lý CTX</h3>
                <p className="text-xs text-slate-500">Hỗ trợ cư dân &amp; vận hành tòa nhà</p>
              </div>
              <button
                type="button"
                onClick={() => setShowContactModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm text-slate-700">
              <div className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Văn phòng Ban Quản Lý — Chung cư CTX Complex</span>
              </div>
              <div className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Hotline trực ban: <strong>0946 892 616</strong></span>
              </div>
              <div className="flex items-center gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Email hỗ trợ: <strong>manager@ctx.vn</strong></span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowContactModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}