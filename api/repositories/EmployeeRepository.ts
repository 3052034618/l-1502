import { getDb } from '../database/index.js';
import { v4 as uuidv4 } from 'uuid';
import type { Employee } from '../../../shared/types.js';

export class EmployeeRepository {
  private db = getDb();

  findAll(params: { page?: number; pageSize?: number; keyword?: string; department?: string; status?: string }) {
    const { page = 1, pageSize = 10, keyword, department, status } = params;
    const conditions: string[] = [];
    const values: any[] = [];

    if (keyword) {
      conditions.push('(name LIKE ? OR employee_no LIKE ?)');
      values.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (department) {
      conditions.push('department = ?');
      values.push(department);
    }
    if (status) {
      conditions.push('status = ?');
      values.push(status);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const countStmt = this.db.prepare(`SELECT COUNT(*) as total FROM employee ${where}`);
    const { total } = countStmt.get(...values) as { total: number };

    const offset = (page - 1) * pageSize;
    const listStmt = this.db.prepare(
      `SELECT * FROM employee ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`
    );
    const list = listStmt.all(...values, pageSize, offset) as Employee[];

    return { list, total, page, pageSize };
  }

  findById(id: string) {
    return this.db.prepare('SELECT * FROM employee WHERE id = ?').get(id) as Employee | undefined;
  }

  findByEmployeeNo(employeeNo: string) {
    return this.db.prepare('SELECT * FROM employee WHERE employee_no = ?').get(employeeNo) as Employee | undefined;
  }

  create(data: Omit<Employee, 'id' | 'createdAt'>) {
    const id = uuidv4();
    this.db.prepare(
      `INSERT INTO employee (id, employee_no, name, gender, department, position, phone, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      data.employeeNo,
      data.name,
      data.gender,
      data.department,
      data.position || null,
      data.phone || null,
      data.status
    );
    return this.findById(id)!;
  }

  update(id: string, data: Partial<Employee>) {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.name) { fields.push('name = ?'); values.push(data.name); }
    if (data.gender) { fields.push('gender = ?'); values.push(data.gender); }
    if (data.department) { fields.push('department = ?'); values.push(data.department); }
    if (data.position !== undefined) { fields.push('position = ?'); values.push(data.position); }
    if (data.phone !== undefined) { fields.push('phone = ?'); values.push(data.phone); }
    if (data.status) { fields.push('status = ?'); values.push(data.status); }

    values.push(id);
    this.db.prepare(`UPDATE employee SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id);
  }

  delete(id: string) {
    return this.db.prepare('DELETE FROM employee WHERE id = ?').run(id);
  }

  getDepartments() {
    const rows = this.db.prepare('SELECT DISTINCT department FROM employee WHERE department IS NOT NULL ORDER BY department').all() as { department: string }[];
    return rows.map(r => r.department);
  }
}

export default EmployeeRepository;
