import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest, logOperation } from '../middleware/auth.js';
import { WarningService, ReportService, LogService, SettingService } from '../services/index.js';
import ExcelJS from 'exceljs';

const router = Router();
const warningService = new WarningService();
const reportService = new ReportService();
const logService = new LogService();
const settingService = new SettingService();

router.get('/warnings', authMiddleware, (req: Request, res: Response) => {
  const { page = 1, pageSize = 10, status, type, keyword } = req.query;
  const result = warningService.getWarnings({
    page: Number(page),
    pageSize: Number(pageSize),
    status: status as string,
    type: type as string,
    keyword: keyword as string,
  });
  res.json({ success: true, data: result.list, total: result.total });
});

router.get('/warnings/pending-count', authMiddleware, (_req: Request, res: Response) => {
  const count = warningService.getPendingCount();
  res.json({ success: true, data: { count } });
});

router.get('/warnings/:id', authMiddleware, (req: Request, res: Response) => {
  const warning = warningService.getWarningById(req.params.id);
  if (!warning) {
    res.status(404).json({ success: false, message: '预警记录不存在' });
    return;
  }
  res.json({ success: true, data: warning });
});

router.post('/warnings/:id/notify', authMiddleware, logOperation('warning', '通知管理员'), (req: AuthRequest, res: Response) => {
  const warning = warningService.markNotified(req.params.id);
  res.json({ success: true, data: warning });
});

router.post('/warnings/:id/resolve', authMiddleware, logOperation('warning', '处理预警'), (req: AuthRequest, res: Response) => {
  const { remark } = req.body;
  const warning = warningService.resolve(req.params.id, remark);
  res.json({ success: true, data: warning });
});

router.post('/warnings/scan', authMiddleware, (_req: AuthRequest, res: Response) => {
  const result = warningService.scanAndGenerateWarnings();
  res.json({ success: true, data: result });
});

router.get('/reports', authMiddleware, (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;
  const start = (startDate as string) || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const end = (endDate as string) || new Date().toISOString().split('T')[0];
  const data = reportService.getReportData(start, end);
  res.json({ success: true, data });
});

router.get('/reports/export/excel', authMiddleware, async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;
  const start = (startDate as string) || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const end = (endDate as string) || new Date().toISOString().split('T')[0];
  
  try {
    const buffer = await reportService.generateExcelReport(start, end);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="dormitory-report-${start}-${end}.xlsx"`);
    res.send(buffer);
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

router.get('/logs', authMiddleware, (req: Request, res: Response) => {
  const { page = 1, pageSize = 20, module, action, keyword, startTime, endTime } = req.query;
  const result = logService.getLogs({
    page: Number(page),
    pageSize: Number(pageSize),
    module: module as string,
    action: action as string,
    keyword: keyword as string,
    startTime: startTime as string,
    endTime: endTime as string,
  });
  res.json({ success: true, data: result.list, total: result.total });
});

router.get('/logs/export', authMiddleware, async (req: Request, res: Response) => {
  const { module, action, keyword, startTime, endTime } = req.query;
  const logs = logService.exportLogs({
    module: module as string,
    action: action as string,
    keyword: keyword as string,
    startTime: startTime as string,
    endTime: endTime as string,
  });

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('操作日志');
  sheet.columns = [
    { header: '时间', key: 'create_time', width: 20 },
    { header: '操作人', key: 'operator_name', width: 15 },
    { header: '模块', key: 'module', width: 15 },
    { header: '操作', key: 'action', width: 15 },
    { header: '目标对象', key: 'target_name', width: 20 },
    { header: '详情', key: 'detail', width: 40 },
    { header: 'IP', key: 'ip', width: 15 },
  ];
  
  logs.forEach(log => {
    sheet.addRow(log);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="operation-logs.xlsx"`);
  res.send(Buffer.from(buffer));
});

router.get('/settings', authMiddleware, (_req: Request, res: Response) => {
  const settings = settingService.getSettings();
  res.json({ success: true, data: settings });
});

router.put('/settings', authMiddleware, logOperation('settings', '更新设置'), (req: AuthRequest, res: Response) => {
  const { settings } = req.body;
  const result = settingService.batchUpdateSettings(settings);
  res.json({ success: true, data: result });
});

router.get('/settings/:key', authMiddleware, (req: Request, res: Response) => {
  const setting = settingService.getSetting(req.params.key);
  if (!setting) {
    res.status(404).json({ success: false, message: '设置项不存在' });
    return;
  }
  res.json({ success: true, data: setting });
});

export default router;
