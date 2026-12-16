import { PrismaClient, RoleType } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const building = await prisma.building.findFirst();
  if (!building) {
    throw new Error('Chưa có tòa nhà (Building) nào trong database. Hãy chạy seed trước.');
  }

  const defaultPassHash = await bcrypt.hash('password123', 10);

  const sampleNames = [
    'Vũ Đức Anh',
    'Ngô Thị Lan',
    'Trịnh Quốc Bảo',
    'Đặng Hải Yến',
    'Bùi Minh Khoa',
    'Hoàng Phương Thảo',
    'Phan Gia Huy',
    'Đoàn Kim Ngân',
  ];

  let residentIndex = 0;

  for (let floorNumber = 5; floorNumber <= 8; floorNumber++) {
    let floor = await prisma.floor.findFirst({
      where: { buildingId: building.id, floorNumber },
    });
    if (!floor) {
      floor = await prisma.floor.create({
        data: { buildingId: building.id, floorNumber },
      });
    }

    // Mỗi tầng tạo 4 căn: B{tầng}01 .. B{tầng}04
    for (let unit = 1; unit <= 4; unit++) {
      const code = `B${floorNumber}0${unit}`;
      const areaM2 = Number((70 + unit * 5 + (floorNumber - 5) * 1.5).toFixed(1));
      const hasResident = unit <= 2; // 2 căn đầu có cư dân, 2 căn sau để trống

      const apartment = await prisma.apartment.upsert({
        where: { code },
        update: {
          areaM2,
          status: hasResident ? 'OCCUPIED' : 'VACANT',
        },
        create: {
          code,
          areaM2,
          floorId: floor.id,
          status: hasResident ? 'OCCUPIED' : 'VACANT',
        },
      });

      if (hasResident) {
        const fullName = sampleNames[residentIndex % sampleNames.length];
        const seq = String(floorNumber * 10 + unit);
        const email = `resident.f${floorNumber}u${unit}@ctx.vn`;
        const phoneNumber = `09150000${seq}`;
        residentIndex++;

        const resident = await prisma.user.upsert({
          where: { email },
          update: {
            fullName,
            phoneNumber,
          },
          create: {
            email,
            fullName,
            phoneNumber,
            passwordHash: defaultPassHash,
            role: RoleType.RESIDENT,
          },
        });

        await prisma.apartmentResident.upsert({
          where: {
            apartmentId_userId: {
              apartmentId: apartment.id,
              userId: resident.id,
            },
          },
          update: { isOwner: unit === 1 },
          create: {
            apartmentId: apartment.id,
            userId: resident.id,
            isOwner: unit === 1,
          },
        });
      }
    }
  }

  console.log('Đã thêm xong căn hộ và cư dân từ tầng 5 đến tầng 8 (Mật khẩu mẫu: password123)!');
}

main()
  .catch((err) => {
    console.error('Lỗi thêm dữ liệu tầng 5 - 8:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });