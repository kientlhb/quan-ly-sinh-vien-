import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './modules/auth/auth.routes';
import complaintRoutes from './modules/complaints/complaints.routes';
import invoiceRoutes from './modules/invoices/invoices.routes';
import reportRoutes from './modules/reports/reports.routes';
import managementRoutes from './modules/management/management.routes';
import announcementsRoutes from './modules/announcenments/announcenments.routes'; 
// Phải khởi tạo biến app trước khi gọi app.get() hoặc app.use()
const app = express();

app.use(cors());
app.use(express.json());

// Cho phép trình duyệt xem ảnh đã upload trong thư mục uploads
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Route kiểm tra trạng thái server
app.get('/', (req, res) => {
  res.json({
    message: 'CTX Apartment Management API is running successfully!',
    version: '1.0.0',
    status: 'ONLINE',
  });
});

// Các API nghiệp vụ chính
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/complaints', complaintRoutes);
app.use('/api/v1/invoices', invoiceRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/management', managementRoutes);
app.use('/api/v1/announcements', announcementsRoutes);
export default app;