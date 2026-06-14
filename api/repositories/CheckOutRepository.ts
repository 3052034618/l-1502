import { getDb } from '../database/index.js';
import { v4 as uuidv4 } from 'uuid';
import type { CheckOutApplication, FacilityCheckItem } from '../../../shared/types.js';
import { BedRepository } from './RoomRepository.js';

const DEFAULT_FACILITY_ITEMS = [
  '床铺', '衣柜', '书桌', '椅子', '空调', '灯具', '窗帘', '门锁',
];

export class CheckOutRepository {
  private db = getDb();
  private bedRepo = new BedRepository();

  findAll(params: {
    page?: number;
    pageSize?: number;
    status?: string;
    keyword?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const { page = 1, pageSize = 10, status, keyword, startDate, endDate } = params;
    const conditions: string[] = [];
    const values: any[] = [];

    if (status) {
      conditions.push('status = ?');
      values.push(status);
    }
    if (keyword) {
      conditions.push('(employee_name LIKE ? OR room_number LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (startDate) {
      conditions.push('apply_time >= ?');
      values.push(startDate);
    }
    if (endDate) {
      conditions.push('apply_time <= ?');
      values.push(`${endDate} 23:59:59`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const countStmt = this.db.prepare(`SELECT COUNT(*) as total FROM check_out_application ${where}`);
    const { total } = countStmt.get(...values) as { total: number };

    const offset = (page - 1) * pageSize;
    const listStmt = this.db.prepare(
      `SELECT * FROM check_out_application ${where} ORDER BY apply_time DESC LIMIT ? OFFSET ?`
    );
    const list = listStmt.all(...values, pageSize, offset) as CheckOutApplication[];

    return { list, total, page, pageSize };
  }

  findById(id: string) {
    return this.db.prepare(
      'SELECT * FROM check_out_application WHERE id = ?'
    ).get(id) as CheckOutApplication | undefined;
  }

  findByEmployeeId(employeeId: string) {
    return this.db.prepare(
      'SELECT * FROM check_out_application WHERE employee_id = ? ORDER BY apply_time DESC'
    ).all(employeeId) as CheckOutApplication[];
  }

  create(data: Omit<CheckOutApplication, 'id' | 'applyTime' | 'status'>) {
    const id = uuidv4();
    const bed = this.bedRepo.findById(data.bedId);
    if (!bed) throw new Error('床位不存在');

    const tx = this.db.transaction(() => {
      this.db.prepare(
        `INSERT INTO check_out_application (id, employee_id, employee_name, bed_id, room_number, check_out_date, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`
      ).run(id, data.employeeId, data.employeeName, data.bedId, data.roomNumber, data.checkOutDate);

      for (const itemName of DEFAULT_FACILITY_ITEMS) {
        this.db.prepare(
          'INSERT INTO facility_check_item (id, check_out_id, item_name, status) VALUES (?, ?, ?, ?)'
        ).run(uuidv4(), id, itemName, 'normal');
      }
    });

    tx();
    return this.findById(id)!;
  }

  update(id: string, data: Partial<CheckOutApplication>) {
    const fields: string[] = [];
    const values: any[] = [];
    if (data.status) { fields.push('status = ?'); values.push(data.status); }
    if (data.checkOutDate) { fields.push('check_out_date = ?'); values.push(data.checkOutDate); }
    if (data.facilityCheckResult !== undefined) { fields.push('facility_check_result = ?'); values.push(data.facilityCheckResult); }
    if (data.waterReading !== undefined) { fields.push('water_reading = ?'); values.push(data.waterReading); }
    if (data.lastWaterReading !== undefined) { fields.push('last_water_reading = ?'); values.push(data.lastWaterReading); }
    if (data.waterFee !== undefined) { fields.push('water_fee = ?'); values.push(data.waterFee); }
    if (data.electricityReading !== undefined) { fields.push('electricity_reading = ?'); values.push(data.electricityReading); }
    if (data.lastElectricityReading !== undefined) { fields.push('last_electricity_reading = ?'); values.push(data.lastElectricityReading); }
    if (data.electricityFee !== undefined) { fields.push('electricity_fee = ?'); values.push(data.electricityFee); }
    if (data.totalFee !== undefined) { fields.push('total_fee = ?'); values.push(data.totalFee); }
    if (data.completeTime !== undefined) { fields.push('complete_time = ?'); values.push(data.completeTime); }
    if (data.remark !== undefined) { fields.push('remark = ?'); values.push(data.remark); }
    values.push(id);
    this.db.prepare(`UPDATE check_out_application SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  getFacilityItems(checkOutId: string) {
    return this.db.prepare(
      'SELECT * FROM facility_check_item WHERE check_out_id = ? ORDER BY id'
    ).all(checkOutId) as FacilityCheckItem[];
  }

  updateFacilityItem(itemId: string, status: 'normal' | 'damaged' | 'missing', remark?: string) {
    this.db.prepare(
      'UPDATE facility_check_item SET status = ?, remark = ? WHERE id = ?'
    ).run(status, remark || null, itemId);
  }

  calculateFee(checkOutId: string, waterReading: number, electricityReading: number, waterPrice: number, electricityPrice: number) {
    const checkOut = this.findById(checkOutId);
    if (!checkOut) throw new Error('退宿申请不存在');

    const bed = this.bedRepo.findById(checkOut.bedId);
    if (!bed) throw new Error('床位不存在');

    const lastWaterReading = bed.lastWaterReading || 0;
    const lastElectricityReading = bed.lastElectricityReading || 0;

    const waterUsage = Math.max(0, waterReading - lastWaterReading);
    const electricityUsage = Math.max(0, electricityReading - lastElectricityReading);

    const roomId = bed.roomId;
    const occupiedBeds = this.db.prepare(
      "SELECT COUNT(*) as count FROM bed WHERE room_id = ? AND status = 'occupied'"
    ).get(roomId) as { count: number };
    const shareCount = Math.max(1, occupiedBeds.count);

    const waterFee = waterUsage * waterPrice;
    const electricityFee = electricityUsage * electricityPrice;
    const personalWaterFee = waterFee / shareCount;
    const personalElectricityFee = electricityFee / shareCount;
    const totalFee = personalWaterFee + personalElectricityFee;

    const tx = this.db.transaction(() => {
      this.update(checkOutId, {
        waterReading,
        lastWaterReading,
        waterFee: personalWaterFee,
        electricityReading,
        lastElectricityReading,
        electricityFee: personalElectricityFee,
        totalFee: Number(totalFee.toFixed(2)),
        status: 'fee_calculating',
      });
    });

    tx();
    return this.findById(checkOutId);
  }

  confirmCheckOut(checkOutId: string) {
    const checkOut = this.findById(checkOutId);
    if (!checkOut) throw new Error('退宿申请不存在');

    const bed = this.bedRepo.findById(checkOut.bedId);
    if (!bed) throw new Error('床位不存在');

    const tx = this.db.transaction(() => {
      const newWaterReading = checkOut.waterReading || bed.lastWaterReading;
      const newElectricityReading = checkOut.electricityReading || bed.lastElectricityReading;

      this.bedRepo.update(checkOut.bedId, {
        status: 'empty',
        currentEmployeeId: undefined,
        currentEmployeeName: undefined,
        checkInDate: undefined,
        expectedCheckOutDate: undefined,
        lastWaterReading: newWaterReading,
        lastElectricityReading: newElectricityReading,
      });

      const roomId = bed.roomId;
      this.db.prepare(
        `UPDATE room SET occupied_count = (
          SELECT COUNT(*) FROM bed WHERE room_id = ? AND status = 'occupied'
         ) WHERE id = ?`
      ).run(roomId, roomId);

      this.update(checkOutId, {
        status: 'completed',
        completeTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
      });
    });

    tx();
    return this.findById(checkOutId);
  }

  cancel(checkOutId: string, reason: string) {
    return this.update(checkOutId, {
      status: 'cancelled',
      remark: reason,
    });
  }
}

export default CheckOutRepository;
