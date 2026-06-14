import { getDb, saveDb, genId, paginate, nowStr } from '../database/index.js';
import dayjs from 'dayjs';

export class EmployeeRepository {
  private get db() { return getDb(); }

  findAll(params: { page?: number; pageSize?: number; keyword?: string; department?: string; status?: string }) {
    const { page = 1, pageSize = 10, keyword, department, status } = params;
    let list = [...this.db.employees];

    if (keyword) {
      const kw = keyword.toLowerCase();
      list = list.filter(e => e.name.toLowerCase().includes(kw) || e.employee_no.toLowerCase().includes(kw));
    }
    if (department) {
      list = list.filter(e => e.department === department);
    }
    if (status) {
      list = list.filter(e => e.status === status);
    }

    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return paginate(list, page, pageSize);
  }

  findById(id: string) {
    return this.db.employees.find(e => e.id === id);
  }

  findByEmployeeNo(employeeNo: string) {
    return this.db.employees.find(e => e.employee_no === employeeNo);
  }

  create(data: any) {
    const emp = {
      id: genId(),
      employee_no: data.employeeNo,
      name: data.name,
      gender: data.gender,
      department: data.department,
      position: data.position || null,
      phone: data.phone || null,
      status: data.status,
      created_at: nowStr(),
    };
    this.db.employees.push(emp);
    saveDb();
    return emp;
  }

  update(id: string, data: any) {
    const emp = this.findById(id);
    if (!emp) return undefined;
    if (data.name !== undefined) emp.name = data.name;
    if (data.gender !== undefined) emp.gender = data.gender;
    if (data.department !== undefined) emp.department = data.department;
    if (data.position !== undefined) emp.position = data.position;
    if (data.phone !== undefined) emp.phone = data.phone;
    if (data.status !== undefined) emp.status = data.status;
    saveDb();
    return emp;
  }

  delete(id: string) {
    const idx = this.db.employees.findIndex(e => e.id === id);
    if (idx >= 0) {
      this.db.employees.splice(idx, 1);
      saveDb();
    }
    return { changes: idx >= 0 ? 1 : 0 };
  }

  getDepartments() {
    const depts = new Set<string>();
    for (const e of this.db.employees) {
      if (e.department) depts.add(e.department);
    }
    return Array.from(depts).sort();
  }
}

export class DormitoryRepository {
  private get db() { return getDb(); }

  findAll() {
    return [...this.db.dormitories].sort((a, b) => a.name.localeCompare(b.name));
  }

  findById(id: string) {
    return this.db.dormitories.find(d => d.id === id);
  }

  findByName(name: string) {
    return this.db.dormitories.find(d => d.name === name);
  }

  create(data: any) {
    const dorm = {
      id: genId(),
      name: data.name,
      floors: data.floors,
      genderType: data.genderType,
      description: data.description || null,
      created_at: nowStr(),
    };
    this.db.dormitories.push(dorm);
    saveDb();
    return dorm;
  }

  update(id: string, data: any) {
    const dorm = this.findById(id);
    if (!dorm) return undefined;
    if (data.name !== undefined) dorm.name = data.name;
    if (data.floors !== undefined) dorm.floors = data.floors;
    if (data.genderType !== undefined) dorm.genderType = data.genderType;
    if (data.description !== undefined) dorm.description = data.description;
    saveDb();
    return dorm;
  }

  delete(id: string) {
    const idx = this.db.dormitories.findIndex(d => d.id === id);
    if (idx >= 0) {
      this.db.dormitories.splice(idx, 1);
      saveDb();
    }
    return { changes: idx >= 0 ? 1 : 0 };
  }

