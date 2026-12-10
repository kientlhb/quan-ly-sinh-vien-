import React, { useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import api from '../services/api';

interface AnnouncementsPageProps {
  announcements: any[];
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export function AnnouncementBanner({ announcements }: { announcements: any[] }) {
  if (announcements.length === 0) return null;

  return (
    <section className="bg-white rounded-xl border border-indigo-200 shadow-sm p-5 space-y-3">
      <div className="flex items-center gap-2 text-indigo-700 font-bold text-base">
        <Megaphone className="w-5 h-5" /> Bảng tin & Thông báo từ Ban Quản Lý
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {announcements.map((ann) => (
          <div
            key={ann.id}
            className={`p-4 rounded-xl border ${
              ann.isUrgent ? 'bg-red-50/70 border-red-300' : 'bg-slate-50 border-slate-200'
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
  );
}

export default function AnnouncementsPage({ announcements, onRefresh, showToast }: AnnouncementsPageProps) {
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementContent, setAnnouncementContent] = useState('');
  const [announcementIsUrgent, setAnnouncementIsUrgent] = useState(false);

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
      onRefresh();
      showToast('Đã đăng thông báo mới thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi đăng thông báo', 'error');
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await api.delete(`/announcements/${id}`);
      onRefresh();
      showToast('Đã gỡ thông báo thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi xóa thông báo', 'error');
    }
  };

  return (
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
  );
}