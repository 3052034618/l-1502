import { BedRepository, DormitoryRepository, RoomRepository, EmployeeRepository } from '../repositories/RoomRepository.js';
import { CheckInRepository, CheckOutRepository } from '../repositories/CheckInRepository.js';
import { WarningRepository, SettingRepository, LogRepository } from '../repositories/WarningLogRepository.js';
import type { ImportResult, ImportError, ReportData } from '../../../shared/types.js';
import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import { saveDb, genId, getDb } from '../database/index.js';

export class RoomService {
  private dormRepo = new DormitoryRepository();
  private roomRepo = new RoomRepository();
  private bedRepo = new BedRepository();
  private employeeRepo = new EmployeeRepository();

  getDormitories() {
    return this.dormRepo.findAll();
  }

  getDormitoryStats() {
    return this.dormRepo.getStats();
  }

  getRooms(params: any) {
    return this.roomRepo.findAll(params);
  }

  getRoomById(id: string) {
    return this.roomRepo.findById(id);
  }

  getBedsByRoom(roomId: string) {
    return this.bedRepo.findAll({ roomId, pageSize: 100 });
  }

  getAvailableBeds(params: any) {
    return this.bedRepo.findAvailableBeds(params);
  }

  getEmployees(params: any) {
    return this.employeeRepo.findAll(params);
  }

  getDepartments() {
    return this.employeeRepo.getDepartments();
  }

  async importRooms(fileBuffer: Buffer): Promise<ImportResult> {
    const errors: ImportError[] = [];
    let successCount = 0;
    let totalCount = 0;

    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(fileBuffer);
      const worksheet = workbook.worksheets[0];

      if (!worksheet) {
        return { success: false, totalCount: 0, successCount: 0, failCount: 0, errors: [{ row: 0, field: 'file', message: 'Excel文件为空' }] };
      }

      const dormitories = this.dormRepo.findAll();
      const dormMap = new Map(dormitories.map(d => [d.name, d]));

      const validations: Array<{
        rowNum: number;
        dormName: string;
        roomNumber: string;
        floor: number;
        roomType: string;
        bedCount: number;
        department?: string;
      }> = [];

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        
        totalCount++;
        const dormName = row.getCell(1).text?.trim();
        const roomNumber = row.getCell(2).text?.trim();
        const floorStr = row.getCell(3).text?.trim();
        const roomType = row.getCell(4).text?.trim();
        const bedCountStr = row.getCell(5).text?.trim();
        const department = row.getCell(6).text?.trim() || undefined;

        if (!dormName || !roomNumber || !floorStr || !roomType || !bedCountStr) {
          errors.push({ row: rowNumber, field: 'general', message: '必填字段不能为空' });
          return;
        }

        const floor = parseInt(floorStr);
        if (isNaN(floor) || floor < 1 || floor > 30) {
          errors.push({ row: rowNumber, field: 'floor', message: '楼层编号无效（1-30）' });
          return;
        }

        if (!dormMap.has(dormName)) {
          errors.push({ row: rowNumber, field: 'dormName', message: `宿舍楼"${dormName}"不存在` });
          return;
        }

        const dorm = dormMap.get(dormName)!;
        if (floor > dorm.floors) {
          errors.push({ row: rowNumber, field: 'floor', message: `楼层不能超过宿舍楼最大楼层${dorm.floors}` });
          return;
        }

        if (!['single', 'double', 'quad'].includes(roomType)) {
          errors.push({ row: rowNumber, field: 'roomType', message: '房间类型必须是 single、double 或 quad' });
          return;
        }

        const expectedBeds = roomType === 'single' ? 1 : roomType === 'double' ? 2 : 4;
        const bedCount = parseInt(bedCountStr);
        if (isNaN(bedCount) || bedCount !== expectedBeds) {
          errors.push({ row: rowNumber, field: 'bedCount', message: `床位数量与房间类型不匹配（${roomType}应为${expectedBeds}个床位）` });
          return;
        }

        const existing = this.roomRepo.findByDormitoryAndNumber(dorm.id, roomNumber);
        if (existing) {
          errors.push({ row: rowNumber, field: 'roomNumber', message: '房间号已存在' });
          return;
        }

        validations.push({ rowNum: rowNumber, dormName, roomNumber, floor, roomType, bedCount, department });
      });

      if (errors.length > 0) {
        return {
          success: false,
          totalCount,
          successCount: 0,
          failCount: errors.length,
          errors,
        };
      }

      const db = getDb();

      for (const v of validations) {
        const dorm = dormMap.get(v.dormName)!;
        const roomId = genId();
        db.rooms.push({
          id: roomId,
          dormitory_id: dorm.id,
          room_number: v.roomNumber,
          floor: v.floor,
          room_type: v.roomType,
          bed_count: v.bedCount,
          occupied_count: 0,
          department: v.department || null,
          status: 'normal',
        });

        for (let i = 1; i <= v.bedCount; i++) {
          db.beds.push({
            id: genId(),
            room_id: roomId,
            bed_number: String(i),
            status: 'empty',
            current_employee_id: null,
            current_employee_name: null,
            check_in_date: null,
            expected_check_out_date: null,
            last_water_reading: 0,
            last_electricity_reading: 0,
          });
        }
        successCount++;
      }

      saveDb();

      return {
        success: true,
        totalCount,
        successCount,
        failCount: totalCount - successCount,
        errors: [],
      };
    } catch (e: any) {
      return {
        success: false,
        totalCount,
        successCount: 0,
        failCount: totalCount,
        errors: [{ row: 0, field: 'system', message: e.message || '导入失败' }],
      };
    }
  }
}

