import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../../middlewares/auth';

const router = Router();
const prisma = new PrismaClient();

router.get('/dashboard', authenticate, authorize(['ADMIN', 'MANAGER']), async (req, res) => {
  const totalApartments = await prisma.apartment.count();
  const totalResidents = await prisma.user.count({ where: { role: 'RESIDENT' } });
  const openComplaints = await prisma.complaint.count({
    where: { status: { in: ['SUBMITTED', 'IN_PROGRESS'] } },
  });
  const now = new Date();
  const overdueComplaints = await prisma.complaint.count({
    where: {
      status: { in: ['SUBMITTED', 'IN_PROGRESS'] },
      slaDeadline: { lt: now },
    },
  });

  const invoices = await prisma.invoice.findMany({ select: { totalAmount: true, status: true } });
  let totalBilled = 0;
  let totalPaid = 0;
  invoices.forEach((inv) => {
    const amt = Number(inv.totalAmount);
    totalBilled += amt;
    if (inv.status === 'PAID') totalPaid += amt;
  });

  res.json({
    success: true,
    data: {
      totalApartments,
      totalResidents,
      openComplaints,
      overdueComplaints,
      totalBilled,
      totalDebt: totalBilled - totalPaid,
    },
  });
});

export default router;