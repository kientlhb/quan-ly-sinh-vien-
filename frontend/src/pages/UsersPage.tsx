import React, { useState, useEffect } from 'react';
import { UserPlus, KeyRound, ShieldCheck, Trash2, AlertTriangle, X } from 'lucide-react';
import api from '../services/api';

interface UsersPageProps {
  currentUserId: string;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const ROLE_BADGE: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-700',
  MANAGER: 'bg-indigo-100 text-indigo-700',
  STAFF: 'bg-amber-100 text-amber-700',
  RESIDENT: 'bg-emerald-100 text-emerald-700',
};

export default function UsersPage({ currentUserId, showToast }: UsersPageProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [role, setRole] = useState('STAFF');
  const [password, setPassword] = useState('password123');
  const [search, setSearch] = useState('');

  // State cho Modal xác nhận xóa tài khoản đẹp mắt
  const [userToDelete, setUserToDelete] = useState<any | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.data || []);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tải danh sách tài khoản', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/users', {
        fullName,
        email,
        phoneNumber,
        role,
        password,
      });
      setFullName('');
      setEmail('');
      setPhoneNumber('');
      setPassword('password123');
      showToast(res.data.message || 'Đã tạo tài khoản thành công!');
      fetchUsers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tạo tài khoản', 'error');
    }
  };

  const handleChangeRole = async (userId: string, nextRole: string) => {
    try {
      const res = await api.patch(`/auth/users/${userId}/role`, { role: nextRole });
      showToast(res.data.message || 'Đã cập nhật vai trò!');
      fetchUsers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi cập nhật vai trò', 'error');
    }
  };

  const handleResetPassword = async (userId: string, userEmail: string) => {
    try {
      const res = await api.patch(`/auth/users/${userId}/reset-password`, {
        newPassword: 'password123',
      });
      showToast(res.data.message || `Đã đặt lại mật khẩu cho ${userEmail} thành password123`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi cấp lại mật khẩu', 'error');
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/auth/users/${userToDelete.id}`);
      showToast(res.data.message || `Đã xóa tài khoản ${userToDelete.email}`);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi xóa tài khoản', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" /> Quản lý Tài khoản & Phân quyền (ADMIN)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tạo tài khoản nhân viên/quản lý/cư dân, điều chỉnh vai trò hệ thống và cấp lại mật khẩu
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên, email hoặc vai trò..."
          className="border bg-white px-3 py-2 rounded-lg text-sm w-64 shadow-sm"
        />
      </div>

      {/* Form tạo tài khoản mới */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="text-xs font-semibold text-slate-600">Họ và tên</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Trần Kỹ Thuật"
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Email đăng nhập</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kythuat2@ctx.vn"
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
          <input
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="0912345678"
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Vai trò (Role)</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1 bg-white font-medium"
          >
            <option value="STAFF">Kỹ thuật viên (STAFF)</option>
            <option value="MANAGER">Ban Quản Lý (MANAGER)</option>
            <option value="RESIDENT">Cư dân (RESIDENT)</option>
            <option value="ADMIN">Quản trị viên (ADMIN)</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Mật khẩu khởi tạo</label>
          <input
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border px-3 py-2 rounded-lg text-sm mt-1"
          />
        </div>
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition">
          <UserPlus className="w-4 h-4" /> Tạo tài khoản
        </button>
      </form>

      {/* Bảng danh sách tài khoản */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
            <tr>
              <th className="p-4">Họ Tên</th>
              <th className="p-4">Email</th>
              <th className="p-4">Căn Hộ Gắn Kết</th>
              <th className="p-4">Vai Trò Hiện Tại</th>
              <th className="p-4">Đổi Vai Trò</th>
              <th className="p-4 text-right">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-400 text-xs">
                  Đang tải danh sách tài khoản...
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="p-4 font-semibold text-slate-800">
                    {u.fullName}{' '}
                    {u.id === currentUserId && (
                      <span className="ml-1.5 text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-bold">
                        BẠN
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-slate-600">{u.email}</td>
                  <td className="p-4 text-xs">
                    {u.apartments?.length > 0
                      ? u.apartments.map((a: any) => a.apartment?.code).filter(Boolean).join(', ')
                      : <span className="text-slate-400 italic">—</span>}
                  </td>
                  <td className="p-4">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                        ROLE_BADGE[u.role] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <select
                      value={u.role}
                      disabled={u.id === currentUserId}
                      onChange={(e) => handleChangeRole(u.id, e.target.value)}
                      className="border rounded-lg px-2.5 py-1 text-xs bg-white disabled:opacity-50"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="STAFF">STAFF</option>
                      <option value="RESIDENT">RESIDENT</option>
                    </select>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => handleResetPassword(u.id, u.email)}
                      className="bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                      title="Đặt lại mật khẩu về password123"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset MK
                    </button>
                    <button
                      onClick={() => setUserToDelete(u)}
                      disabled={u.id === currentUserId}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition disabled:opacity-40 disabled:pointer-events-none"
                      title={u.id === currentUserId ? 'Không thể tự xóa tài khoản của bạn' : 'Xóa tài khoản'}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Xóa TK
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL XÁC NHẬN XÓA TÀI KHOẢN */}
      {userToDelete && (
        <div
          onClick={() => !isDeleting && setUserToDelete(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-800">Xác nhận xóa tài khoản</h3>
                  <p className="text-xs text-slate-500">Hành động này không thể hoàn tác</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setUserToDelete(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Họ và tên:</span>
                <span className="font-bold text-slate-800">{userToDelete.fullName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email:</span>
                <span className="font-mono font-semibold text-slate-700">{userToDelete.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Vai trò:</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-bold ${
                    ROLE_BADGE[userToDelete.role] || 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {userToDelete.role}
                </span>
              </div>
            </div>

            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              Tài khoản này sẽ bị xóa vĩnh viễn khỏi hệ thống CTX COMPLEX sau khi bạn xác nhận.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 inline-flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}