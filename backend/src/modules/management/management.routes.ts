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
    const { code, areaM2, floorNumber, status, residentId, isOwner } = req.body;
    const cleanCode = String(code || '').trim().toUpperCase();
    const numFloor = Number(floorNumber);
    const numArea = Number(areaM2);

    if (!cleanCode || !numFloor || !numArea || numArea <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ Mã căn hộ, Tầng và Diện tích hợp lệ',
      });
    }

    // Lấy tòa nhà đầu tiên trong hệ thống (CTX-A)
    const building = await prisma.building.findFirst();
    if (!building) {
      return res.status(400).json({ success: false, message: 'Chưa có dữ liệu tòa nhà' });
    }

    // Tìm hoặc tạo tầng mới nếu chưa có
    let floor = await prisma.floor.findFirst({
      where: { buildingId: building.id, floorNumber: numFloor },
    });
    if (!floor) {
      floor = await prisma.floor.create({
        data: { buildingId: building.id, floorNumber: numFloor },
      });
    }

    const finalStatus = residentId ? 'OCCUPIED' : status || 'VACANT';

    const apartment = await prisma.$transaction(async (tx) => {
      const createdApt = await tx.apartment.create({
        data: {
          code: cleanCode,
          areaM2: numArea,
          floorId: floor.id,
          status: finalStatus,
        },
      });

      if (residentId) {
        await tx.apartmentResident.create({
          data: {
            apartmentId: createdApt.id,
            userId: String(residentId),
            isOwner: Boolean(isOwner),
          },
        });
      }

      return createdApt;
    });

    res.json({ success: true, data: apartment });
  } catch (err: any) {
    res.status(400).json({ success: false, message: 'Mã căn hộ đã tồn tại hoặc dữ liệu không hợp lệ' });
  }
});

// --- SỬA THÔNG TIN CĂN HỘ ---
router.patch('/apartments/:id', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  try {
    const { id } = req.params;
    const { code, areaM2, floorNumber, status, residentId, isOwner } = req.body;

    const existing = await prisma.apartment.findUnique({
      where: { id },
      include: { floor: true, residents: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy căn hộ' });
    }

    const cleanCode = code ? String(code).trim().toUpperCase() : existing.code;
    const numArea = areaM2 !== undefined ? Number(areaM2) : Number(existing.areaM2);
    const numFloor = floorNumber !== undefined ? Number(floorNumber) : existing.floor.floorNumber;

    if (!cleanCode || !numFloor || !numArea || numArea <= 0) {
      return res.status(400).json({ success: false, message: 'Dữ liệu căn hộ không hợp lệ' });
    }

    let targetFloorId = existing.floorId;
    if (numFloor !== existing.floor.floorNumber) {
      let floor = await prisma.floor.findFirst({
        where: { buildingId: existing.floor.buildingId, floorNumber: numFloor },
      });
      if (!floor) {
        floor = await prisma.floor.create({
          data: { buildingId: existing.floor.buildingId, floorNumber: numFloor },
        });
      }
      targetFloorId = floor.id;
    }

    const nextStatus =
      residentId !== undefined
        ? residentId
          ? 'OCCUPIED'
          : status || 'VACANT'
        : status || existing.status;

    const updated = await prisma.$transaction(async (tx) => {
      const apt = await tx.apartment.update({
        where: { id },
        data: {
          code: cleanCode,
          areaM2: numArea,
          floorId: targetFloorId,
          status: nextStatus,
        },
      });

      if (residentId !== undefined) {
        await tx.apartmentResident.deleteMany({ where: { apartmentId: id } });
        if (residentId) {
          await tx.apartmentResident.create({
            data: {
              apartmentId: id,
              userId: String(residentId),
              isOwner: Boolean(isOwner),
            },
          });
        }
      }

      return apt;
    });

    res.json({ success: true, message: 'Đã cập nhật căn hộ thành công!', data: updated });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Mã căn hộ đã tồn tại' });
    }
    res.status(400).json({ success: false, message: 'Không thể cập nhật căn hộ' });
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

// --- SỬA THÔNG TIN CƯ DÂN ---
router.patch('/residents/:id', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, email, phoneNumber, apartmentId, isOwner } = req.body;

    const existing = await prisma.user.findUnique({
      where: { id },
      include: { apartments: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy cư dân' });
    }

    const cleanName = fullName ? String(fullName).trim() : existing.fullName;
    const cleanEmail = email ? String(email).trim().toLowerCase() : existing.email;
    const cleanPhone = phoneNumber ? String(phoneNumber).trim() : existing.phoneNumber;

    if (!cleanName || !cleanEmail || !cleanPhone) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên, email và số điện thoại',
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          fullName: cleanName,
          email: cleanEmail,
          phoneNumber: cleanPhone,
        },
      });

      if (apartmentId !== undefined) {
        const oldAptIds = existing.apartments.map((a) => a.apartmentId);
        await tx.apartmentResident.deleteMany({ where: { userId: id } });

        if (apartmentId) {
          await tx.apartmentResident.create({
            data: {
              userId: id,
              apartmentId: String(apartmentId),
              isOwner: isOwner !== undefined ? Boolean(isOwner) : true,
            },
          });
          await tx.apartment.update({
            where: { id: String(apartmentId) },
            data: { status: 'OCCUPIED' },
          });
        }

        for (const oldAptId of oldAptIds) {
          if (oldAptId !== apartmentId) {
            const remaining = await tx.apartmentResident.count({ where: { apartmentId: oldAptId } });
            if (remaining === 0) {
              await tx.apartment.update({
                where: { id: oldAptId },
                data: { status: 'VACANT' },
              });
            }
          }
        }
      }

      return user;
    });

    res.json({ success: true, message: 'Đã cập nhật hồ sơ cư dân thành công!', data: updated });
  } catch (err: any) {
    if (err?.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'Email hoặc số điện thoại đã được sử dụng' });
    }
    res.status(400).json({ success: false, message: 'Không thể cập nhật thông tin cư dân' });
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