export class CheckInService {
  private checkInRepo = new CheckInRepository();
  private logRepo = new LogRepository();

  getApplications(params: any) {
    return this.checkInRepo.findAll(params);
  }

  getApplicationById(id: string) {
    return this.checkInRepo.findById(id);
  }

  createApplication(data: any) {
    return this.checkInRepo.create(data);
  }

  matchBed(applicationId: string) {
    const app = this.checkInRepo.findById(applicationId);
    if (!app) throw new Error('申请不存在');
    return this.checkInRepo.matchBed(
      applicationId,
      app.gender,
      app.department,
      app.preferred_room_type
    );
  }

  approve(applicationId: string, bedId: string, operator: any) {
    const result = this.checkInRepo.approve(applicationId, bedId);
    if (result) {
      this.logRepo.create({
        operatorId: operator?.id || 'system',
        operatorName: operator?.name || '系统',
        action: '入住审批',
        module: 'check-in',
        targetId: applicationId,
        targetName: result.employee_name,
        detail: `审批通过，分配至${result.matched_dormitory_name}${result.matched_room_number}室`,
      });
    }
    return result;
  }

  confirm(applicationId: string, operator: any) {
    const app = this.checkInRepo.findById(applicationId);
    if (!app || !app.matched_bed_id) throw new Error('申请或床位信息异常');
    
    const result = this.checkInRepo.confirmCheckIn(applicationId, app.matched_bed_id);
    if (result) {
      this.logRepo.create({
        operatorId: operator?.id || 'system',
        operatorName: operator?.name || '系统',
        action: '入住确认',
        module: 'check-in',
        targetId: applicationId,
        targetName: result.employee_name,
        detail: '员工已入住',
      });
    }
    return result;
  }

  reject(applicationId: string, reason: string, operator: any) {
    const result = this.checkInRepo.reject(applicationId, reason);
    if (result) {
      this.logRepo.create({
        operatorId: operator?.id || 'system',
        operatorName: operator?.name || '系统',
        action: '入住拒绝',
        module: 'check-in',
        targetId: applicationId,
        targetName: result.employee_name,
        detail: `拒绝原因：${reason}`,
      });
    }
    return result;
  }
}

export class CheckOutService {
  private checkOutRepo = new CheckOutRepository();
  private settingRepo = new SettingRepository();
  private logRepo = new LogRepository();

  getApplications(params: any) {
    return this.checkOutRepo.findAll(params);
  }

  getApplicationById(id: string) {
    const app = this.checkOutRepo.findById(id);
    if (!app) return undefined;
    const items = this.checkOutRepo.getFacilityItems(id);
    return { ...app, facilityItems: items };
  }

  createApplication(data: any) {
    return this.checkOutRepo.create(data);
  }

  getFacilityItems(checkOutId: string) {
    return this.checkOutRepo.getFacilityItems(checkOutId);
  }

  updateFacilityItem(itemId: string, status: 'normal' | 'damaged' | 'missing', remark?: string) {
    this.checkOutRepo.updateFacilityItem(itemId, status, remark);
  }

  submitFacilityCheck(checkOutId: string) {
    const items = this.checkOutRepo.getFacilityItems(checkOutId);
    const hasIssues = items.some(i => i.status !== 'normal');
    const result = hasIssues ? '存在设施问题' : '全部正常';
    return this.checkOutRepo.update(checkOutId, {
      status: 'inspecting',
      facilityCheckResult: result,
    });
  }

  calculateFee(checkOutId: string, waterReading: number, electricityReading: number) {
    const waterPrice = this.settingRepo.getNumberValue('water_unit_price', 4.5);
    const electricityPrice = this.settingRepo.getNumberValue('electricity_unit_price', 1.2);
    return this.checkOutRepo.calculateFee(checkOutId, waterReading, electricityReading, waterPrice, electricityPrice);
  }

  confirmCheckOut(checkOutId: string, operator: any) {
    const result = this.checkOutRepo.confirmCheckOut(checkOutId);
    if (result) {
      this.logRepo.create({
        operatorId: operator?.id || 'system',
        operatorName: operator?.name || '系统',
        action: '退宿处理',
        module: 'check-out',
        targetId: checkOutId,
        targetName: result.employee_name,
        detail: `完成退宿，费用${result.total_fee?.toFixed(2) || 0}元`,
      });
    }
    return result;
  }

  cancel(checkOutId: string, reason: string, operator: any) {
    const result = this.checkOutRepo.cancel(checkOutId, reason);
    if (result) {
      this.logRepo.create({
        operatorId: operator?.id || 'system',
        operatorName: operator?.name || '系统',
        action: '退宿取消',
        module: 'check-out',
        targetId: checkOutId,
        targetName: result.employee_name,
        detail: `取消原因：${reason}`,
      });
    }
    return result;
  }
}

export class WarningService {
  private warningRepo = new WarningRepository();
  private bedRepo = new BedRepository();
  private settingRepo = new SettingRepository();
  private logRepo = new LogRepository();

  getWarnings(params: any) {
    return this.warningRepo.findAll(params);
  }

  getWarningById(id: string) {
    return this.warningRepo.findById(id);
  }

  getPendingCount() {
    return this.warningRepo.getPendingCount();
  }

  markNotified(id: string) {
    return this.warningRepo.markNotified(id);
  }

  resolve(id: string, remark?: string) {
    const result = this.warningRepo.resolve(id, remark);
    if (result) {
      this.logRepo.create({
        operatorId: 'system',
        operatorName: '系统',
        action: '预警处理',
        module: 'warning',
        targetId: id,
        targetName: result.employee_name,
        detail: `预警已处理：${remark || '已解决'}`,
      });
    }
    return result;
  }

  scanAndGenerateWarnings() {
    const warningDays = this.settingRepo.getNumberValue('warning_days_before', 7);
    const beds = this.bedRepo.getOccupiedBedsWithExpiry();
    const today = dayjs();
    const generated: string[] = [];

    for (const bed of beds) {
      if (!bed.expected_check_out_date) continue;
      
      const expireDate = dayjs(bed.expected_check_out_date);
      const diffDays = expireDate.diff(today, 'day');

      if (diffDays >= 0 && diffDays <= warningDays) {
        if (!this.warningRepo.existsForBedAndType(bed.id, 'expiring')) {
          this.warningRepo.create({
            type: 'expiring',
            employeeId: bed.current_employee_id!,
            employeeName: bed.current_employee_name!,
            bedId: bed.id,
            roomNumber: bed.roomNumber!,
            expireDate: bed.expected_check_out_date!,
            daysRemaining: diffDays,
          });
          generated.push(bed.id);
        }
      } else if (diffDays < 0) {
        if (!this.warningRepo.existsForBedAndType(bed.id, 'overdue')) {
          this.warningRepo.create({
            type: 'overdue',
            employeeId: bed.current_employee_id!,
            employeeName: bed.current_employee_name!,
            bedId: bed.id,
            roomNumber: bed.roomNumber!,
            expireDate: bed.expected_check_out_date!,
            daysOverdue: Math.abs(diffDays),
          });
          generated.push(bed.id);
        }
      }
    }

    return {
      scanned: beds.length,
      generated: generated.length,
      generatedBeds: generated,
    };
  }
}

export class ReportService {
  private dormRepo = new DormitoryRepository();
  private roomRepo = new RoomRepository();
  private bedRepo = new BedRepository();
  private checkInRepo = new CheckInRepository();
  private checkOutRepo = new CheckOutRepository();
  private settingRepo = new SettingRepository();

  getReportData(startDate: string, endDate: string): ReportData {
    const stats = this.dormRepo.getStats();
    const dormitoryStats = stats.map(s => ({
      dormitoryName: s.name,
      totalBeds: s.total_beds,
      occupiedBeds: s.occupied_beds,
      occupancyRate: s.total_beds > 0 ? Math.round((s.occupied_beds / s.total_beds) * 10000) / 100 : 0,
    }));

    const totalBeds = stats.reduce((sum, s) => sum + s.total_beds, 0);
    const occupiedBeds = stats.reduce((sum, s) => sum + s.occupied_beds, 0);
    const currentOccupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 10000) / 100 : 0;

    const occupancyTrend = this.generateOccupancyTrend(startDate, endDate);

    const checkOuts = this.checkOutRepo.findAll({
      startDate,
      endDate,
      pageSize: 1000,
    });

    let totalWaterFee = 0;
    let totalElectricityFee = 0;
    const completedCheckOuts = checkOuts.list.filter(c => c.status === 'completed');
    for (const co of completedCheckOuts) {
      totalWaterFee += co.water_fee || 0;
      totalElectricityFee += co.electricity_fee || 0;
    }

    const avgWater = completedCheckOuts.length > 0 ? Math.round((totalWaterFee / completedCheckOuts.length) * 100) / 100 : 0;
    const avgElectricity = completedCheckOuts.length > 0 ? Math.round((totalElectricityFee / completedCheckOuts.length) * 100) / 100 : 0;

    const utilityTrend = this.generateUtilityTrend(startDate, endDate);

    const durations = this.calculateCheckOutDurations(completedCheckOuts);
    const avgDays = durations.length > 0
      ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
      : 0;

    const breakdown = [
      { range: '1天以内', count: durations.filter(d => d <= 1).length },
      { range: '1-3天', count: durations.filter(d => d > 1 && d <= 3).length },
      { range: '3-7天', count: durations.filter(d => d > 3 && d <= 7).length },
      { range: '7天以上', count: durations.filter(d => d > 7).length },
    ];

