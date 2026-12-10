import React, { useState, useRef } from 'react';
import { QrCode, CheckCircle2, X, Eye, Printer, FileSpreadsheet, Download, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../services/api';

interface InvoicesPageProps {
  invoices: any[];
  isManagement: boolean;
  isResident: boolean;
  onSelectQr: (inv: any) => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const formatVND = (val: number | string) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

export default function InvoicesPage({
  invoices,
  isManagement,
  isResident,
  onSelectQr,
  onRefresh,
  showToast,
}: InvoicesPageProps) {
  const [detailInvoice, setDetailInvoice] = useState<any>(null);
  const [confirmInvoice, setConfirmInvoice] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State cho chức năng Import Excel Điện/Nước
  const [excelRows, setExcelRows] = useState<any[] | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleConfirmPay = async () => {
    if (!confirmInvoice) return;
    setIsSubmitting(true);
    try {
      await api.patch(`/invoices/${confirmInvoice.id}/pay`);
      setConfirmInvoice(null);
      onRefresh();
      showToast(`Đã xác nhận thanh toán hóa đơn ${confirmInvoice.code} thành công!`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi cập nhật thanh toán', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Tạo và tải file Excel mẫu về máy
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        MaCanHo: 'A801',
        KyPhi: '2026-12',
        DienTieuThu: 145,
        DonGiaDien: 3000,
        NuocTieuThu: 12,
        DonGiaNuoc: 15000,
      },
      {
        MaCanHo: 'A802',
        KyPhi: '2026-12',
        DienTieuThu: 180,
        DonGiaDien: 3000,
        NuocTieuThu: 15,
        DonGiaNuoc: 15000,
      },
      {
        MaCanHo: 'A901',
        KyPhi: '2026-12',
        DienTieuThu: 210,
        DonGiaDien: 3000,
        NuocTieuThu: 18,
        DonGiaNuoc: 15000,
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'DienNuoc');
    XLSX.writeFile(workbook, 'Mau_Nhap_Dien_Nuoc_CTX.xlsx');
  };

  // 2. Đọc file Excel khi người dùng chọn file
  const handleSelectExcelFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const json: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

        if (json.length === 0) {
          showToast('File Excel không có dữ liệu!', 'error');
          return;
        }

        const parsed = json.map((r) => ({
          apartmentCode: String(r.MaCanHo || r['Mã căn hộ'] || '').trim(),
          period: String(r.KyPhi || r['Kỳ phí'] || '').trim(),
          electricQty: Number(r.DienTieuThu || r['Điện tiêu thụ'] || 0),
          electricPrice: Number(r.DonGiaDien || r['Đơn giá điện'] || 3000),
          waterQty: Number(r.NuocTieuThu || r['Nước tiêu thụ'] || 0),
          waterPrice: Number(r.DonGiaNuoc || r['Đơn giá nước'] || 15000),
        }));

        setExcelRows(parsed);
      } catch (err) {
        showToast('Không thể đọc file Excel. Vui lòng dùng đúng file mẫu!', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // 3. Gửi dữ liệu xuống Backend để cộng vào hóa đơn
  const handleConfirmImportExcel = async () => {
    if (!excelRows) return;
    setIsImporting(true);
    try {
      const res = await api.post('/invoices/import-utilities', { items: excelRows });
      setExcelRows(null);
      onRefresh();
      showToast(res.data.message || 'Đã nhập tiền điện nước thành công!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Lỗi khi nhập dữ liệu Excel', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">
          {isResident ? 'Hóa đơn Phí dịch vụ Căn hộ' : 'Quản lý Hóa đơn & Đối soát Thanh toán'}
        </h2>

        {isManagement && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs px-3 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" /> Tải file Excel mẫu
            </button>

            <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3.5 py-2 rounded-lg font-semibold inline-flex items-center gap-1.5 shadow-sm transition">
              <FileSpreadsheet className="w-4 h-4" /> Nhập Excel Điện/Nước
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleSelectExcelFile}
              />
            </label>
          </div>
        )}
      </div>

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
                <td className="p-4 font-mono text-xs font-bold text-indigo-700">{inv.code}</td>
                <td className="p-4 font-semibold">{inv.apartment?.code}</td>
                <td className="p-4">{inv.period}</td>
                <td className="p-4 text-xs text-slate-500 max-w-xs truncate">
                  {inv.items?.map((it: any) => it.description).join(', ')}
                </td>
                <td className="p-4 font-bold text-slate-900">{formatVND(inv.totalAmount)}</td>
                <td className="p-4">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {inv.status === 'PAID' ? 'ĐÃ THANH TOÁN' : 'CHỜ THANH TOÁN'}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => setDetailInvoice(inv)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                      title="Xem chi tiết & In hóa đơn"
                    >
                      <Eye className="w-3.5 h-3.5" /> Chi tiết
                    </button>

                    {inv.status !== 'PAID' &&
                      (isManagement ? (
                        <button
                          onClick={() => setConfirmInvoice(inv)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold transition"
                        >
                          Xác nhận đã thu
                        </button>
                      ) : (
                        <button
                          onClick={() => onSelectQr(inv)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 transition"
                        >
                          <QrCode className="w-3.5 h-3.5" /> Thanh toán VietQR
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL XEM TRƯỚC DỮ LIỆU EXCEL ĐIỆN NƯỚC TRƯỚC KHI IMPORT */}
      {excelRows && (
        <div
          onClick={() => !isImporting && setExcelRows(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-bold text-base text-slate-800">
                    Xem trước dữ liệu Điện & Nước từ file Excel ({excelRows.length} căn hộ)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Hệ thống sẽ tự động cộng tiền điện, nước vào hóa đơn tương ứng của từng căn hộ
                  </p>
                </div>
              </div>
              <button
                onClick={() => setExcelRows(null)}
                disabled={isImporting}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border rounded-xl overflow-hidden max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 uppercase border-b sticky top-0">
                  <tr>
                    <th className="p-3">Căn hộ</th>
                    <th className="p-3">Kỳ phí</th>
                    <th className="p-3 text-right">Điện (kWh)</th>
                    <th className="p-3 text-right">Tiền điện</th>
                    <th className="p-3 text-right">Nước (m³)</th>
                    <th className="p-3 text-right">Tiền nước</th>
                    <th className="p-3 text-right">Tổng cộng thêm</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {excelRows.map((r, idx) => {
                    const elecTotal = r.electricQty * r.electricPrice;
                    const waterTotal = r.waterQty * r.waterPrice;
                    return (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-indigo-700">{r.apartmentCode}</td>
                        <td className="p-3">{r.period}</td>
                        <td className="p-3 text-right">{r.electricQty}</td>
                        <td className="p-3 text-right">{formatVND(elecTotal)}</td>
                        <td className="p-3 text-right">{r.waterQty}</td>
                        <td className="p-3 text-right">{formatVND(waterTotal)}</td>
                        <td className="p-3 text-right font-bold text-emerald-600">
                          +{formatVND(elecTotal + waterTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button
                type="button"
                disabled={isImporting}
                onClick={() => setExcelRows(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isImporting}
                onClick={handleConfirmImportExcel}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 inline-flex items-center gap-1.5 disabled:opacity-60 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                {isImporting ? 'Đang cập nhật hóa đơn...' : 'Xác nhận Nhập vào Hóa đơn'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT & IN HÓA ĐƠN */}
      {detailInvoice && (
        <div
          onClick={() => setDetailInvoice(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5"
          >
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="font-bold text-lg text-slate-800">
                  PHIẾU BÁO PHÍ DỊCH VỤ ({detailInvoice.code})
                </h3>
                <p className="text-xs text-slate-500">Ban Quản Lý Chung Cư CTX Complex</p>
              </div>
              <button
                onClick={() => setDetailInvoice(null)}
                className="text-slate-400 hover:text-slate-600 print:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 bg-slate-50 p-3.5 rounded-xl text-xs border">
              <div>
                <span className="text-slate-500 block">Căn hộ:</span>
                <strong className="text-sm text-indigo-700">{detailInvoice.apartment?.code}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Kỳ thanh toán:</span>
                <strong className="text-sm text-slate-800">{detailInvoice.period}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Trạng thái:</span>
                <strong
                  className={`text-sm ${
                    detailInvoice.status === 'PAID' ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {detailInvoice.status === 'PAID' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                </strong>
              </div>
            </div>

            <div className="border rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600 uppercase border-b">
                  <tr>
                    <th className="p-3">STT</th>
                    <th className="p-3">Nội dung khoản thu</th>
                    <th className="p-3 text-right">Số lượng</th>
                    <th className="p-3 text-right">Đơn giá</th>
                    <th className="p-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {detailInvoice.items?.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td className="p-3 text-slate-500">{idx + 1}</td>
                      <td className="p-3 font-medium text-slate-800">{item.description}</td>
                      <td className="p-3 text-right">{Number(item.quantity)}</td>
                      <td className="p-3 text-right">{formatVND(item.unitPrice)}</td>
                      <td className="p-3 text-right font-bold">{formatVND(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center bg-indigo-50/70 p-4 rounded-xl border border-indigo-100">
              <span className="text-xs text-slate-600">
                Hạn thanh toán: <strong>{new Date(detailInvoice.dueDate).toLocaleDateString('vi-VN')}</strong>
              </span>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">Tổng cộng thanh toán:</span>
                <strong className="text-lg font-bold text-red-600">
                  {formatVND(detailInvoice.totalAmount)}
                </strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t print:hidden">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4" /> In hóa đơn / Xuất PDF
              </button>
              <button
                onClick={() => setDetailInvoice(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN THU TIỀN */}
      {confirmInvoice && (
        <div
          onClick={() => !isSubmitting && setConfirmInvoice(null)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-100"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-800">Xác nhận thu tiền hóa đơn</h3>
                  <p className="text-xs text-slate-500 font-mono">{confirmInvoice.code}</p>
                </div>
              </div>
              <button
                onClick={() => setConfirmInvoice(null)}
                disabled={isSubmitting}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Căn hộ thanh toán:</span>
                <span className="font-bold text-indigo-700">{confirmInvoice.apartment?.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kỳ phí dịch vụ:</span>
                <span className="font-semibold text-slate-700">{confirmInvoice.period}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-600 font-semibold">Số tiền xác nhận thu:</span>
                <span className="font-bold text-sm text-emerald-600">
                  {formatVND(confirmInvoice.totalAmount)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Sau khi xác nhận, hóa đơn sẽ chuyển sang trạng thái <strong>ĐÃ THANH TOÁN</strong> và tự động trừ vào tổng công nợ trên bảng điều khiển.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmInvoice(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmPay}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition"
              >
                {isSubmitting ? 'Đang xử lý...' : 'Xác nhận đã thu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}