import React, { useState } from 'react';
import {
  AlertTriangle,
  Receipt,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import api from '../services/api';

interface DashboardPageProps {
  stats: any;
  complaints?: any[];
  invoices?: any[];
  onNavigateTab?: (tab: any) => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function DashboardPage({
  stats,
  complaints = [],
  invoices = [],
  onNavigateTab,
  onRefresh,
  showToast,
}: DashboardPageProps) {
  const [period, setPeriod] = useState('2026-12');
  const [isGenerating, setIsGenerating] = useState(false);

  if (!stats) return null;

  const handleGenerateInvoices = async () => {
    setIsGenerating(true);
    try {
      const res = await api.post('/invoices/generate', { period });
      showToast(res.data.message);
      onRefresh();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi tạo hóa đơn', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const formatVND = (val: number) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

  const activeComplaints = complaints
    .filter((c) => !['RESOLVED', 'CLOSED', 'DONE'].includes(String(c.status || '').toUpperCase()))
    .slice(0, 4);

  const unpaidInvoices = invoices
    .map((inv) => ({
      ...inv,
      remaining: Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)),
    }))
    .filter((inv) => inv.remaining > 0)
    .slice(0, 4);

  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
  const totalCollected = Math.max(0, totalBilled - Number(stats.totalDebt || 0));
  const collectionRate =
    totalBilled > 0 ? Math.min(100, Math.round((totalCollected / totalBilled) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tổng quan Vận hành Tòa nhà</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi nhanh quy mô vận hành, tình trạng SLA phản ánh, công nợ và phát hành hóa đơn định kỳ
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Cập nhật số liệu
        </button>
      </div>

      {/* 4 THẺ KPI CHÍNH */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-medium">Quy mô Căn hộ / Cư dân</span>
          <p className="text-2xl font-bold mt-1 text-slate-800">
            {stats.totalApartments} căn / {stats.totalResidents} người
          </p>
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
          <p className="text-2xl font-bold mt-1 text-indigo-600">{formatVND(stats.totalDebt)}</p>
        </div>
      </div>

      {/* PHÁT HÀNH KỲ PHÍ HÀNG THÁNG TỰ ĐỘNG */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800">Phát hành Kỳ phí Hàng tháng Tự động</h3>
          <p className="text-xs text-slate-500">
            Tính phí quản lý theo diện tích từng căn hộ đang có người ở và chống phát hành trùng
          </p>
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
            type="button"
            disabled={isGenerating}
            onClick={handleGenerateInvoices}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {isGenerating ? 'Đang tạo...' : `Tạo hóa đơn kỳ ${period}`}
          </button>
        </div>
      </div>

      {/* TIẾN ĐỘ THU PHÍ TOÀN TÒA NHÀ */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-sm text-slate-800">Tỷ lệ Thu phí & Công nợ Hiện tại</h3>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
            Đã thu ước tính: {collectionRate}%
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
            style={{ width: `${collectionRate}%` }}
          />
        </div>
        <div className="flex flex-wrap justify-between text-xs text-slate-500 gap-2">
          <span>
            Đã thu: <strong className="text-emerald-700">{formatVND(totalCollected)}</strong>
          </span>
          <span>
            Còn nợ: <strong className="text-red-600">{formatVND(stats.totalDebt)}</strong>
          </span>
          <span>
            Tổng hóa đơn: <strong className="text-slate-700">{formatVND(totalBilled)}</strong>
          </span>
        </div>
      </div>

      {/* 2 CỘT CẢNH BÁO NHANH: SỰ CỐ/SLA & HÓA ĐƠN CHƯA THU */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Phản ánh / Sự cố Cần xử lý
            </h3>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('COMPLAINTS')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {activeComplaints.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center flex flex-col items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>Không có phản ánh tồn đọng cần xử lý</span>
            </div>
          ) : (
            <div className="divide-y">
              {activeComplaints.map((c: any) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {c.title || c.description || 'Phản ánh cư dân'}
                    </p>
                    <p className="text-slate-400">
                      Căn hộ: <strong className="text-slate-600">{c.apartment?.code || '—'}</strong> · Trạng thái:{' '}
                      <span className="font-mono text-amber-700">{c.status}</span>
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold shrink-0">
                    {c.category?.name || 'SLA'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-indigo-600" /> Hóa đơn Còn dư nợ
            </h3>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('INVOICES')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {unpaidInvoices.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center flex flex-col items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>Tất cả hóa đơn đã được thanh toán đủ</span>
            </div>
          ) : (
            <div className="divide-y">
              {unpaidInvoices.map((inv: any) => (
                <div key={inv.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono font-bold text-slate-800 truncate">
                      {inv.code} ·{' '}
                      <span className="font-sans font-semibold text-slate-600">
                        Căn {inv.apartment?.code || '—'}
                      </span>
                    </p>
                    <p className="text-slate-400">Kỳ: {inv.period || '—'}</p>
                  </div>
                  <span className="font-bold text-red-600 shrink-0">{formatVND(inv.remaining)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}