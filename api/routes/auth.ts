import { Router, type Request, type Response } from 'express';
import { EmployeeRepository } from '../repositories/RoomRepository.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();
const employeeRepo = new EmployeeRepository();

router.post('/login', (req: Request, res: Response): void => {
  const { username, password } = req.body;
  
  const employee = employeeRepo.findByEmployeeNo(username?.toUpperCase());
  
  if (!employee) {
    res.status(401).json({
      success: false,
      message: '用户名或密码错误',
    });
    return;
  }

  const role = employee.position?.includes('管理员') || username === 'admin' ? 'admin' : 'employee';

  res.json({
    success: true,
    data: {
      user: {
        id: employee.id,
        name: employee.name,
        employeeNo: employee.employee_no,
        department: employee.department,
        position: employee.position,
        gender: employee.gender,
        role,
      },
      token: `mock-token-${employee.id}-${Date.now()}`,
    },
  });
});

router.post('/logout', (_req: Request, res: Response): void => {
  res.json({
    success: true,
    message: '登出成功',
  });
});

router.get('/me', authMiddleware, (req: AuthRequest, res: Response): void => {
  const user = req.user;
  if (!user) {
    res.status(401).json({ success: false, message: '未登录' });
    return;
  }
  const employee = employeeRepo.findById(user.id);
  if (employee) {
    const role = employee.position?.includes('管理员') ? 'admin' : 'employee';
    res.json({
      success: true,
      data: {
        id: employee.id,
        name: employee.name,
        employeeNo: employee.employee_no,
        department: employee.department,
        position: employee.position,
        gender: employee.gender,
        role,
      },
    });
  } else {
    res.json({ success: true, data: user });
  }
});

export default router;
