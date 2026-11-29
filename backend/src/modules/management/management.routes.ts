import { Router } from 'express';
import { PrismaClient, RoleType } from '@prisma/client';
import bcrypt from 'bcrypt';
import { authenticate, authorize } from '../../middlewares/auth';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

// --- QUẢN LÝ CĂN HỘ ---
router.get('/apartments', async (req, res) => {
  const apartments = await prisma.apartment.findMany({
    include: {
      floor: { include: { building: true } },
      residents: {
        include: { user: { select: { id: true, fullName: true, phoneNumber: true, email: true } } },
      },
    },
    orderBy: { code: 'asc' },
  });
  res.json({ success: true, data: apartments });
});

router.post('/apartments', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  try {
    const { code, areaM2, floorNumber, status } = req.body;
    // Lấy tòa nhà đầu tiên trong hệ thống (CTX-A)
    const building = await prisma.building.findFirst();
    if (!building) return res.status(400).json({ success: false, message: 'Chưa có dữ liệu tòa nhà' });

    // Tìm hoặc tạo tầng mới nếu chưa có
    let floor = await prisma.floor.findFirst({
      where: { buildingId: building.id, floorNumber: Number(floorNumber) },
    });
    if (!floor) {
      floor = await prisma.floor.create({
        data: { buildingId: building.id, floorNumber: Number(floorNumber) },
      });
    }

    const apartment = await prisma.apartment.create({
      data: {
        code: code.toUpperCase(),
        areaM2: Number(areaM2),
        floorId: floor.id,
        status: status || 'VACANT',
      },
    });
    res.json({ success: true, data: apartment });
  } catch (err: any) {
    res.status(400).json({ success: false, message: 'Mã căn hộ đã tồn tại hoặc dữ liệu không hợp lệ' });
  }
});

// --- QUẢN LÝ CƯ DÂN ---
router.get('/residents', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  const residents = await prisma.user.findMany({
    where: { role: RoleType.RESIDENT },
    include: {
      apartments: { include: { apartment: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: residents });
});

router.post('/residents', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  try {
    const { fullName, email, phoneNumber, apartmentId, isOwner } = req.body;
    const passwordHash = await bcrypt.hash('password123', 10);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName,
          email,
          phoneNumber,
          passwordHash,
          role: RoleType.RESIDENT,
        },
      });

      if (apartmentId) {
        await tx.apartmentResident.create({
          data: {
            userId: user.id,
            apartmentId,
            isOwner: Boolean(isOwner),
          },
        });
        await tx.apartment.update({
          where: { id: apartmentId },
          data: { status: 'OCCUPIED' },
        });
      }
      return user;
    });

    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: 'Email hoặc số điện thoại đã được sử dụng' });
  }
});

// --- LẤY DANH SÁCH KỸ THUẬT VIÊN (ĐỂ PHÂN CÔNG SỰ CỐ) ---
router.get('/staffs', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  const staffs = await prisma.user.findMany({
    where: { role: RoleType.STAFF },
    select: { id: true, fullName: true, phoneNumber: true },
  });
  res.json({ success: true, data: staffs });
});

// --- QUẢN LÝ BIỂU PHÍ ---
router.get('/fee-types', async (req, res) => {
  const fees = await prisma.feeType.findMany();
  res.json({ success: true, data: fees });
});

// --- LẤY DANH SÁCH DANH MỤC SỰ CỐ ---
router.get('/complaint-categories', async (req, res) => {
  const categories = await prisma.complaintCategory.findMany({
    orderBy: { slaHours: 'asc' },
  });
  res.json({ success: true, data: categories });
});

export default router;