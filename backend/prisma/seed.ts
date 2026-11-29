import { PrismaClient, RoleType, PriorityLevel, InvoiceStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Đang xóa dữ liệu cũ ---');
  await prisma.complaintHistory.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.complaintCategory.deleteMany();
  await prisma.invoiceItem.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.feeType.deleteMany();
  await prisma.apartmentResident.deleteMany();
  await prisma.apartment.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.building.deleteMany();
  await prisma.user.deleteMany();

  console.log('--- Khởi tạo tài khoản mẫu ---');
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@ctx.vn',
      fullName: 'Quản trị viên Hệ thống',
      phoneNumber: '0901000001',
      passwordHash,
      role: RoleType.ADMIN,
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: 'manager@ctx.vn',
      fullName: 'Trưởng BQL Chung cư',
      phoneNumber: '0901000002',
      passwordHash,
      role: RoleType.MANAGER,
    },
  });

  const staff = await prisma.user.create({
    data: {
      email: 'staff@ctx.vn',
      fullName: 'Kỹ thuật viên Nguyễn Văn An',
      phoneNumber: '0901000003',
      passwordHash,
      role: RoleType.STAFF,
    },
  });

  const residentUser = await prisma.user.create({
    data: {
      email: 'resident@ctx.vn',
      fullName: 'Cư dân Trần Văn Bình',
      phoneNumber: '0901000004',
      passwordHash,
      role: RoleType.RESIDENT,
    },
  });

  console.log('--- Khởi tạo hạ tầng tòa nhà ---');
  const building = await prisma.building.create({
    data: {
      code: 'CTX-A',
      name: 'Tòa Tháp A - CTX Complex',
      floors: {
        create: [
          {
            floorNumber: 8,
            apartments: {
              create: [
                { code: 'A801', areaM2: 75.5, status: 'OCCUPIED' },
                { code: 'A802', areaM2: 85.0, status: 'OCCUPIED' },
              ],
            },
          },
          {
            floorNumber: 9,
            apartments: {
              create: [
                { code: 'A901', areaM2: 95.0, status: 'OCCUPIED' },
              ],
            },
          },
        ],
      },
    },
    include: { floors: { include: { apartments: true } } },
  });

  const aptA801 = building.floors[0].apartments[0];
  const aptA802 = building.floors[0].apartments[1];

  await prisma.apartmentResident.create({
    data: {
      apartmentId: aptA801.id,
      userId: residentUser.id,
      isOwner: true,
    },
  });

  console.log('--- Khởi tạo biểu phí ---');
  const feeMgmt = await prisma.feeType.create({
    data: {
      code: 'MANAGEMENT_FEE',
      name: 'Phí dịch vụ quản lý (theo m2)',
      defaultPrice: 12000,
    },
  });

  const feeMotorbike = await prisma.feeType.create({
    data: {
      code: 'PARKING_MOTORBIKE',
      name: 'Phí gửi xe máy (xe/tháng)',
      defaultPrice: 100000,
    },
  });

  console.log('--- Khởi tạo danh mục phản ánh & SLA ---');
  const catElevator = await prisma.complaintCategory.create({
    data: {
      name: 'Sự cố Thang máy & Cửa từ',
      defaultPriority: PriorityLevel.CRITICAL,
      slaHours: 2,
    },
  });

  const catElectric = await prisma.complaintCategory.create({
    data: {
      name: 'Hệ thống Điện Nước',
      defaultPriority: PriorityLevel.HIGH,
      slaHours: 6,
    },
  });

  console.log('--- Khởi tạo sự cố mẫu & Hóa đơn mẫu ---');
  const pastDeadline = new Date(Date.now() - 3600 * 1000); // Đã trễ hạn 1 giờ
  await prisma.complaint.create({
    data: {
      code: 'CTX-2026-0001',
      apartmentId: aptA801.id,
      categoryId: catElevator.id,
      reporterId: residentUser.id,
      title: 'Thang máy tháp A phát tiếng ồn lớn và rung lắc',
      description: 'Khi di chuyển từ tầng 5 lên tầng 8 thang máy bị rung giật mạnh.',
      priority: PriorityLevel.CRITICAL,
      slaDeadline: pastDeadline,
      status: 'SUBMITTED',
    },
  });

  // Hóa đơn mẫu
  await prisma.invoice.create({
    data: {
      code: 'INV-202610-A801',
      apartmentId: aptA801.id,
      period: '2026-10',
      dueDate: new Date(2026, 9, 25),
      totalAmount: 906000, // 75.5m2 * 12000
      status: InvoiceStatus.ISSUED,
      items: {
        create: [
          {
            feeTypeId: feeMgmt.id,
            description: 'Phí quản lý tháng 10/2026 (75.5 m2)',
            quantity: 75.5,
            unitPrice: 12000,
            amount: 906000,
          },
        ],
      },
    },
  });

  console.log('Khởi tạo dữ liệu thành công!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });