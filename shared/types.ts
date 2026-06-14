export interface Employee {
  id: string;
  employeeNo: string;
  name: string;
  gender: 'male' | 'female';
  department: string;
  position?: string;
  phone?: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface Dormitory {
  id: string;
  name: string;
  floors: number;
  genderType: 'male' | 'female' | 'mixed';
  description?: string;
  createdAt: string;
}

export interface Room {
  id: string;
  dormitoryId: string;
  dormitoryName?: string;
  roomNumber: string;
  floor: number;
  roomType: 'single' | 'double' | 'quad';
  bedCount: number;
  occupiedCount: number;
  department?: string;
  status: 'normal' | 'maintenance' | 'closed';
}

export interface Bed {
  id: string;
  roomId: string;
  roomNumber?: string;
  dormitoryName?: string;
  bedNumber: string;
  status: 'empty' | 'occupied' | 'reserved';
  currentEmployeeId?: string;
  currentEmployeeName?: string;
  checkInDate?: string;
  expectedCheckOutDate?: string;
  lastWaterReading: number;
  lastElectricityReading: number;
}

export interface CheckInApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  gender: 'male' | 'female';
  department: string;
  preferredRoomType?: 'single' | 'double' | 'quad';
  checkInDate: string;
  expectedDuration: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  matchedBedId?: string;
  matchedRoomNumber?: string;
  matchedDormitoryName?: string;
  applyTime: string;
  approveTime?: string;
  completeTime?: string;
  remark?: string;
}

export interface CheckOutApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  bedId: string;
  roomNumber: string;
  checkOutDate: string;
  status: 'pending' | 'inspecting' | 'fee_calculating' | 'completed' | 'cancelled';
  facilityCheckResult?: string;
  waterReading?: number;
  lastWaterReading?: number;
  waterFee?: number;
  electricityReading?: number;
  lastElectricityReading?: number;
  electricityFee?: number;
  totalFee?: number;
  applyTime: string;
  completeTime?: string;
  remark?: string;
  facilityItems?: FacilityCheckItem[];
}

export interface FacilityCheckItem {
  id: string;
  checkOutId: string;
  itemName: string;
  status: 'normal' | 'damaged' | 'missing';
  remark?: string;
}

export interface WarningRecord {
  id: string;
  type: 'expiring' | 'overdue';
  employeeId: string;
  employeeName: string;
  bedId: string;
  roomNumber: string;
  expireDate: string;
  daysRemaining?: number;
  daysOverdue?: number;
  status: 'pending' | 'notified' | 'resolved';
  createTime: string;
  notifyTime?: string;
  resolveTime?: string;
  remark?: string;
}

export interface OperationLog {
  id: string;
  operatorId: string;
  operatorName: string;
  action: string;
  module: string;
  targetId?: string;
  targetName?: string;
  detail?: string;
  ip?: string;
  createTime: string;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description?: string;
}

export interface MatchBedResult {
  success: boolean;
  bedId?: string;
  roomNumber?: string;
  dormitoryName?: string;
  roomType?: string;
  reason?: string;
}

export interface ImportResult {
  success: boolean;
  totalCount: number;
  successCount: number;
  failCount: number;
  errors: ImportError[];
}

export interface ImportError {
  row: number;
  field: string;
  message: string;
}

export interface ReportData {
  dateRange: { start: string; end: string };
  occupancyRate: {
    current: number;
    trend: { date: string; rate: number }[];
  };
  averageUtility: {
    water: number;
    electricity: number;
    trend: { date: string; waterFee: number; electricityFee: number }[];
  };
  checkOutDuration: {
    averageDays: number;
    breakdown: { range: string; count: number }[];
  };
  dormitoryStats: {
    dormitoryName: string;
    totalBeds: number;
    occupiedBeds: number;
    occupancyRate: number;
  }[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  total?: number;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}
