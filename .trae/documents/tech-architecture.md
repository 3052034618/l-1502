## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层 (React)"
        A["页面层 (Pages)"]
        B["组件层 (Components)"]
        C["状态管理 (Zustand)"]
        D["工具函数 (Utils)"]
    end
    
    subgraph "后端层 (Express)"
        E["路由层 (Routes)"]
        F["服务层 (Services)"]
        G["数据层 (Repositories)"]
        H["中间件 (Middleware)"]
    end
    
    subgraph "数据层"
        I[(SQLite 数据库)]
        J["Mock 数据"]
    end
    
    subgraph "定时任务"
        K["每日预警扫描"]
        L["每月报表生成"]
    end
    
    A --> B
    A --> C
    B --> C
    C --> D
    
    E --> F
    F --> G
    G --> I
    H --> E
    
    K --> F
    L --> F
    
    A -- HTTP API --> E
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite + React Router@6 + Zustand + TailwindCSS@3
- **UI 组件**: 自定义组件 + lucide-react 图标库
- **图表**: recharts 数据可视化
- **后端**: Express@4 + TypeScript
- **数据库**: SQLite (文件型数据库，无需额外服务)
- **ORM**: 原生 SQL + better-sqlite3
- **Excel 处理**: exceljs
- **PDF 生成**: pdfkit
- **定时任务**: node-cron
- **初始化工具**: vite-init (react-express-ts 模板)

## 3. 路由定义

### 前端路由

| 路由路径 | 页面名称 | 权限要求 |
|---------|---------|---------|
| /login | 登录页 | 公开 |
| /dashboard | 控制台首页 | 登录用户 |
| /check-in | 入住管理 | 登录用户 |
| /check-out | 退宿管理 | 登录用户 |
| /rooms | 房间管理 | 管理员 |
| /warnings | 预警管理 | 管理员 |
| /reports | 统计报表 | 管理员 |
| /logs | 操作日志 | 管理员 |
| /settings | 系统设置 | 管理员 |

### 后端 API 路由

| 路由前缀 | 模块 | 说明 |
|---------|------|------|
| /api/auth | 认证 | 登录、登出、获取当前用户 |
| /api/employees | 员工 | 员工信息 CRUD |
| /api/dormitories | 宿舍楼 | 宿舍楼 CRUD |
| /api/rooms | 房间 | 房间 CRUD、批量导入 |
| /api/beds | 床位 | 床位管理、状态查询 |
| /api/check-in | 入住 | 入住申请、智能分配、确认入住 |
| /api/check-out | 退宿 | 退宿申请、设施检查、费用计算 |
| /api/warnings | 预警 | 预警列表、处理、通知记录 |
| /api/reports | 报表 | 统计数据、报告生成、导出 |
| /api/logs | 日志 | 日志查询、导出 |
| /api/settings | 设置 | 系统配置管理 |

## 4. API 定义

### 4.1 入住相关

```typescript
// 入住申请
interface CheckInApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  gender: 'male' | 'female';
  department: string;
  preferredRoomType: 'single' | 'double' | 'quad';
  checkInDate: string;
  expectedDuration: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  applyTime: string;
  remark?: string;
}

// 智能匹配请求
interface MatchBedRequest {
  applicationId: string;
  gender: string;
  department: string;
  preferredRoomType: string;
}

// 智能匹配响应
interface MatchBedResult {
  success: boolean;
  bedId?: string;
  roomNumber?: string;
  dormitoryName?: string;
  roomType?: string;
  reason?: string;
}
```

### 4.2 退宿相关

```typescript
// 退宿申请
interface CheckOutApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  bedId: string;
  roomNumber: string;
  checkOutDate: string;
  status: 'pending' | 'inspecting' | 'fee_calculating' | 'completed';
  applyTime: string;
}

// 设施检查项
interface FacilityCheckItem {
  id: string;
  name: string;
  status: 'normal' | 'damaged' | 'missing';
  remark?: string;
}

// 水电费用
interface UtilityFee {
  waterReading: number;
  lastWaterReading: number;
  waterUnitPrice: number;
  waterFee: number;
  electricityReading: number;
  lastElectricityReading: number;
  electricityUnitPrice: number;
  electricityFee: number;
  totalFee: number;
  sharedRatio: number;
  personalFee: number;
}
```

### 4.3 房间相关

```typescript
// 宿舍楼
interface Dormitory {
  id: string;
  name: string;
  floors: number;
  genderType: 'male' | 'female' | 'mixed';
  description?: string;
  createdAt: string;
}

// 房间
interface Room {
  id: string;
  dormitoryId: string;
  roomNumber: string;
  floor: number;
  roomType: 'single' | 'double' | 'quad';
  bedCount: number;
  occupiedCount: number;
  department?: string;
  status: 'normal' | 'maintenance' | 'closed';
}

// 床位
interface Bed {
  id: string;
  roomId: string;
  bedNumber: string;
  status: 'empty' | 'occupied' | 'reserved';
  currentEmployeeId?: string;
  currentEmployeeName?: string;
}

// 批量导入结果
interface ImportResult {
  success: boolean;
  totalCount: number;
  successCount: number;
  failCount: number;
  errors: ImportError[];
}

interface ImportError {
  row: number;
  field: string;
  message: string;
}
```

### 4.4 预警相关

```typescript
interface WarningRecord {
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
```

### 4.5 统计报表

```typescript
interface ReportData {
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
```

### 4.6 操作日志

```typescript
interface OperationLog {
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
```

## 5. 服务架构图

```mermaid
graph LR
    subgraph "路由层"
        R1["auth.routes.ts"]
        R2["check-in.routes.ts"]
        R3["check-out.routes.ts"]
        R4["rooms.routes.ts"]
        R5["warnings.routes.ts"]
        R6["reports.routes.ts"]
        R7["logs.routes.ts"]
    end
    
    subgraph "服务层"
        S1["AuthService"]
        S2["CheckInService"]
        S3["CheckOutService"]
        S4["RoomService"]
        S5["WarningService"]
        S6["ReportService"]
        S7["LogService"]
    end
    
    subgraph "数据访问层"
        D1["EmployeeRepository"]
        D2["DormitoryRepository"]
        D3["RoomRepository"]
        D4["BedRepository"]
        D5["CheckInRepository"]
        D6["CheckOutRepository"]
        D7["WarningRepository"]
        D8["LogRepository"]
    end
    
    subgraph "数据库"
        DB[(SQLite)]
    end
    
    R1 --> S1
    R2 --> S2
    R3 --> S3
    R4 --> S4
    R5 --> S5
    R6 --> S6
    R7 --> S7
    
    S1 --> D1
    S2 --> D5
    S2 --> D4
    S2 --> D3
    S3 --> D6
    S3 --> D4
    S4 --> D2
    S4 --> D3
    S4 --> D4
    S5 --> D7
    S5 --> D5
    S6 --> D3
    S6 --> D5
    S6 --> D6
    S7 --> D8
    
    D1 --> DB
    D2 --> DB
    D3 --> DB
    D4 --> DB
    D5 --> DB
    D6 --> DB
    D7 --> DB
    D8 --> DB
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    EMPLOYEE {
        string id PK
        string employeeNo
        string name
        string gender
        string department
        string position
        string phone
        string status
    }
    
    DORMITORY {
        string id PK
        string name
        int floors
        string genderType
        string description
        datetime createdAt
    }
    
    ROOM {
        string id PK
        string dormitoryId FK
        string roomNumber
        int floor
        string roomType
        int bedCount
        int occupiedCount
        string department
        string status
    }
    
    BED {
        string id PK
        string roomId FK
        string bedNumber
        string status
        string currentEmployeeId FK
        datetime lastWaterReading
        datetime lastElectricityReading
    }
    
    CHECK_IN_APPLICATION {
        string id PK
        string employeeId FK
        string gender
        string department
        string preferredRoomType
        date checkInDate
        int expectedDuration
        string status
        string matchedBedId FK
        datetime applyTime
        datetime approveTime
        string remark
    }
    
    CHECK_OUT_APPLICATION {
        string id PK
        string employeeId FK
        string bedId FK
        date checkOutDate
        string status
        string facilityCheckResult
        decimal waterFee
        decimal electricityFee
        decimal totalFee
        datetime applyTime
        datetime completeTime
    }
    
    WARNING_RECORD {
        string id PK
        string type
        string employeeId FK
        string bedId FK
        date expireDate
        int daysRemaining
        int daysOverdue
        string status
        datetime createTime
        datetime notifyTime
        datetime resolveTime
    }
    
    OPERATION_LOG {
        string id PK
        string operatorId
        string operatorName
        string action
        string module
        string targetId
        string targetName
        string detail
        string ip
        datetime createTime
    }
    
    SYSTEM_SETTING {
        string id PK
        string key
        string value
        string description
    }
    
    DORMITORY ||--o{ ROOM : contains
    ROOM ||--o{ BED : contains
    EMPLOYEE ||--o{ CHECK_IN_APPLICATION : submits
    EMPLOYEE ||--o{ CHECK_OUT_APPLICATION : submits
    BED ||--o{ CHECK_IN_APPLICATION : matched
    BED ||--o{ CHECK_OUT_APPLICATION : from
    EMPLOYEE ||--o{ WARNING_RECORD : has
    BED ||--o{ WARNING_RECORD : related
```

