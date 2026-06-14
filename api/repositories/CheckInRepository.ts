import { getDb, saveDb, genId, paginate, nowStr } from '../database/index.js';
import { BedRepository, RoomRepository } from './RoomRepository.js';

const DEFAULT_FACILITY_ITEMS = [
  '床铺', '衣柜', '书桌', '椅子', '空调', '灯具', '窗帘', '门锁',
];

export class CheckInRepository {
  private get db() { return getDb(); }
  private bedRepo = new BedRepository();
  private roomRepo = new RoomRepository();

  findAll(params: {
    page?: number;
    pageSize?: number;
    status?: string;
    keyword?: string;
    department?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const { page = 1, pageSize = 10, status, keyword, department, startDate, endDate } = params;
    let list = [...this.db.checkInApplications];

    if (status) list = list.filter(a => a.status === status);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(a => 
        a.employee_name.toLowerCase().includes(kw) || 
        a.employee_id.toLowerCase().includes(kw)
      );
    }
    if (department) list = list.filter(a => a.department === department);
    if (startDate) list = list.filter(a => a.apply_time >= startDate);
    if (endDate) list = list.filter(a => a.apply_time <= `${endDate} 23:59:59`);

    list.sort((a, b) => b.apply_time.localeCompare(a.apply_time));
    return paginate(list, page, pageSize);
  }

  findById(id: string) {
    return this.db.checkInApplications.find(a => a.id === id);
  }

  findByEmployeeId(employeeId: string) {
    return this.db.checkInApplications
      .filter(a => a.employee_id === employeeId)
      .sort((a, b) => b.apply_time.localeCompare(a.apply_time));
  }

  create(data: any) {
    const app = {
      id: genId(),
      employee_id: data.employeeId,
      employee_name: data.employeeName,
      gender: data.gender,
      department: data.department,
      preferred_room_type: data.preferredRoomType || null,
      check_in_date: data.checkInDate,
      expected_duration: data.expectedDuration,
      status: 'pending',
      matched_bed_id: null,
      matched_room_number: null,
      matched_dormitory_name: null,
      apply_time: nowStr(),
      approve_time: null,
      complete_time: null,
      remark: null,
    };
    this.db.checkInApplications.push(app);
    saveDb();
    return app;
  }

  update(id: string, data: any) {
    const app = this.findById(id);
    if (!app) return undefined;
    if (data.status !== undefined) app.status = data.status;
    if (data.matchedBedId !== undefined) app.matched_bed_id = data.matchedBedId;
    if (data.matchedRoomNumber !== undefined) app.matched_room_number = data.matchedRoomNumber;
    if (data.matchedDormitoryName !== undefined) app.matched_dormitory_name = data.matchedDormitoryName;
    if (data.approveTime !== undefined) app.approve_time = data.approveTime;
    if (data.completeTime !== undefined) app.complete_time = data.completeTime;
    if (data.remark !== undefined) app.remark = data.remark;
    saveDb();
    return app;
  }

  matchBed(applicationId: string, gender: string, department: string, preferredRoomType?: string) {
    const app = this.findById(applicationId);
    if (!app) return { success: false, reason: '申请不存在' };
    if (app.status !== 'pending') return { success: false, reason: '申请状态不允许匹配' };

    let beds = this.bedRepo.findAvailableBeds({ gender, department, preferredRoomType });

    if (beds.length === 0 && preferredRoomType) {
      beds = this.bedRepo.findAvailableBeds({ gender, department });
    }
    if (beds.length === 0 && department) {
      beds = this.bedRepo.findAvailableBeds({ gender, preferredRoomType });
    }
    if (beds.length === 0) {
      beds = this.bedRepo.findAvailableBeds({ gender });
    }
    if (beds.length === 0) {
      return { success: false, reason: '没有可用的床位' };
    }

    const bed = beds[0];
    return {
      success: true,
      bedId: bed.id,
      roomNumber: bed.roomNumber,
      dormitoryName: bed.dormitoryName,
      roomType: (bed as any).roomType,
    };
  }

