import { getDb, saveDb, genId, paginate, nowStr } from '../database/index.js';
import dayjs from 'dayjs';

export class WarningRepository {
  private get db() { return getDb(); }

  findAll(params: {
    page?: number;
    pageSize?: number;
    status?: string;
    type?: string;
    keyword?: string;
  }) {
    const { page = 1, pageSize = 10, status, type, keyword } = params;
    let list = [...this.db.warningRecords];

    if (status) list = list.filter(w => w.status === status);
    if (type) list = list.filter(w => w.type === type);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(w => 
        w.employee_name.toLowerCase().includes(kw) || 
        w.room_number.toLowerCase().includes(kw)
      );
    }

    list.sort((a, b) => b.create_time.localeCompare(a.create_time));
    return paginate(list, page, pageSize);
  }

  findById(id: string) {
    return this.db.warningRecords.find(w => w.id === id);
  }

  create(data: any) {
    const wrn = {
      id: genId(),
      type: data.type,
      employee_id: data.employeeId,
      employee_name: data.employeeName,
      bed_id: data.bedId,
      room_number: data.roomNumber,
      expire_date: data.expireDate,
      days_remaining: data.daysRemaining ?? null,
      days_overdue: data.daysOverdue ?? null,
      status: 'pending',
      create_time: nowStr(),
      notify_time: null,
      resolve_time: null,
      remark: null,
    };
    this.db.warningRecords.push(wrn);
    saveDb();
    return wrn;
  }

  update(id: string, data: any) {
    const wrn = this.findById(id);
    if (!wrn) return undefined;
    if (data.status !== undefined) wrn.status = data.status;
    if (data.notifyTime !== undefined) wrn.notify_time = data.notifyTime;
    if (data.resolveTime !== undefined) wrn.resolve_time = data.resolveTime;
    if (data.remark !== undefined) wrn.remark = data.remark;
    saveDb();
    return wrn;
  }

  markNotified(id: string) {
    return this.update(id, { status: 'notified', notifyTime: nowStr() });
  }

  resolve(id: string, remark?: string) {
    return this.update(id, { status: 'resolved', resolveTime: nowStr(), remark });
  }

  getPendingCount() {
    return this.db.warningRecords.filter(w => w.status === 'pending').length;
  }

  existsForBedAndType(bedId: string, type: string) {
    return this.db.warningRecords.some(w => w.bed_id === bedId && w.type === type && w.status !== 'resolved');
  }
}

export class LogRepository {
  private get db() { return getDb(); }

  findAll(params: {
    page?: number;
    pageSize?: number;
    module?: string;
    action?: string;
    operatorId?: string;
    targetId?: string;
    targetName?: string;
    startTime?: string;
    endTime?: string;
    keyword?: string;
  }) {
    const { page = 1, pageSize = 20, module, action, operatorId, targetId, targetName, startTime, endTime, keyword } = params;
    let list = [...this.db.operationLogs];

    if (module) list = list.filter(l => l.module === module);
    if (action) list = list.filter(l => l.action === action);
    if (operatorId) list = list.filter(l => l.operator_id === operatorId);
    if (targetId) list = list.filter(l => l.target_id === targetId);
    if (targetName) list = list.filter(l => l.target_name?.includes(targetName));
    if (startTime) list = list.filter(l => l.create_time >= startTime);
    if (endTime) list = list.filter(l => l.create_time <= `${endTime} 23:59:59`);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(l => 
        l.operator_name.toLowerCase().includes(kw) || 
        (l.detail || '').toLowerCase().includes(kw) ||
        (l.target_name || '').toLowerCase().includes(kw)
      );
    }

    list.sort((a, b) => b.create_time.localeCompare(a.create_time));
    return paginate(list, page, pageSize);
  }

  findById(id: string) {
    return this.db.operationLogs.find(l => l.id === id);
  }

  create(data: any) {
    const log = {
      id: genId(),
      operator_id: data.operatorId,
      operator_name: data.operatorName,
      action: data.action,
      module: data.module,
      target_id: data.targetId || null,
      target_name: data.targetName || null,
      detail: data.detail || null,
      ip: data.ip || null,
      create_time: nowStr(),
    };
    this.db.operationLogs.push(log);
    saveDb();
    return log;
  }

  getAllForExport(params: {
    module?: string;
    action?: string;
    startTime?: string;
    endTime?: string;
    keyword?: string;
  }) {
    let list = [...this.db.operationLogs];
    if (params.module) list = list.filter(l => l.module === params.module);
    if (params.action) list = list.filter(l => l.action === params.action);
    if (params.startTime) list = list.filter(l => l.create_time >= params.startTime);
    if (params.endTime) list = list.filter(l => l.create_time <= `${params.endTime} 23:59:59`);
    if (params.keyword) {
      const kw = params.keyword.toLowerCase();
      list = list.filter(l => 
        l.operator_name.toLowerCase().includes(kw) || 
        (l.detail || '').toLowerCase().includes(kw)
      );
    }
    list.sort((a, b) => b.create_time.localeCompare(a.create_time));
    return list;
  }
}

export class SettingRepository {
  private get db() { return getDb(); }

  findAll() {
    return [...this.db.systemSettings].sort((a, b) => a.key.localeCompare(b.key));
  }

  findByKey(key: string) {
    return this.db.systemSettings.find(s => s.key === key);
  }

  getValue(key: string, defaultValue: string = ''): string {
    const setting = this.findByKey(key);
    return setting?.value || defaultValue;
  }

  getNumberValue(key: string, defaultValue: number = 0): number {
    const value = this.getValue(key, String(defaultValue));
    const num = parseFloat(value);
    return isNaN(num) ? defaultValue : num;
  }

  update(key: string, value: string, description?: string) {
    const existing = this.findByKey(key);
    if (existing) {
      existing.value = value;
      if (description !== undefined) existing.description = description;
    } else {
      this.db.systemSettings.push({
        id: genId(),
        key,
        value,
        description: description || null,
      });
    }
    saveDb();
    return this.findByKey(key);
  }

  batchUpdate(settings: { key: string; value: string; description?: string }[]) {
    for (const s of settings) {
      this.update(s.key, s.value, s.description);
    }
    return this.findAll();
  }
}

export default { WarningRepository, LogRepository, SettingRepository };
