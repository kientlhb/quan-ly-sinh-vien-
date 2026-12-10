import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { authenticate } from '../../middlewares/auth';

const router = Router();
const prisma = new PrismaClient();

const VALID_ROLES = ['ADMIN', 'MANAGER', 'STAFF', 'RESIDENT'] as const;

// Middleware kiểm tra riêng quyền ADMIN
const requireAdmin = (req: any, res: any, next: any) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Chỉ tài khoản ADMIN mới có quyền quản lý tài khoản',
    });
  }
  next();
};

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ email và mật khẩu' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(400).json({ success: false, message: 'Tài khoản không tồn tại' });
    }

    const isValid = await bcrypt.compare(String(password), user.passwordHash);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Sai mật khẩu' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );

    return res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
      },
    });
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đăng nhập' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập không hợp lệ' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        role: true,
        createdAt: true,
        apartments: { include: { apartment: true } },
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
    }

    return res.json({ success: true, data: user });
  } catch (error) {
    console.error('Lỗi lấy thông tin tài khoản:', error);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi tải thông tin tài khoản' });
  }
});

// Đổi mật khẩu cho tài khoản đang đăng nhập
router.patch('/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập không hợp lệ' });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới',
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có ít nhất 6 ký tự',
      });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!dbUser) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
    }

    const isValid = await bcrypt.compare(String(currentPassword), dbUser.passwordHash);
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không chính xác' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
  } catch (error) {
    console.error('Lỗi đổi mật khẩu:', error);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đổi mật khẩu' });
  }
});

// 1. Lấy danh sách toàn bộ tài khoản (ADMIN)
router.get('/users', authenticate, requireAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        role: true,
        createdAt: true,
        apartments: { include: { apartment: { select: { code: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: users });
  } catch (error) {
    console.error('Lỗi tải danh sách tài khoản:', error);
    return res.status(500).json({ success: false, message: 'Lỗi tải danh sách tài khoản' });
  }
});

// 2. Tạo tài khoản mới & phân quyền vai trò (ADMIN)
router.post('/users', authenticate, requireAdmin, async (req, res) => {
  try {
    const { email, password, fullName, phoneNumber, role } = req.body;
    if (!email || !fullName || !role) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ Email, Họ tên và Vai trò',
      });
    }

    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existedEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existedEmail) {
      return res.status(400).json({ success: false, message: 'Email tài khoản đã tồn tại' });
    }

    const cleanPhone =
      phoneNumber && String(phoneNumber).trim()
        ? String(phoneNumber).trim()
        : `000${Date.now().toString().slice(-7)}`;

    const existedPhone = await prisma.user.findUnique({ where: { phoneNumber: cleanPhone } });
    if (existedPhone) {
      return res.status(400).json({ success: false, message: 'Số điện thoại đã được sử dụng bởi tài khoản khác' });
    }

    const rawPass = password && String(password).length >= 6 ? String(password) : 'password123';
    const passwordHash = await bcrypt.hash(rawPass, 10);

    const created = await prisma.user.create({
      data: {
        email: normalizedEmail,
        fullName: String(fullName).trim(),
        phoneNumber: cleanPhone,
        role,
        passwordHash,
      },
      select: { id: true, email: true, fullName: true, phoneNumber: true, role: true, createdAt: true },
    });

    return res.json({
      success: true,
      message: `Đã tạo tài khoản ${created.email} (Mật khẩu khởi tạo: ${rawPass})`,
      data: created,
    });
  } catch (error) {
    console.error('Lỗi tạo tài khoản mới:', error);
    return res.status(500).json({ success: false, message: 'Lỗi tạo tài khoản mới' });
  }
});

// 3. Cập nhật vai trò (RBAC) của tài khoản (ADMIN)
router.patch('/users/:id/role', authenticate, requireAdmin, async (req: any, res) => {
  try {
    const { role } = req.body;
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ' });
    }

    if (req.params.id === req.user?.userId) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tự thay đổi vai trò của tài khoản đang đăng nhập',
      });
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
      select: { id: true, email: true, fullName: true, role: true },
    });

    return res.json({
      success: true,
      message: `Đã cập nhật quyền cho ${updated.fullName} thành ${updated.role}`,
      data: updated,
    });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
    }
    console.error('Lỗi cập nhật phân quyền:', error);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật phân quyền' });
  }
});

// 4. Admin cấp lại mật khẩu cho tài khoản khác (reset về password123 hoặc mật khẩu mới)
router.patch('/users/:id/reset-password', authenticate, requireAdmin, async (req: any, res) => {
  try {
    if (req.params.id === req.user?.userId) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng dùng chức năng Đổi mật khẩu để đổi mật khẩu của chính bạn',
      });
    }

    const nextPass =
      req.body?.newPassword && String(req.body.newPassword).length >= 6
        ? String(req.body.newPassword)
        : 'password123';
    const passwordHash = await bcrypt.hash(nextPass, 10);

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { passwordHash },
      select: { id: true, email: true, fullName: true },
    });

    return res.json({
      success: true,
      message: `Đã cấp lại mật khẩu cho ${updated.email}: "${nextPass}"`,
      data: updated,
    });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản' });
    }
    console.error('Lỗi cấp lại mật khẩu:', error);
    return res.status(500).json({ success: false, message: 'Lỗi cấp lại mật khẩu' });
  }
});

// 5. Xóa tài khoản (ADMIN)
router.delete('/users/:id', authenticate, requireAdmin, async (req: any, res) => {
  try {
    const targetId = req.params.id;

    if (targetId === req.user?.userId) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tự xóa tài khoản đang đăng nhập',
      });
    }

    const deleted = await prisma.user.delete({
      where: { id: targetId },
      select: { id: true, email: true, fullName: true },
    });

    return res.json({
      success: true,
      message: `Đã xóa tài khoản ${deleted.email}`,
      data: deleted,
    });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản cần xóa' });
    }
    if (error?.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa tài khoản vì đang có dữ liệu phản ánh hoặc liên kết ràng buộc trong hệ thống',
      });
    }
    console.error('Lỗi xóa tài khoản:', error);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi xóa tài khoản' });
  }
});

export default router;