  confirmCheckIn(applicationId: string, bedId: string) {
    const app = this.findById(applicationId);
    if (!app) throw new Error('申请不存在');

    const bed = this.bedRepo.findById(bedId);
    if (!bed) throw new Error('床位不存在');
    if (bed.status !== 'empty') throw new Error('床位已被占用');

    const checkInDate = app.check_in_date;
    const expectedDuration = app.expected_duration;
    const checkIn = new Date(checkInDate);
    const expectedCheckOut = new Date(checkIn.getTime() + expectedDuration * 24 * 60 * 60 * 1000);
    const expectedCheckOutStr = expectedCheckOut.toISOString().split('T')[0];

    const bedEntry = this.db.beds.find(b => b.id === bedId)!;
    bedEntry.status = 'occupied';
    bedEntry.current_employee_id = app.employee_id;
    bedEntry.current_employee_name = app.employee_name;
    bedEntry.check_in_date = checkInDate;
    bedEntry.expected_check_out_date = expectedCheckOutStr;

    this.roomRepo.updateOccupiedCount(bed.room_id);

    app.status = 'completed';
    app.matched_bed_id = bedId;
    app.matched_room_number = bed.roomNumber;
    app.matched_dormitory_name = bed.dormitoryName;
    app.complete_time = nowStr();

    saveDb();
    return app;
  }

  reject(applicationId: string, reason: string) {
    return this.update(applicationId, { status: 'rejected', remark: reason });
  }

  approve(applicationId: string, bedId: string) {
    const bed = this.bedRepo.findById(bedId);
    if (!bed) throw new Error('床位不存在');

    const bedEntry = this.db.beds.find(b => b.id === bedId)!;
    bedEntry.status = 'reserved';

    this.update(applicationId, {
      status: 'approved',
      matchedBedId: bedId,
      matchedRoomNumber: bed.roomNumber,
      matchedDormitoryName: bed.dormitoryName,
      approveTime: nowStr(),
    });

    saveDb();
    return this.findById(applicationId);
  }
}

export class CheckOutRepository {
  private get db() { return getDb(); }
  private bedRepo = new BedRepository();
  private roomRepo = new RoomRepository();

  findAll(params: {
    page?: number;
    pageSize?: number;
    status?: string;
    keyword?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const { page = 1, pageSize = 10, status, keyword, startDate, endDate } = params;
    let list = [...this.db.checkOutApplications];

    if (status) list = list.filter(a => a.status === status);
    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(a => 
        a.employee_name.toLowerCase().includes(kw) || 
        a.room_number.toLowerCase().includes(kw)
      );
    }
    if (startDate) list = list.filter(a => a.apply_time >= startDate);
    if (endDate) list = list.filter(a => a.apply_time <= `${endDate} 23:59:59`);

    list.sort((a, b) => b.apply_time.localeCompare(a.apply_time));
    return paginate(list, page, pageSize);
  }

  findById(id: string) {
    return this.db.checkOutApplications.find(a => a.id === id);
  }

  findByEmployeeId(employeeId: string) {
    return this.db.checkOutApplications
      .filter(a => a.employee_id === employeeId)
      .sort((a, b) => b.apply_time.localeCompare(a.apply_time));
  }

  create(data: any) {
    const bed = this.bedRepo.findById(data.bedId);
    if (!bed) throw new Error('床位不存在');

    const id = genId();
    const app = {
      id,
      employee_id: data.employeeId,
      employee_name: data.employeeName,
      bed_id: data.bedId,
      room_number: data.roomNumber,
      check_out_date: data.checkOutDate,
      status: 'pending',
      facility_check_result: null,
      water_reading: null,
      last_water_reading: null,
      water_fee: null,
      electricity_reading: null,
      last_electricity_reading: null,
      electricity_fee: null,
      total_fee: null,
      apply_time: nowStr(),
      complete_time: null,
      remark: null,
    };
    this.db.checkOutApplications.push(app);

    for (const itemName of DEFAULT_FACILITY_ITEMS) {
      this.db.facilityCheckItems.push({
        id: genId(),
        check_out_id: id,
        item_name: itemName,
        status: 'normal',
        remark: null,
      });
    }

    saveDb();
    return this.findById(id)!;
  }

