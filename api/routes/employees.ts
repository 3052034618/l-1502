import { Router, Request, Response } from 'express';
import { EmployeeRepository } from '../repositories/RoomRepository.js';
import { authMiddleware, AuthRequest, logOperation } from '../middleware/auth.js';

const router = Router();
const employeeRepo = new EmployeeRepository();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, keyword, department, status } = req.query;
  const result = employeeRepo.findAll({
    page: Number(page),
    pageSize: Number(pageSize),
    keyword: keyword as string,
    department: department as string,
    status: status as string,
  });
  res.json({ success: true, data: result.list, total: result.total });
});

router.get('/departments', authMiddleware, (_req: Request, res: Response) => {
  const departments = employeeRepo.getDepartments();
  res.json({ success: true, data: departments });
});

router.get('/:id', authMiddleware, (req: Request, res: Response) => {
  const employee = employeeRepo.findById(req.params.id);
  if (!employee) {
    res.status(404).json({ success: false, message: '员工不存在' });
    return;
  }
  res.json({ success: true, data: employee });
});

router.post('/', authMiddleware, logOperation('employee', '新增员工'), (req: AuthRequest, res: Response) => {
  const employee = employeeRepo.create(req.body);
  res.json({ success: true, data: employee });
});

router.put('/:id', authMiddleware, logOperation('employee', '更新员工'), (req: AuthRequest, res: Response) => {
  const employee = employeeRepo.update(req.params.id, req.body);
  res.json({ success: true, data: employee });
});

router.delete('/:id', authMiddleware, logOperation('employee', '删除员工'), (req: AuthRequest, res: Response) => {
  employeeRepo.delete(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

export default router;
