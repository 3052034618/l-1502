import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest, logOperation } from '../middleware/auth.js';
import { CheckInService } from '../services/index.js';

const router = Router();
const checkInService = new CheckInService();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, status, keyword, department, startDate, endDate } = req.query;
  const result = checkInService.getApplications({
    page: Number(page),
    pageSize: Number(pageSize),
    status: status as string,
    keyword: keyword as string,
    department: department as string,
    startDate: startDate as string,
    endDate: endDate as string,
  });
  res.json({ success: true, data: result.list, total: result.total });
});

router.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const app = checkInService.getApplicationById(req.params.id);
  if (!app) {
    res.status(404).json({ success: false, message: '申请不存在' });
    return;
  }
  res.json({ success: true, data: app });
});

router.post('/', authMiddleware, logOperation('check-in', '提交申请'), (req: AuthRequest, res: Response) => {
  const app = checkInService.createApplication(req.body);
  res.json({ success: true, data: app });
});

router.post('/:id/match', authMiddleware, logOperation('check-in', '智能匹配'), (req: AuthRequest, res: Response) => {
  const result = checkInService.matchBed(req.params.id);
  res.json({ success: result.success, data: result });
});

router.post('/:id/approve', authMiddleware, logOperation('check-in', '审批通过'), (req: AuthRequest, res: Response) => {
  try {
    const { bedId } = req.body;
    const app = checkInService.approve(req.params.id, bedId, req.user);
    res.json({ success: true, data: app });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/:id/confirm', authMiddleware, logOperation('check-in', '确认入住'), (req: AuthRequest, res: Response) => {
  try {
    const app = checkInService.confirm(req.params.id, req.user);
    res.json({ success: true, data: app });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/:id/reject', authMiddleware, logOperation('check-in', '申请拒绝'), (req: AuthRequest, res: Response) => {
  const { reason } = req.body;
  const app = checkInService.reject(req.params.id, reason, req.user);
  res.json({ success: true, data: app });
});

export default router;