  update(id: string, data: any) {
    const app = this.findById(id);
    if (!app) return undefined;
    if (data.status !== undefined) app.status = data.status;
    if (data.checkOutDate !== undefined) app.check_out_date = data.checkOutDate;
    if (data.facilityCheckResult !== undefined) app.facility_check_result = data.facilityCheckResult;
    if (data.waterReading !== undefined) app.water_reading = data.waterReading;
    if (data.lastWaterReading !== undefined) app.last_water_reading = data.lastWaterReading;
    if (data.waterFee !== undefined) app.water_fee = data.waterFee;
    if (data.electricityReading !== undefined) app.electricity_reading = data.electricityReading;
    if (data.lastElectricityReading !== undefined) app.last_electricity_reading = data.lastElectricityReading;
    if (data.electricityFee !== undefined) app.electricity_fee = data.electricityFee;
    if (data.totalFee !== undefined) app.total_fee = data.totalFee;
    if (data.completeTime !== undefined) app.complete_time = data.completeTime;
    if (data.remark !== undefined) app.remark = data.remark;
    saveDb();
    return app;
  }

  getFacilityItems(checkOutId: string) {
    return this.db.facilityCheckItems
      .filter(i => i.check_out_id === checkOutId)
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  updateFacilityItem(itemId: string, status: 'normal' | 'damaged' | 'missing', remark?: string) {
    const item = this.db.facilityCheckItems.find(i => i.id === itemId);
    if (item) {
      item.status = status;
      item.remark = remark || null;
      saveDb();
    }
  }

  calculateFee(checkOutId: string, waterReading: number, electricityReading: number, waterPrice: number, electricityPrice: number) {
    const checkOut = this.findById(checkOutId);
    if (!checkOut) throw new Error('退宿申请不存在');

    const bed = this.bedRepo.findById(checkOut.bed_id);
    if (!bed) throw new Error('床位不存在');

    const lastWaterReading = bed.last_water_reading || 0;
    const lastElectricityReading = bed.last_electricity_reading || 0;

    const waterUsage = Math.max(0, waterReading - lastWaterReading);
    const electricityUsage = Math.max(0, electricityReading - lastElectricityReading);

    const roomBeds = this.db.beds.filter(b => b.room_id === bed.room_id && b.status === 'occupied');
    const shareCount = Math.max(1, roomBeds.length);

    const waterFee = waterUsage * waterPrice;
    const electricityFee = electricityUsage * electricityPrice;
    const personalWaterFee = waterFee / shareCount;
    const personalElectricityFee = electricityFee / shareCount;
    const totalFee = personalWaterFee + personalElectricityFee;

    this.update(checkOutId, {
      waterReading,
      lastWaterReading,
      waterFee: Number(personalWaterFee.toFixed(2)),
      electricityReading,
      lastElectricityReading,
      electricityFee: Number(personalElectricityFee.toFixed(2)),
      totalFee: Number(totalFee.toFixed(2)),
      status: 'fee_calculating',
    });

    return this.findById(checkOutId);
  }

  confirmCheckOut(checkOutId: string) {
    const checkOut = this.findById(checkOutId);
    if (!checkOut) throw new Error('退宿申请不存在');

    const bed = this.bedRepo.findById(checkOut.bed_id);
    if (!bed) throw new Error('床位不存在');

    const newWaterReading = checkOut.water_reading ?? bed.last_water_reading;
    const newElectricityReading = checkOut.electricity_reading ?? bed.last_electricity_reading;

    const bedEntry = this.db.beds.find(b => b.id === checkOut.bed_id)!;
    bedEntry.status = 'empty';
    bedEntry.current_employee_id = null;
    bedEntry.current_employee_name = null;
    bedEntry.check_in_date = null;
    bedEntry.expected_check_out_date = null;
    bedEntry.last_water_reading = newWaterReading;
    bedEntry.last_electricity_reading = newElectricityReading;

    this.roomRepo.updateOccupiedCount(bed.room_id);

    checkOut.status = 'completed';
    checkOut.complete_time = nowStr();

    saveDb();
    return checkOut;
  }

  cancel(checkOutId: string, reason: string) {
    return this.update(checkOutId, { status: 'cancelled', remark: reason });
  }
}

export default { CheckInRepository, CheckOutRepository };
