import { Router } from "express";
import { authenticate , authorize } from "../../middlewares/auth";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);

//1 lay danh sach thong bao
router.get('/', async (req, res) => {
    const list = await prisma.announcement.findMany({
    include: {
        author: { select: { fullName: true,role: true } },
    },
    orderBy: [{isUrgent: "desc"}, {createdAt: "desc"}],
   });
    res.json({success: true, data: list});
    });

    //2 ban quan ly dang thong bao
    router.post('/', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
        const { title, content, isUrgent, authorId } = req.body;
        if (!title || !content ) {
            return res.status(400).json({ success: false, message: 'vui long nhap lai tieu de ' });
        }
        const announcement = await prisma.announcement.create({
            data: {
                title,
                content,
                isUrgent: Boolean(isUrgent),
                authorId: req.user!.userId,
            },
        });
        res.json({ success: true, data: announcement });
    });
    // 3 ban quan ly xoa thong bao
    router.delete('/:id', authorize(['ADMIN', 'MANAGER']), async (req, res) => {
       await prisma.announcement.delete({where: {id: req.params.id}});
       res.json({success: true, message: 'xoa thong bao thanh cong'});
    });

export default router;  
