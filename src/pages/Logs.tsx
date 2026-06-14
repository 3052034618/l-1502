import { useState, useEffect } from 'react';
import {
  Search,
  Download,
  RefreshCw,
  Filter,
  Calendar,
  User,
  FileText,
  ChevronDown,
} from 'lucide-react';
import api from '@/utils/api';
import dayjs from 'dayjs';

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

const modules = [
  { value: '', label: '全部模块' },
  { value: 'check-in', label: '入住管理' },
  { value: 'check-out', label: '退宿管理' },
  { value: 'dormitory', label: '宿舍楼' },
  { value: 'room', label: '房间' },
  { value: 'employee', label: '员工' },
  { value: 'warning', label: '预警管理' },
  { value: 'settings', label: '系统设置' },
];

const moduleColorMap: Record<string, string> = {
  'check-in': 'bg-blue-100 text-blue-700',
  'check-out': 'bg-green-100 text-green-700',
  dormitory: 'bg-purple-100 text-purple-700',
  room: 'bg-amber-100 text-amber-700',
  employee: 'bg-cyan-100 text-cyan-700',
  warning: 'bg-red-100 text-red-700',
  settings: 'bg-gray-100 text-gray-700',
};

export default function Logs() {
  const [logs, setLogs] = useState<OperationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [module, setModule] = useState('');
  const [keyword, setKeyword] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadLogs();
  }, [page, module, keyword, startTime, endTime]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        pageSize,
      };
      if (module) params.module = module;
      if (keyword) params.keyword = keyword;
      if (startTime) params.startTime = startTime;
      if (endTime) params.endTime = endTime;

      const res = await api.get('/admin/logs', params);
      setLogs(res.data as OperationLog[]);
      setTotal(res.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const params = new URLSearchParams();
      if (module) params.append('module', module);
      if (keyword) params.append('keyword', keyword);
      if (startTime) params.append('startTime', startTime);
      if (endTime) params.append('endTime', endTime);

      const response = await fetch(`/api/admin/logs/export?${params.toString()}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `操作日志-${dayjs().format('YYYYMMDDHHmmss')}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      alert('导出失败：' + e.message);
    } finally {
      setExporting(false);
    }
  };

  const getModuleLabel = (value: string) => {
    const m = modules.find((m) => m.value === value);
    return m?.label || value;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">操作日志</h2>
          <p className="text-sm text-gray-500 mt-1">查看和导出系统操作日志</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {exporting ? '导出中...' : '导出日志'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索操作人/详情..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {modules.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 flex items-center gap-1.5"
              >
                <Filter className="w-4 h-4" />
                高级筛选
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
            <button
              onClick={loadLogs}
              className="p-2 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">开始时间</label>
                <input
                  type="date"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">结束时间</label>
                <input
                  type="date"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="col-span-2 flex items-end gap-2">
                <button
                  onClick={() => {
                    setStartTime('');
                    setEndTime('');
                    setModule('');
                    setKeyword('');
                    setPage(1);
                  }}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg border border-gray-200"
                >
                  重置
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="divide-y divide-gray-100">
          {loading ? (
            <div className="py-12 text-center text-gray-400">加载中...</div>
          ) : logs.length === 0 ? (
            <div className="py-12 text-center text-gray-400">暂无日志记录</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-gray-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 text-sm">
                          {log.operatorName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            moduleColorMap[log.module] || 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {getModuleLabel(log.module)}
                        </span>
                        <span className="text-sm text-gray-700">{log.action}</span>
                      </div>
                      {log.detail && (
                        <p className="text-sm text-gray-500 mt-1">{log.detail}</p>
                      )}
                      {log.targetName && (
                        <p className="text-xs text-gray-400 mt-1">
                          目标对象：{log.targetName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">{log.createTime}</p>
                    {log.ip && (
                      <p className="text-xs text-gray-300 mt-1">IP: {log.ip}</p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-gray-100 flex items-center justify-between">
          <div className="text-sm text-gray-500">共 {total} 条记录</div>
          <div className="flex gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 border border-gray-200 rounded text-sm disabled:opacity-50 hover:bg-gray-50"
            >
              上一页
            </button>
            <span className="px-3 py-1.5 text-sm text-gray-600">{page}</span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={logs.length < pageSize}
              className="px-3 py-1.5 border border-gray-200 rounded text-sm disabled:opacity-50 hover:bg-gray-50"
            >
              下一页
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