    return {
      dateRange: { start: startDate, end: endDate },
      occupancyRate: {
        current: currentOccupancyRate,
        trend: occupancyTrend,
      },
      averageUtility: {
        water: avgWater,
        electricity: avgElectricity,
        trend: utilityTrend,
      },
      checkOutDuration: {
        averageDays: avgDays,
        breakdown,
      },
      dormitoryStats,
    };
  }

  private generateOccupancyTrend(startDate: string, endDate: string) {
    const start = dayjs(startDate);
    const end = dayjs(endDate);
    const days = end.diff(start, 'day') + 1;
    const trend: { date: string; rate: number }[] = [];

    const stats = this.dormRepo.getStats();
    const totalBeds = stats.reduce((sum, s) => sum + s.total_beds, 0);
    const baseOccupancy = totalBeds > 0
      ? Math.round((stats.reduce((sum, s) => sum + s.occupied_beds, 0) / totalBeds) * 10000) / 100
      : 0;

    for (let i = 0; i < days; i++) {
      const date = start.add(i, 'day');
      const variation = (Math.random() - 0.5) * 5;
      const rate = Math.max(30, Math.min(95, baseOccupancy + variation));
      trend.push({
        date: date.format('YYYY-MM-DD'),
        rate: Math.round(rate * 100) / 100,
      });
    }

    return trend;
  }

  private generateUtilityTrend(startDate: string, endDate: string) {
    const start = dayjs(startDate);
    const end = dayjs(endDate);
    const months: string[] = [];
    let current = start.startOf('month');
    const endMonth = end.endOf('month');
    
    while (current.isBefore(endMonth) || current.isSame(endMonth, 'month')) {
      months.push(current.format('YYYY-MM'));
      current = current.add(1, 'month');
    }

    const waterPrice = this.settingRepo.getNumberValue('water_unit_price', 4.5);
    const electricityPrice = this.settingRepo.getNumberValue('electricity_unit_price', 1.2);

    return months.map(month => {
      const avgWaterUsage = 8 + Math.random() * 4;
      const avgElectricityUsage = 40 + Math.random() * 20;
      return {
        date: month,
        waterFee: Math.round(avgWaterUsage * waterPrice * 100) / 100,
        electricityFee: Math.round(avgElectricityUsage * electricityPrice * 100) / 100,
      };
    });
  }

  private calculateCheckOutDurations(checkOuts: any[]) {
    const durations: number[] = [];
    for (const co of checkOuts) {
      if (co.apply_time && co.complete_time) {
        const start = dayjs(co.apply_time);
        const end = dayjs(co.complete_time);
        const days = end.diff(start, 'day', true);
        durations.push(days);
      }
    }
    return durations;
  }

  async generateExcelReport(startDate: string, endDate: string): Promise<Buffer> {
    const data = this.getReportData(startDate, endDate);
    const workbook = new ExcelJS.Workbook();

    const sheet1 = workbook.addWorksheet('入住率统计');
    sheet1.columns = [
      { header: '日期', key: 'date', width: 15 },
      { header: '入住率(%)', key: 'rate', width: 15 },
    ];
    data.occupancyRate.trend.forEach(t => {
      sheet1.addRow(t);
    });

    const sheet2 = workbook.addWorksheet('水电费统计');
    sheet2.columns = [
      { header: '月份', key: 'date', width: 15 },
      { header: '平均水费(元)', key: 'waterFee', width: 15 },
      { header: '平均电费(元)', key: 'electricityFee', width: 15 },
    ];
    data.averageUtility.trend.forEach(t => {
      sheet2.addRow(t);
    });

    const sheet3 = workbook.addWorksheet('各楼栋统计');
    sheet3.columns = [
      { header: '宿舍楼', key: 'dormitoryName', width: 15 },
      { header: '总床位', key: 'totalBeds', width: 12 },
      { header: '已入住', key: 'occupiedBeds', width: 12 },
      { header: '入住率(%)', key: 'occupancyRate', width: 12 },
    ];
    data.dormitoryStats.forEach(s => {
      sheet3.addRow(s);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}

export class LogService {
  private logRepo = new LogRepository();

  getLogs(params: any) {
    return this.logRepo.findAll(params);
  }

  getLogById(id: string) {
    return this.logRepo.findById(id);
  }

  createLog(data: any) {
    return this.logRepo.create(data);
  }

  exportLogs(params: any) {
    return this.logRepo.getAllForExport(params);
  }
}

export class SettingService {
  private settingRepo = new SettingRepository();

  getSettings() {
    return this.settingRepo.findAll();
  }

  getSetting(key: string) {
    return this.settingRepo.findByKey(key);
  }

  updateSetting(key: string, value: string, description?: string) {
    return this.settingRepo.update(key, value, description);
  }

  batchUpdateSettings(settings: { key: string; value: string; description?: string }[]) {
    return this.settingRepo.batchUpdate(settings);
  }
}

export default { RoomService, CheckInService, CheckOutService, WarningService, ReportService, LogService, SettingService };