  getStats() {
    return this.db.dormitories.map(d => {
      const rooms = this.db.rooms.filter(r => r.dormitory_id === d.id);
      const totalBeds = rooms.reduce((sum, r) => sum + r.bed_count, 0);
      const occupiedBeds = rooms.reduce((sum, r) => sum + r.occupied_count, 0);
      return {
        id: d.id,
        name: d.name,
        room_count: rooms.length,
        total_beds: totalBeds,
        occupied_beds: occupiedBeds,
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }
}

export class RoomRepository {
  private get db() { return getDb(); }

  private decorate(room: any) {
    const dorm = this.db.dormitories.find(d => d.id === room.dormitory_id);
    return {
      ...room,
      dormitoryName: dorm ? dorm.name : '',
    };
  }

  findAll(params: { page?: number; pageSize?: number; dormitoryId?: string; floor?: number; roomType?: string; status?: string; keyword?: string }) {
    const { page = 1, pageSize = 20, dormitoryId, floor, roomType, status, keyword } = params;
    let list = [...this.db.rooms];

    if (dormitoryId) list = list.filter(r => r.dormitory_id === dormitoryId);
    if (floor !== undefined) list = list.filter(r => r.floor === floor);
    if (roomType) list = list.filter(r => r.room_type === roomType);
    if (status) list = list.filter(r => r.status === status);
    if (keyword) list = list.filter(r => r.room_number.includes(keyword));

    list.sort((a, b) => {
      const dA = this.db.dormitories.find(d => d.id === a.dormitory_id)?.name || '';
      const dB = this.db.dormitories.find(d => d.id === b.dormitory_id)?.name || '';
      if (dA !== dB) return dA.localeCompare(dB);
      if (a.floor !== b.floor) return a.floor - b.floor;
      return a.room_number.localeCompare(b.room_number);
    });

    const result = paginate(list, page, pageSize);
    return {
      ...result,
      list: result.list.map(r => this.decorate(r)),
    };
  }

  findById(id: string) {
    const room = this.db.rooms.find(r => r.id === id);
    return room ? this.decorate(room) : undefined;
  }

  findByDormitoryAndNumber(dormitoryId: string, roomNumber: string) {
    return this.db.rooms.find(r => r.dormitory_id === dormitoryId && r.room_number === roomNumber);
  }

  create(data: any) {
    const room = {
      id: genId(),
      dormitory_id: data.dormitoryId,
      room_number: data.roomNumber,
      floor: data.floor,
      room_type: data.roomType,
      bed_count: data.bedCount,
      occupied_count: 0,
      department: data.department || null,
      status: data.status,
    };
    this.db.rooms.push(room);
    saveDb();
    return this.decorate(room);
  }

  update(id: string, data: any) {
    const room = this.db.rooms.find(r => r.id === id);
    if (!room) return undefined;
    if (data.roomNumber !== undefined) room.room_number = data.roomNumber;
    if (data.floor !== undefined) room.floor = data.floor;
    if (data.roomType !== undefined) room.room_type = data.roomType;
    if (data.status !== undefined) room.status = data.status;
    if (data.department !== undefined) room.department = data.department;
    saveDb();
    return this.decorate(room);
  }

  updateOccupiedCount(roomId: string) {
    const room = this.db.rooms.find(r => r.id === roomId);
    if (!room) return;
    const beds = this.db.beds.filter(b => b.room_id === roomId);
    room.occupied_count = beds.filter(b => b.status === 'occupied').length;
    saveDb();
  }

  delete(id: string) {
    const idx = this.db.rooms.findIndex(r => r.id === id);
    if (idx >= 0) {
      this.db.rooms.splice(idx, 1);
      this.db.beds = this.db.beds.filter(b => b.room_id !== id);
      saveDb();
    }
    return { changes: idx >= 0 ? 1 : 0 };
  }

  getFloorsByDormitory(dormitoryId: string) {
    const floors = new Set<number>();
    for (const r of this.db.rooms) {
      if (r.dormitory_id === dormitoryId) floors.add(r.floor);
    }
    return Array.from(floors).sort((a, b) => a - b);
  }
}

export class BedRepository {
  private get db() { return getDb(); }

  private decorate(bed: any) {
    const room = this.db.rooms.find(r => r.id === bed.room_id);
    const dorm = room ? this.db.dormitories.find(d => d.id === room.dormitory_id) : undefined;
    return {
      ...bed,
      roomNumber: room ? room.room_number : '',
      dormitoryName: dorm ? dorm.name : '',
      roomId: bed.room_id,
    };
  }

  findAll(params: { roomId?: string; status?: string; page?: number; pageSize?: number }) {
    const { roomId, status, page = 1, pageSize = 50 } = params;
    let list = [...this.db.beds];

    if (roomId) list = list.filter(b => b.room_id === roomId);
    if (status) list = list.filter(b => b.status === status);

    list.sort((a, b) => {
      const rA = this.db.rooms.find(r => r.id === a.room_id);
      const rB = this.db.rooms.find(r => r.id === b.room_id);
      const dA = rA ? this.db.dormitories.find(d => d.id === rA.dormitory_id)?.name : '';
      const dB = rB ? this.db.dormitories.find(d => d.id === rB.dormitory_id)?.name : '';
      if (dA !== dB) return dA.localeCompare(dB);
      if ((rA?.floor || 0) !== (rB?.floor || 0)) return (rA?.floor || 0) - (rB?.floor || 0);
      if ((rA?.room_number || '') !== (rB?.room_number || '')) return (rA?.room_number || '').localeCompare(rB?.room_number || '');
      return a.bed_number.localeCompare(b.bed_number);
    });

    const result = paginate(list, page, pageSize);
    return {
      ...result,
      list: result.list.map(b => this.decorate(b)),
    };
  }

  findById(id: string) {
    const bed = this.db.beds.find(b => b.id === id);
    return bed ? this.decorate(bed) : undefined;
  }

  findByRoomAndNumber(roomId: string, bedNumber: string) {
    const bed = this.db.beds.find(b => b.room_id === roomId && b.bed_number === bedNumber);
    return bed ? this.decorate(bed) : undefined;
  }

  findByEmployeeId(employeeId: string) {
    const bed = this.db.beds.find(b => b.current_employee_id === employeeId && b.status === 'occupied');
    return bed ? this.decorate(bed) : undefined;
  }

  create(data: any) {
    const bed = {
      id: genId(),
      room_id: data.roomId,
      bed_number: data.bedNumber,
      status: data.status,
      current_employee_id: null,
      current_employee_name: null,
      check_in_date: null,
      expected_check_out_date: null,
      last_water_reading: 0,
      last_electricity_reading: 0,
    };
    this.db.beds.push(bed);
    saveDb();
    return this.decorate(bed);
  }

  update(id: string, data: any) {
    const bed = this.db.beds.find(b => b.id === id);
    if (!bed) return undefined;
    if (data.status !== undefined) bed.status = data.status;
    if (data.currentEmployeeId !== undefined) bed.current_employee_id = data.currentEmployeeId;
    if (data.currentEmployeeName !== undefined) bed.current_employee_name = data.currentEmployeeName;
    if (data.checkInDate !== undefined) bed.check_in_date = data.checkInDate;
    if (data.expectedCheckOutDate !== undefined) bed.expected_check_out_date = data.expectedCheckOutDate;
    if (data.lastWaterReading !== undefined) bed.last_water_reading = data.lastWaterReading;
    if (data.lastElectricityReading !== undefined) bed.last_electricity_reading = data.lastElectricityReading;
    saveDb();
    return this.decorate(bed);
  }

  findAvailableBeds(params: { gender?: string; department?: string; preferredRoomType?: string; dormitoryId?: string }) {
    const { gender, department, preferredRoomType, dormitoryId } = params;
    let beds = this.db.beds.filter(b => b.status === 'empty');

    let filteredRooms = this.db.rooms.filter(r => r.status === 'normal');

    if (dormitoryId) {
      filteredRooms = filteredRooms.filter(r => r.dormitory_id === dormitoryId);
    } else if (gender) {
      const validDormIds = this.db.dormitories
        .filter(d => d.genderType === gender || d.genderType === 'mixed')
        .map(d => d.id);
      filteredRooms = filteredRooms.filter(r => validDormIds.includes(r.dormitory_id));
    }

    if (department) {
      filteredRooms = filteredRooms.filter(r => !r.department || r.department === department);
    }

    if (preferredRoomType) {
      filteredRooms = filteredRooms.filter(r => r.room_type === preferredRoomType);
    }

    const roomIds = new Set(filteredRooms.map(r => r.id));
    beds = beds.filter(b => roomIds.has(b.room_id));

    const result = beds.map(b => {
      const room = this.db.rooms.find(r => r.id === b.room_id);
      const dorm = room ? this.db.dormitories.find(d => d.id === room.dormitory_id) : undefined;
      return {
        ...b,
        roomNumber: room?.room_number || '',
        roomType: room?.room_type || '',
        floor: room?.floor || 0,
        dormitoryName: dorm?.name || '',
        dormitoryGenderType: dorm?.genderType || '',
        occupied_count: room?.occupied_count || 0,
        roomId: b.room_id,
      };
    });

    result.sort((a, b) => {
      if (a.occupied_count !== b.occupied_count) return a.occupied_count - b.occupied_count;
      if (a.dormitoryName !== b.dormitoryName) return a.dormitoryName.localeCompare(b.dormitoryName);
      if (a.floor !== b.floor) return a.floor - b.floor;
      if (a.roomNumber !== b.roomNumber) return a.roomNumber.localeCompare(b.roomNumber);
      return a.bed_number.localeCompare(b.bed_number);
    });

    return result.slice(0, 100);
  }

  getOccupiedBedsWithExpiry() {
    const beds = this.db.beds.filter(b => b.status === 'occupied' && b.expected_check_out_date);
    return beds.map(b => {
      const room = this.db.rooms.find(r => r.id === b.room_id);
      const dorm = room ? this.db.dormitories.find(d => d.id === room.dormitory_id) : undefined;
      return {
        ...b,
        roomNumber: room?.room_number || '',
        dormitoryName: dorm?.name || '',
        roomId: b.room_id,
      };
    }).sort((a, b) => (a.expected_check_out_date || '').localeCompare(b.expected_check_out_date || ''));
  }
}

export default { EmployeeRepository, DormitoryRepository, RoomRepository, BedRepository };