### 6.2 数据定义语言 (SQL)

```sql
-- 员工表
CREATE TABLE employee (
  id TEXT PRIMARY KEY,
  employee_no TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  department TEXT NOT NULL,
  position TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 宿舍楼表
CREATE TABLE dormitory (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  floors INTEGER NOT NULL,
  gender_type TEXT NOT NULL CHECK (gender_type IN ('male', 'female', 'mixed')),
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 房间表
CREATE TABLE room (
  id TEXT PRIMARY KEY,
  dormitory_id TEXT NOT NULL,
  room_number TEXT NOT NULL,
  floor INTEGER NOT NULL,
  room_type TEXT NOT NULL CHECK (room_type IN ('single', 'double', 'quad')),
  bed_count INTEGER NOT NULL,
  occupied_count INTEGER NOT NULL DEFAULT 0,
  department TEXT,
  status TEXT NOT NULL DEFAULT 'normal' CHECK (status IN ('normal', 'maintenance', 'closed')),
  FOREIGN KEY (dormitory_id) REFERENCES dormitory(id),
  UNIQUE(dormitory_id, room_number)
);

-- 床位表
CREATE TABLE bed (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  bed_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'empty' CHECK (status IN ('empty', 'occupied', 'reserved')),
  current_employee_id TEXT,
  current_employee_name TEXT,
  check_in_date TEXT,
  expected_check_out_date TEXT,
  last_water_reading REAL DEFAULT 0,
  last_electricity_reading REAL DEFAULT 0,
  FOREIGN KEY (room_id) REFERENCES room(id),
  UNIQUE(room_id, bed_number)
);

-- 入住申请表
CREATE TABLE check_in_application (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  gender TEXT NOT NULL,
  department TEXT NOT NULL,
  preferred_room_type TEXT CHECK (preferred_room_type IN ('single', 'double', 'quad')),
  check_in_date TEXT NOT NULL,
  expected_duration INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  matched_bed_id TEXT,
  matched_room_number TEXT,
  matched_dormitory_name TEXT,
  apply_time TEXT NOT NULL DEFAULT (datetime('now')),
  approve_time TEXT,
  complete_time TEXT,
  remark TEXT,
  FOREIGN KEY (employee_id) REFERENCES employee(id),
  FOREIGN KEY (matched_bed_id) REFERENCES bed(id)
);

-- 退宿申请表
CREATE TABLE check_out_application (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  bed_id TEXT NOT NULL,
  room_number TEXT NOT NULL,
  check_out_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'inspecting', 'fee_calculating', 'completed', 'cancelled')),
  facility_check_result TEXT,
  water_reading REAL,
  last_water_reading REAL,
  water_fee REAL,
  electricity_reading REAL,
  last_electricity_reading REAL,
  electricity_fee REAL,
  total_fee REAL,
  apply_time TEXT NOT NULL DEFAULT (datetime('now')),
  complete_time TEXT,
  remark TEXT,
  FOREIGN KEY (employee_id) REFERENCES employee(id),
  FOREIGN KEY (bed_id) REFERENCES bed(id)
);

-- 设施检查表
CREATE TABLE facility_check_item (
  id TEXT PRIMARY KEY,
  check_out_id TEXT NOT NULL,
  item_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'normal' CHECK (status IN ('normal', 'damaged', 'missing')),
  remark TEXT,
  FOREIGN KEY (check_out_id) REFERENCES check_out_application(id)
);

-- 预警记录表
CREATE TABLE warning_record (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('expiring', 'overdue')),
  employee_id TEXT NOT NULL,
  employee_name TEXT NOT NULL,
  bed_id TEXT NOT NULL,
  room_number TEXT NOT NULL,
  expire_date TEXT NOT NULL,
  days_remaining INTEGER,
  days_overdue INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'notified', 'resolved')),
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  notify_time TEXT,
  resolve_time TEXT,
  remark TEXT
);

-- 操作日志表
CREATE TABLE operation_log (
  id TEXT PRIMARY KEY,
  operator_id TEXT NOT NULL,
  operator_name TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  target_id TEXT,
  target_name TEXT,
  detail TEXT,
  ip TEXT,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 系统设置表
CREATE TABLE system_setting (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  description TEXT
);

-- 索引
CREATE INDEX idx_room_dormitory_id ON room(dormitory_id);
CREATE INDEX idx_bed_room_id ON bed(room_id);
CREATE INDEX idx_bed_status ON bed(status);
CREATE INDEX idx_check_in_status ON check_in_application(status);
CREATE INDEX idx_check_out_status ON check_out_application(status);
CREATE INDEX idx_warning_status ON warning_record(status);
CREATE INDEX idx_operation_log_create_time ON operation_log(create_time);
CREATE INDEX idx_operation_log_module ON operation_log(module);
```

