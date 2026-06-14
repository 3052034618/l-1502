import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest, logOperation } from '../middleware/auth.js';
import { CheckOutService } from '../services/index.js';

const router = Router();
const checkOutService = new CheckOutService();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, status, keyword, startDate, endDate } = req.query;
  const result = checkOutService.getApplications({
    page: Number(page),
    pageSize: Number(pageSize),
    status: status as string,
    keyword: keyword as string,
    startDate: startDate as string,
    endDate: endDate as string,
  });
  res.json({ success: true, data: result.list, total: result.total });
});

router.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const app = checkOutService.getApplicationById(req.params.id);
  if (!app) {
    res.status(404).json({ success: false, message: '申请不存在' });
    return;
  }
  res.json({ success: true, data: app });
});

router.post('/', authMiddleware, logOperation('check-out', '提交申请'), (req: AuthRequest, res: Response) => {
  try {
    const app = checkOutService.createApplication(req.body);
    res.json({ success: true, data: app });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.get('/:id/facility-items', authMiddleware, (req: Request, res: Response) => {
  const items = checkOutService.getFacilityItems(req.params.id);
  res.json({ success: true, data: items });
});

router.put('/facility-items/:itemId', authMiddleware, logOperation('check-out', '更新检查项'), (req: AuthRequest, res: Response) => {
  const { status, remark } = req.body;
  checkOutService.updateFacilityItem(req.params.itemId, status, remark);
  res.json({ success: true, message: '更新成功' });
});

router.post('/:id/facility-check', authMiddleware, logOperation('check-out', '设施检查'), (req: AuthRequest, res: Response) => {
  const app = checkOutService.submitFacilityCheck(req.params.id);
  res.json({ success: true, data: app });
});

router.post('/:id/calculate-fee', authMiddleware, logOperation('check-out', '费用计算'), (req: AuthRequest, res: Response) => {
  try {
    const { waterReading, electricityReading } = req.body;
    const app = checkOutService.calculateFee(req.params.id, waterReading, electricityReading);
    res.json({ success: true, data: app });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/:id/confirm', authMiddleware, logOperation('check-out', '确认退宿'), (req: AuthRequest, res: Response) => {
  try {
    const app = checkOutService.confirmCheckOut(req.params.id, req.user);
    res.json({ success: true, data: app });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/:id/cancel', authMiddleware, logOperation('check-out', '取消申请'), (req: AuthRequest, res: Response) => {
  const { reason } = req.body;
  const app = checkOutService.cancel(req.params.id, reason);
  res.json({ success: true, data: app });
});

export default router;
