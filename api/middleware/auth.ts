import { Request, Response, NextFunction } from 'express';
import { getDb, genId, nowStr } from '../database/index.js';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    name: string;
    role: string;
    employeeNo: string;
  };
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const userId = req.headers['x-user-id'] as string;
  const userName = req.headers['x-user-name'] as string;
  const userRole = req.headers['x-user-role'] as string;
  const userNo = req.headers['x-user-no'] as string;

  if (!userId || !userName) {
    const db = getDb();
    const admin = db.employees.find((e: any) => e.employee_no === 'ADMIN001');
    if (admin) {
      req.user = {
        id: admin.id,
        name: admin.name,
        role: admin.position?.includes('管理员') ? 'admin' : 'employee',
        employeeNo: admin.employee_no,
      };
    } else {
      req.user = {
        id: 'admin-001',
        name: '系统管理员',
        role: 'admin',
        employeeNo: 'ADMIN001',
      };
    }
  } else {
    req.user = {
      id: userId,
      name: decodeURIComponent(userName),
      role: userRole || 'employee',
      employeeNo: userNo || '',
    };
  }
  next();
}

export function logOperation(module: string, action: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    res.send = function (this: Response, body: any) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          const db = getDb();
          const user = req.user || { id: 'system', name: '系统' };
          let targetId = '';
          let targetName = '';
          let detail = '';

          if (body && typeof body === 'object') {
            if (body.data) {
              if (body.data.id) targetId = body.data.id;
              if (body.data.name) targetName = body.data.name;
              if (body.data.employee_name) targetName = body.data.employee_name;
            }
          }

          db.operationLogs.push({
            id: genId(),
            operator_id: user.id,
            operator_name: user.name,
            action,
            module,
            target_id: targetId || req.params.id || req.body?.id || '',
            target_name: targetName || '',
            detail: detail || `${action}操作成功`,
            ip: req.ip || (req.headers['x-forwarded-for'] as string) || '',
            create_time: nowStr(),
          });
        } catch (e) {
          console.error('Log operation error:', e);
        }
      }
      return originalSend.call(this, body);
    };
    next();
  };
}

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    message: err.message || '服务器内部错误',
  });
}
