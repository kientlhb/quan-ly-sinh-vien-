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

// 3. Xác nhận thanh toán hóa đơn (Chuyển trạng thái sang PAID)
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