### 6.3 初始数据

```sql
-- 系统设置初始数据
INSERT INTO system_setting (id, key, value, description) VALUES
  ('1', 'water_unit_price', '4.5', '水费单价（元/吨）'),
  ('2', 'electricity_unit_price', '1.2', '电费单价（元/度）'),
  ('3', 'warning_days_before', '7', '到期预警提前天数'),
  ('4', 'check_in_approval_required', 'true', '入住是否需要审批');

-- 初始管理员账号 (密码: admin123)
INSERT INTO employee (id, employee_no, name, gender, department, position, phone, status) VALUES
  ('admin-001', 'ADMIN001', '系统管理员', 'male', '行政部', '宿舍管理员', '13800138000', 'active');

-- 示例宿舍楼
INSERT INTO dormitory (id, name, floors, gender_type, description) VALUES
  ('dorm-001', '1号宿舍楼', 6, 'male', '男生宿舍'),
  ('dorm-002', '2号宿舍楼', 6, 'female', '女生宿舍'),
  ('dorm-003', '3号宿舍楼', 8, 'mixed', '综合宿舍楼');

-- 示例员工
INSERT INTO employee (id, employee_no, name, gender, department, position, phone, status) VALUES
  ('emp-001', 'EMP001', '张三', 'male', '技术部', '软件工程师', '13900139001', 'active'),
  ('emp-002', 'EMP002', '李四', 'male', '技术部', '软件工程师', '13900139002', 'active'),
  ('emp-003', 'EMP003', '王五', 'female', '市场部', '市场专员', '13900139003', 'active'),
  ('emp-004', 'EMP004', '赵六', 'male', '人事部', '人事专员', '13900139004', 'active');
```
