import { Router } from 'express';
import { PrismaClient, ComplaintStatus, PriorityLevel } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate, authorize } from '../../middlewares/auth';

const router = Router();
const prisma = new PrismaClient();

// Cấu hình lưu ảnh vào thư mục backend/uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `complaint-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Giới hạn 5MB
});

const SLA_HOURS: Record<PriorityLevel, number> = {
  CRITICAL: 2,
  HIGH: 6,
  MEDIUM: 24,
  LOW: 48,
};

router.use(authenticate);

// 1. Lấy danh sách phản ánh
router.get('/', async (req, res) => {
  const now = new Date();
  const where: any = {};

  if (req.user?.role === 'RESIDENT') {
    where.reporterId = req.user.userId;
  } else if (req.user?.role === 'STAFF') {
    where.assigneeId = req.user.userId;
  }

  const complaints = await prisma.complaint.findMany({
    where,
    include: {
      apartment: true,
      category: true,
      reporter: { select: { fullName: true, phoneNumber: true } },
      assignee: { select: { id: true, fullName: true, phoneNumber: true } },
      history: {
        include: { actor: { select: { fullName: true, role: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const formatted = complaints.map((c) => {
    const isCompleted = c.status === 'RESOLVED' || c.status === 'CLOSED';
    const isExpired = !isCompleted && now > c.slaDeadline;
    const remainingMs = c.slaDeadline.getTime() - now.getTime();
    const remainingHours = Math.round(remainingMs / (1000 * 60 * 60));

    return {
      ...c,
      slaStatus: isExpired ? 'EXPIRED' : remainingHours <= 2 ? 'WARNING' : 'ON_TRACK',
      remainingHours,
    };
  });

  res.json({ success: true, data: formatted });
});

// 2. Cư dân gửi phản ánh kèm hình ảnh từ máy (Tự động gán Priority & SLA theo Danh mục)
router.post('/', upload.single('image'), async (req, res) => {
  const { apartmentId, categoryId, title, description } = req.body;

  let category = categoryId
    ? await prisma.complaintCategory.findUnique({ where: { id: categoryId } })
    : await prisma.complaintCategory.findFirst();

  if (!category) {
    return res.status(400).json({ success: false, message: 'Danh mục sự cố không hợp lệ' });
  }

  // Luôn áp dụng mức độ ưu tiên và số giờ SLA do Ban Quản Lý cấu hình cho danh mục này
  const finalPriority = category.defaultPriority;
  const hours = category.slaHours || SLA_HOURS[finalPriority] || 24;
  const slaDeadline = new Date(Date.now() + hours * 3600 * 1000);
  const code = `CTX-${Date.now().toString().slice(-6)}`;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  const complaint = await prisma.$transaction(async (tx) => {
    const created = await tx.complaint.create({
      data: {
        code,
        apartmentId,
        categoryId: category.id,
        reporterId: req.user!.userId,
        title,
        description,
        imageUrl,
        priority: finalPriority,
        slaDeadline,
        status: ComplaintStatus.SUBMITTED,
      },
    });

    await tx.complaintHistory.create({
      data: {
        complaintId: created.id,
        actorId: req.user!.userId,
        newStatus: ComplaintStatus.SUBMITTED,
        note: imageUrl
          ? `Cư dân gửi phản ánh (${category.name}) kèm ảnh hiện trường`
          : `Cư dân gửi phản ánh (${category.name})`,
      },
    });

    return created;
  });

  res.json({ success: true, data: complaint });
});

// 3. Cập nhật trạng thái (Hỗ trợ kèm ảnh nghiệm thu sau sửa chữa từ Kỹ thuật viên)
router.patch(
  '/:id/status',
  authorize(['ADMIN', 'MANAGER', 'STAFF', 'RESIDENT']),
  upload.single('resolvedImage'),
  async (req, res) => {
    const { id } = req.params;
    const { status, note, assigneeId } = req.body;
    const resolvedImageUrl = req.file ? `/uploads/${req.file.filename}` : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.complaint.findUnique({ where: { id } });

      const c = await tx.complaint.update({
        where: { id },
        data: {
          status,
          ...(assigneeId ? { assigneeId } : {}),
          ...(resolvedImageUrl ? { resolvedImageUrl } : {}),
        },
      });

      await tx.complaintHistory.create({
        data: {
          complaintId: id,
          actorId: req.user!.userId,
          oldStatus: current?.status,
          newStatus: status,
          note:
            note ||
            (resolvedImageUrl
              ? 'Kỹ thuật viên đã hoàn thành và đính kèm ảnh nghiệm thu'
              : `Chuyển trạng thái sang ${status}`),
        },
      });

      return c;
    });

    res.json({ success: true, data: updated });
  }
);

export default router;