import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

const DB_FILE = path.resolve(process.cwd(), 'data', 'db.json');

interface Database {
  employees: any[];
  dormitories: any[];
  rooms: any[];
  beds: any[];
  checkInApplications: any[];
  checkOutApplications: any[];
  facilityCheckItems: any[];
  warningRecords: any[];
  operationLogs: any[];
  systemSettings: any[];
}

let db: Database | null = null;

function getDefaultData(): Database {
  const dormitories = [
    { id: 'dorm-001', name: '1号宿舍楼', floors: 6, genderType: 'male', description: '男生宿舍', created_at: '2026-01-01 00:00:00' },
    { id: 'dorm-002', name: '2号宿舍楼', floors: 6, genderType: 'female', description: '女生宿舍', created_at: '2026-01-01 00:00:00' },
    { id: 'dorm-003', name: '3号宿舍楼', floors: 8, genderType: 'mixed', description: '综合宿舍楼', created_at: '2026-03-01 00:00:00' },
  ];

  const employees = [
    { id: 'admin-001', employee_no: 'ADMIN001', name: '系统管理员', gender: 'male', department: '行政部', position: '宿舍管理员', phone: '13800138000', status: 'active', created_at: '2026-01-01 00:00:00' },
    { id: 'emp-001', employee_no: 'EMP001', name: '张三', gender: 'male', department: '技术部', position: '软件工程师', phone: '13900139001', status: 'active', created_at: '2026-01-05 00:00:00' },
    { id: 'emp-002', employee_no: 'EMP002', name: '李四', gender: 'male', department: '技术部', position: '软件工程师', phone: '13900139002', status: 'active', created_at: '2026-01-06 00:00:00' },
    { id: 'emp-003', employee_no: 'EMP003', name: '王五', gender: 'female', department: '市场部', position: '市场专员', phone: '13900139003', status: 'active', created_at: '2026-01-07 00:00:00' },
    { id: 'emp-004', employee_no: 'EMP004', name: '赵六', gender: 'male', department: '人事部', position: '人事专员', phone: '13900139004', status: 'active', created_at: '2026-01-08 00:00:00' },
    { id: 'emp-005', employee_no: 'EMP005', name: '陈七', gender: 'female', department: '财务部', position: '会计', phone: '13900139005', status: 'active', created_at: '2026-01-09 00:00:00' },
    { id: 'emp-006', employee_no: 'EMP006', name: '刘八', gender: 'male', department: '技术部', position: '测试工程师', phone: '13900139006', status: 'active', created_at: '2026-01-10 00:00:00' },
    { id: 'emp-007', employee_no: 'EMP007', name: '周九', gender: 'female', department: '技术部', position: '前端工程师', phone: '13900139007', status: 'active', created_at: '2026-01-11 00:00:00' },
    { id: 'emp-008', employee_no: 'EMP008', name: '吴十', gender: 'male', department: '市场部', position: '销售经理', phone: '13900139008', status: 'active', created_at: '2026-01-12 00:00:00' },
  ];

  const rooms: any[] = [];
  const beds: any[] = [];
  let roomIdCounter = 1;
  let bedIdCounter = 1;

  const dormRoomConfig: Record<string, { [floor: number]: { type: 'single' | 'double' | 'quad'; count: number; dept?: string }[] }> = {
    'dorm-001': {
      1: [{ type: 'quad', count: 5, dept: '技术部' }],
      2: [{ type: 'quad', count: 5, dept: '技术部' }],
      3: [{ type: 'double', count: 6 }],
      4: [{ type: 'double', count: 6 }],
      5: [{ type: 'single', count: 4 }],
      6: [{ type: 'single', count: 4 }],
    },
    'dorm-002': {
      1: [{ type: 'quad', count: 5 }],
      2: [{ type: 'quad', count: 5 }],
      3: [{ type: 'double', count: 6 }],
      4: [{ type: 'double', count: 6 }],
      5: [{ type: 'single', count: 4 }],
      6: [{ type: 'single', count: 4 }],
    },
    'dorm-003': {
      1: [{ type: 'quad', count: 4 }],
      2: [{ type: 'quad', count: 4 }],
      3: [{ type: 'quad', count: 4 }],
      4: [{ type: 'double', count: 5 }],
      5: [{ type: 'double', count: 5 }],
      6: [{ type: 'single', count: 3 }],
      7: [{ type: 'single', count: 3 }],
      8: [{ type: 'single', count: 3 }],
    },
  };

  for (const [dormId, floorConfig] of Object.entries(dormRoomConfig)) {
    for (const [floorStr, roomConfigs] of Object.entries(floorConfig)) {
      const floor = parseInt(floorStr);
      let roomNum = 1;
      for (const rc of roomConfigs) {
        for (let i = 0; i < rc.count; i++) {
          const roomNumStr = `${floor}${String(roomNum).padStart(2, '0')}`;
          const roomId = `room-${String(roomIdCounter).padStart(4, '0')}`;
          const bedCount = rc.type === 'single' ? 1 : rc.type === 'double' ? 2 : 4;
          rooms.push({
            id: roomId,
            dormitory_id: dormId,
            room_number: roomNumStr,
            floor,
            room_type: rc.type,
            bed_count: bedCount,
            occupied_count: 0,
            department: rc.dept || null,
            status: 'normal',
          });

          for (let b = 1; b <= bedCount; b++) {
            const bedId = `bed-${String(bedIdCounter).padStart(4, '0')}`;
            beds.push({
              id: bedId,
              room_id: roomId,
              bed_number: String(b),
              status: 'empty',
              current_employee_id: null,
              current_employee_name: null,
              check_in_date: null,
              expected_check_out_date: null,
              last_water_reading: 0,
              last_electricity_reading: 0,
            });
            bedIdCounter++;
          }

          roomIdCounter++;
          roomNum++;
        }
      }
    }
  }

  const occupiedBeds = [
    { bedNo: 1, empId: 'emp-001', empName: '张三', checkIn: '2026-01-15', expected: '2026-12-31', water: 45.2, electric: 120.5 },
    { bedNo: 2, empId: 'emp-002', empName: '李四', checkIn: '2026-02-01', expected: '2026-06-20', water: 38.6, electric: 95.8 },
    { bedNo: 5, empId: 'emp-006', empName: '刘八', checkIn: '2026-03-10', expected: '2026-09-30', water: 52.1, electric: 150.3 },
    { bedNo: 20, empId: 'emp-003', empName: '王五', checkIn: '2026-01-20', expected: '2026-07-15', water: 42.0, electric: 110.0 },
    { bedNo: 25, empId: 'emp-005', empName: '陈七', checkIn: '2026-04-01', expected: '2026-12-31', water: 35.5, electric: 85.2 },
    { bedNo: 30, empId: 'emp-007', empName: '周九', checkIn: '2026-05-01', expected: '2026-06-25', water: 28.3, electric: 70.1 },
    { bedNo: 40, empId: 'emp-004', empName: '赵六', checkIn: '2026-02-15', expected: '2026-08-20', water: 55.8, electric: 180.6 },
    { bedNo: 45, empId: 'emp-008', empName: '吴十', checkIn: '2026-03-01', expected: '2026-06-30', water: 48.7, electric: 135.4 },
  ];

  for (const ob of occupiedBeds) {
    const bedId = `bed-${String(ob.bedNo).padStart(4, '0')}`;
    const bed = beds.find(b => b.id === bedId);
    if (bed) {
      bed.status = 'occupied';
      bed.current_employee_id = ob.empId;
      bed.current_employee_name = ob.empName;
      bed.check_in_date = ob.checkIn;
      bed.expected_check_out_date = ob.expected;
      bed.last_water_reading = ob.water;
      bed.last_electricity_reading = ob.electric;
    }
  }

  for (const room of rooms) {
    const roomBeds = beds.filter(b => b.room_id === room.id);
    room.occupied_count = roomBeds.filter(b => b.status === 'occupied').length;
  }

  const checkInApplications = [
    { id: 'cia-001', employee_id: 'emp-001', employee_name: '张三', gender: 'male', department: '技术部', preferred_room_type: 'quad', check_in_date: '2026-01-15', expected_duration: 350, status: 'completed', matched_bed_id: 'bed-0001', matched_room_number: '101', matched_dormitory_name: '1号宿舍楼', apply_time: '2026-01-10 10:00:00', approve_time: '2026-01-12 15:00:00', complete_time: '2026-01-15 14:00:00', remark: '正常入住' },
    { id: 'cia-002', employee_id: 'emp-002', employee_name: '李四', gender: 'male', department: '技术部', preferred_room_type: 'quad', check_in_date: '2026-02-01', expected_duration: 140, status: 'completed', matched_bed_id: 'bed-0002', matched_room_number: '101', matched_dormitory_name: '1号宿舍楼', apply_time: '2026-01-25 09:30:00', approve_time: '2026-01-28 10:00:00', complete_time: '2026-02-01 10:00:00', remark: '正常入住' },
    { id: 'cia-003', employee_id: 'emp-003', employee_name: '王五', gender: 'female', department: '市场部', preferred_room_type: 'quad', check_in_date: '2026-01-20', expected_duration: 176, status: 'completed', matched_bed_id: 'bed-0020', matched_room_number: '103', matched_dormitory_name: '2号宿舍楼', apply_time: '2026-01-15 14:00:00', approve_time: '2026-01-17 11:00:00', complete_time: '2026-01-20 09:00:00', remark: '正常入住' },
    { id: 'cia-004', employee_id: 'emp-004', employee_name: '赵六', gender: 'male', department: '人事部', preferred_room_type: 'single', check_in_date: '2026-02-15', expected_duration: 186, status: 'completed', matched_bed_id: 'bed-0040', matched_room_number: '501', matched_dormitory_name: '3号宿舍楼', apply_time: '2026-02-10 11:00:00', approve_time: '2026-02-12 09:00:00', complete_time: '2026-02-15 15:00:00', remark: '正常入住' },
    { id: 'cia-005', employee_id: 'emp-005', employee_name: '陈七', gender: 'female', department: '财务部', preferred_room_type: 'double', check_in_date: '2026-06-20', expected_duration: 180, status: 'pending', matched_bed_id: null, matched_room_number: null, matched_dormitory_name: null, apply_time: '2026-06-10 09:00:00', approve_time: null, complete_time: null, remark: '等待分配' },
    { id: 'cia-006', employee_id: 'emp-006', employee_name: '刘八', gender: 'male', department: '技术部', preferred_room_type: 'double', check_in_date: '2026-06-25', expected_duration: 90, status: 'pending', matched_bed_id: null, matched_room_number: null, matched_dormitory_name: null, apply_time: '2026-06-12 14:30:00', approve_time: null, complete_time: null, remark: '等待分配' },
  ];

  const checkOutApplications = [
    { id: 'coa-001', employee_id: 'emp-010', employee_name: '郑十一', bed_id: 'bed-0003', room_number: '101', check_out_date: '2026-05-15', status: 'completed', facility_check_result: '全部正常', water_reading: 85.5, last_water_reading: 30.2, water_fee: 248.85, electricity_reading: 320.5, last_electricity_reading: 100.8, electricity_fee: 263.64, total_fee: 512.49, apply_time: '2026-05-10 10:00:00', complete_time: '2026-05-15 16:00:00', remark: '正常退宿' },
    { id: 'coa-002', employee_id: 'emp-011', employee_name: '孙十二', bed_id: 'bed-0021', room_number: '104', check_out_date: '2026-04-30', status: 'completed', facility_check_result: '桌椅轻微磨损', water_reading: 65.3, last_water_reading: 25.5, water_fee: 179.1, electricity_reading: 250.2, last_electricity_reading: 80.5, electricity_fee: 203.64, total_fee: 382.74, apply_time: '2026-04-25 14:00:00', complete_time: '2026-04-30 10:00:00', remark: '正常退宿' },
    { id: 'coa-003', employee_id: 'emp-003', employee_name: '王五', bed_id: 'bed-0020', room_number: '103', check_out_date: '2026-07-10', status: 'pending', facility_check_result: null, water_reading: null, last_water_reading: null, water_fee: null, electricity_reading: null, last_electricity_reading: null, electricity_fee: null, total_fee: null, apply_time: '2026-06-13 10:00:00', complete_time: null, remark: null },
  ];

  const facilityCheckItems = [
    { id: 'fci-001', check_out_id: 'coa-003', item_name: '床铺', status: 'normal', remark: null },
    { id: 'fci-002', check_out_id: 'coa-003', item_name: '衣柜', status: 'normal', remark: null },
    { id: 'fci-003', check_out_id: 'coa-003', item_name: '书桌', status: 'normal', remark: null },
    { id: 'fci-004', check_out_id: 'coa-003', item_name: '椅子', status: 'normal', remark: null },
    { id: 'fci-005', check_out_id: 'coa-003', item_name: '空调', status: 'normal', remark: null },
    { id: 'fci-006', check_out_id: 'coa-003', item_name: '灯具', status: 'normal', remark: null },
    { id: 'fci-007', check_out_id: 'coa-003', item_name: '窗帘', status: 'normal', remark: null },
    { id: 'fci-008', check_out_id: 'coa-003', item_name: '门锁', status: 'normal', remark: null },
  ];

  const warningRecords = [
    { id: 'wrn-001', type: 'expiring', employee_id: 'emp-002', employee_name: '李四', bed_id: 'bed-0002', room_number: '101', expire_date: '2026-06-20', days_remaining: 6, days_overdue: null, status: 'notified', create_time: '2026-06-13 02:00:00', notify_time: '2026-06-13 02:05:00', resolve_time: null, remark: '即将到期' },
    { id: 'wrn-002', type: 'expiring', employee_id: 'emp-007', employee_name: '周九', bed_id: 'bed-0030', room_number: '204', expire_date: '2026-06-25', days_remaining: 12, days_overdue: null, status: 'pending', create_time: '2026-06-13 02:00:00', notify_time: null, resolve_time: null, remark: '即将到期' },
    { id: 'wrn-003', type: 'expiring', employee_id: 'emp-008', employee_name: '吴十', bed_id: 'bed-0045', room_number: '601', expire_date: '2026-06-30', days_remaining: 17, days_overdue: null, status: 'pending', create_time: '2026-06-13 02:00:00', notify_time: null, resolve_time: null, remark: '即将到期' },
    { id: 'wrn-004', type: 'overdue', employee_id: 'emp-012', employee_name: '钱十三', bed_id: 'bed-0005', room_number: '102', expire_date: '2026-06-10', days_remaining: null, days_overdue: 4, status: 'pending', create_time: '2026-06-13 02:00:00', notify_time: null, resolve_time: null, remark: '已超期未退宿' },
  ];

  const operationLogs = [
    { id: 'log-001', operator_id: 'admin-001', operator_name: '系统管理员', action: '入住审批', module: 'check-in', target_id: 'cia-001', target_name: '张三', detail: '审批通过，分配至1号楼101室', ip: '127.0.0.1', create_time: '2026-01-12 10:30:00' },
    { id: 'log-002', operator_id: 'admin-001', operator_name: '系统管理员', action: '入住确认', module: 'check-in', target_id: 'cia-001', target_name: '张三', detail: '员工已入住', ip: '127.0.0.1', create_time: '2026-01-15 14:00:00' },
    { id: 'log-003', operator_id: 'admin-001', operator_name: '系统管理员', action: '退宿处理', module: 'check-out', target_id: 'coa-001', target_name: '郑十一', detail: '完成退宿，费用512.49元', ip: '127.0.0.1', create_time: '2026-05-15 16:00:00' },
    { id: 'log-004', operator_id: 'admin-001', operator_name: '系统管理员', action: '新增宿舍', module: 'dormitory', target_id: 'dorm-003', target_name: '3号宿舍楼', detail: '新增综合宿舍楼', ip: '127.0.0.1', create_time: '2026-03-01 09:00:00' },
    { id: 'log-005', operator_id: 'emp-001', operator_name: '张三', action: '提交申请', module: 'check-in', target_id: 'cia-001', target_name: '张三', detail: '提交入住申请', ip: '192.168.1.100', create_time: '2026-01-10 10:00:00' },
  ];

  const systemSettings = [
    { id: '1', key: 'water_unit_price', value: '4.5', description: '水费单价（元/吨）' },
    { id: '2', key: 'electricity_unit_price', value: '1.2', description: '电费单价（元/度）' },
    { id: '3', key: 'warning_days_before', value: '7', description: '到期预警提前天数' },
    { id: '4', key: 'check_in_approval_required', value: 'true', description: '入住是否需要审批' },
  ];

  return {
    employees,
    dormitories,
    rooms,
    beds,
    checkInApplications,
    checkOutApplications,
    facilityCheckItems,
    warningRecords,
    operationLogs,
    systemSettings,
  };
}

export function getDb(): Database {
  if (!db) {
    const dataDir = path.dirname(DB_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        db = JSON.parse(content);
      } catch (e) {
        console.error('Failed to load DB file, using default data:', e);
        db = getDefaultData();
        saveDb();
      }
    } else {
      db = getDefaultData();
      saveDb();
    }
  }
  return db;
}

export function saveDb() {
  if (!db) return;
  const dataDir = path.dirname(DB_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

export function genId(): string {
  return uuidv4();
}

export function nowStr(): string {
  return dayjs().format('YYYY-MM-DD HH:mm:ss');
}

export function paginate<T>(list: T[], page: number, pageSize: number) {
  const total = list.length;
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  return {
    list: list.slice(start, end),
    total,
    page,
    pageSize,
  };
}

export default getDb;
