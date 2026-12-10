import { Router } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// 1. Lấy danh sách hóa đơn (BQL xem tất cả, Cư dân chỉ xem hóa đơn của căn hộ mình)
router.get('/', async (req, res) => {
  const where: any = {};
  if (req.user?.role === 'RESIDENT') {
    const userApts = await prisma.apartmentResident.findMany({
      where: { userId: req.user.userId },
      select: { apartmentId: true },
    });
    where.apartmentId = { in: userApts.map((a) => a.apartmentId) };
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      apartment: true,
      items: { include: { feeType: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: invoices });
});

// 2. Tự động lập hóa đơn kỳ phí mới cho toàn bộ căn hộ đang có người ở
router.post('/generate', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  const { period } = req.body;
  if (!period) return res.status(400).json({ success: false, message: 'Cần nhập kỳ phí (YYYY-MM)' });

  const countExist = await prisma.invoice.count({ where: { period } });
  if (countExist > 0) {
    return res.status(400).json({ success: false, message: `Kỳ phí ${period} đã được tạo trước đó!` });
  }

  const feeMgmt = await prisma.feeType.findUnique({ where: { code: 'MANAGEMENT_FEE' } });
  if (!feeMgmt) return res.status(400).json({ success: false, message: 'Chưa cấu hình MANAGEMENT_FEE' });

  const occupiedApartments = await prisma.apartment.findMany({
    where: { status: 'OCCUPIED' },
  });

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 15);

  const createdInvoices = await prisma.$transaction(async (tx) => {
    const list = [];
    for (const apt of occupiedApartments) {
      const m2 = new Prisma.Decimal(apt.areaM2.toString());
      const unitPrice = new Prisma.Decimal(feeMgmt.defaultPrice.toString());
      const amount = m2.mul(unitPrice);

      const inv = await tx.invoice.create({
        data: {
          code: `INV-${period.replace('-', '')}-${apt.code}`,
          apartmentId: apt.id,
          period,
          dueDate,
          totalAmount: amount,
          status: 'ISSUED',
          items: {
            create: [
              {
                feeTypeId: feeMgmt.id,
                description: `Phí quản lý tháng ${period} (${m2} m2)`,
                quantity: m2,
                unitPrice: unitPrice,
                amount: amount,
              },
            ],
          },
        },
      });
      list.push(inv);
    }
    return list;
  });

  res.json({ success: true, message: `Đã tạo ${createdInvoices.length} hóa đơn kỳ ${period}`, data: createdInvoices });
});

// 3. Nhập chỉ số & tiền điện nước hàng loạt từ file Excel
router.post('/import-utilities', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Danh sách dữ liệu Excel trống' });
    }

    // Tự động tạo 2 loại phí Điện & Nước nếu chưa có trong bảng fee_types
    const electricFee = await prisma.feeType.upsert({
      where: { code: 'ELECTRIC' },
      update: {},
      create: { code: 'ELECTRIC', name: 'Tiền điện sinh hoạt', defaultPrice: 3000 },
    });

    const waterFee = await prisma.feeType.upsert({
      where: { code: 'WATER' },
      update: {},
      create: { code: 'WATER', name: 'Tiền nước sinh hoạt', defaultPrice: 15000 },
    });

    let successCount = 0;
    const errors: string[] = [];

    for (const row of items) {
      const aptCode = String(row.apartmentCode || '').trim().toUpperCase();
      const period = String(row.period || '').trim();
      const elecQty = Number(row.electricQty || 0);
      const elecPrice = Number(row.electricPrice || 3000);
      const waterQty = Number(row.waterQty || 0);
      const waterPrice = Number(row.waterPrice || 15000);

      if (!aptCode || !period) continue;

      const apartment = await prisma.apartment.findUnique({ where: { code: aptCode } });
      if (!apartment) {
        errors.push(`Không tìm thấy căn hộ ${aptCode}`);
        continue;
      }

      // Tìm hóa đơn kỳ này của căn hộ, nếu chưa có thì tự khởi tạo
      let invoice = await prisma.invoice.findUnique({
        where: { apartmentId_period: { apartmentId: apartment.id, period } },
      });

      if (!invoice) {
        const cleanPeriod = period.replace('-', '');
        invoice = await prisma.invoice.create({
          data: {
            code: `INV-${cleanPeriod}-${aptCode}`,
            apartmentId: apartment.id,
            period,
            dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
            totalAmount: 0,
            status: 'ISSUED',
          },
        });
      }

      // Xóa khoản điện/nước cũ (nếu có) để chống cộng trùng nếu BQL import lại file
      await prisma.invoiceItem.deleteMany({
        where: {
          invoiceId: invoice.id,
          feeTypeId: { in: [electricFee.id, waterFee.id] },
        },
      });

      const newItems = [];
      if (elecQty > 0) {
        newItems.push({
          invoiceId: invoice.id,
          feeTypeId: electricFee.id,
          description: `Tiền điện kỳ ${period} (${elecQty} kWh)`,
          quantity: new Prisma.Decimal(elecQty),
          unitPrice: new Prisma.Decimal(elecPrice),
          amount: new Prisma.Decimal(elecQty * elecPrice),
        });
      }
      if (waterQty > 0) {
        newItems.push({
          invoiceId: invoice.id,
          feeTypeId: waterFee.id,
          description: `Tiền nước kỳ ${period} (${waterQty} m³)`,
          quantity: new Prisma.Decimal(waterQty),
          unitPrice: new Prisma.Decimal(waterPrice),
          amount: new Prisma.Decimal(waterQty * waterPrice),
        });
      }

      if (newItems.length > 0) {
        await prisma.invoiceItem.createMany({ data: newItems });
      }

      // Tính lại tổng tiền hóa đơn từ toàn bộ các khoản thu hiện có
      const allItems = await prisma.invoiceItem.findMany({ where: { invoiceId: invoice.id } });
      const newTotal = allItems.reduce(
        (sum, it) => sum.plus(new Prisma.Decimal(it.amount.toString())),
        new Prisma.Decimal(0)
      );

      await prisma.invoice.update({
        where: { id: invoice.id },
        data: { totalAmount: newTotal },
      });

      successCount++;
    }

    res.json({
      success: true,
      message:
        `Đã cập nhật tiền điện, nước cho ${successCount} căn hộ!` +
        (errors.length ? ` (Bỏ qua: ${errors.join(', ')})` : ''),
    });
  } catch (error) {
    console.error('Lỗi import điện nước:', error);
    res.status(500).json({ success: false, message: 'Lỗi xử lý dữ liệu Excel điện nước' });
  }
});

// 4. Xác nhận thanh toán hóa đơn (Chuyển trạng thái sang PAID)
router.patch('/:id/pay', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await prisma.invoice.update({
      where: { id },
      data: { status: 'PAID' },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Không thể cập nhật trạng thái thanh toán' });
  }
});

export default router;