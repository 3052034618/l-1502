import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  Bell,
  Search,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import api from '@/utils/api';
import StatusBadge from '@/components/StatusBadge';
import dayjs from 'dayjs';

interface WarningRecord {
  id: string;
  type: string;
  employeeId: string;
  employeeName: string;
  bedId: string;
  roomNumber: string;
  expireDate: string;
  daysRemaining?: number;
  daysOverdue?: number;
  status: string;
  createTime: string;
  notifyTime?: string;
  resolveTime?: string;
  remark?: string;
}

export default function Warnings() {
  const [warnings, setWarnings] = useState<WarningRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [keyword, setKeyword] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedWarning, setSelectedWarning] = useState<WarningRecord | null>(null);
  const [resolveRemark, setResolveRemark] = useState('');

  const tabs = [
    { key: 'all', label: '全部', icon: AlertTriangle },
    { key: 'expiring', label: '即将到期', icon: Clock },
    { key: 'overdue', label: '已超期', icon: AlertTriangle },
    { key: 'resolved', label: '已处理', icon: CheckCircle },
  ];

  useEffect(() => {
    loadWarnings();
  }, [page, status, type, keyword, activeTab]);

  const loadWarnings = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        pageSize,
      };

      if (status) params.status = status;
      if (type) params.type = type;
      if (keyword) params.keyword = keyword;

      if (activeTab === 'expiring') params.type = 'expiring';
      else if (activeTab === 'overdue') params.type = 'overdue';
      else if (activeTab === 'resolved') params.status = 'resolved';

      const res = await api.get('/admin/warnings', params);
      setWarnings(res.data as WarningRecord[]);
      setTotal(res.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleNotify = async (warning: WarningRecord) => {
    try {
      await api.post(`/admin/warnings/${warning.id}/notify`);
      loadWarnings();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleResolve = async () => {
    if (!selectedWarning) return;
    try {
      await api.post(`/admin/warnings/${selectedWarning.id}/resolve`, {
        remark: resolveRemark,
      });
      setShowDetailModal(false);
      setResolveRemark('');
      loadWarnings();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleScan = async () => {
    if (!confirm('是否立即执行预警扫描？')) return;
    try {
      const res = await api.post('/admin/warnings/scan');
      alert(`扫描完成，生成 ${(res.data as any)?.generated || 0} 条预警`);
      loadWarnings();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const typeMap: Record<string, string> = {
    expiring: '即将到期',
    overdue: '已超期',
  };

  const statusMap: Record<string, string> = {
    pending: '待处理',
    notified: '已通知',
    resolved: '已处理',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">预警管理</h2>
          <p className="text-sm text-gray-500 mt-1">管理住宿到期预警和超期预警</p>
        </div>
        <button
          onClick={handleScan}
          className="px-4 py-2.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors flex items-center gap-2 text-sm font-medium"
        >
          <RefreshCw className="w-4 h-4" />
          立即扫描
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: '全部预警', value: total, color: 'bg-blue-500', icon: AlertTriangle },
          { label: '即将到期', value: warnings.filter(w => w.type === 'expiring').length, color: 'bg-amber-500', icon: Clock },
          { label: '已超期', value: warnings.filter(w => w.type === 'overdue').length, color: 'bg-red-500', icon: AlertTriangle },
          { label: '待处理', value: warnings.filter(w => w.status === 'pending').length, color: 'bg-purple-500', icon: Bell },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-100">
          <div className="flex">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="搜索姓名/房间..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <button
            onClick={loadWarnings}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            刷新
          </button>
        </div>

        <div className="divide-y divide-gray-100">
          {loading ? (
            <div className="py-12 text-center text-gray-400">加载中...</div>
          ) : warnings.length === 0 ? (
            <div className="py-12 text-center text-gray-400">暂无预警记录</div>
          ) : (
            warnings.map((warning) => (
              <div
                key={warning.id}
                className="p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        warning.type === 'overdue'
                          ? 'bg-red-100'
                          : 'bg-amber-100'
                      }`}
                    >
                      {warning.type === 'overdue' ? (
                        <AlertTriangle className="w-5 h-5 text-red-600" />
                      ) : (
                        <Clock className="w-5 h-5 text-amber-600" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">
                          {warning.employeeName}
                        </span>
                        <StatusBadge status={warning.type as any} text={typeMap[warning.type]} />
                        <StatusBadge status={warning.status as any} text={statusMap[warning.status]} />
                      </div>
                      <div className="mt-1 text-sm text-gray-500 space-x-4">
                        <span>房间：{warning.roomNumber}室</span>
                        <span>到期日期：{warning.expireDate}</span>
                        {warning.daysRemaining !== undefined && (
                          <span className="text-amber-600">
                            剩余 {warning.daysRemaining} 天
                          </span>
                        )}
                        {warning.daysOverdue !== undefined && (
                          <span className="text-red-600">
                            超期 {warning.daysOverdue} 天
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {warning.status === 'pending' && (
                      <button
                        onClick={() => handleNotify(warning)}
                        className="px-3 py-1.5 text-sm bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md flex items-center gap-1"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        通知
                      </button>
                    )}
                    {warning.status !== 'resolved' && (
                      <button
                        onClick={() => {
                          setSelectedWarning(warning);
                          setShowDetailModal(true);
                        }}
                        className="px-3 py-1.5 text-sm bg-green-50 text-green-600 hover:bg-green-100 rounded-md flex items-center gap-1"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        处理
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setSelectedWarning(warning);
                        setShowDetailModal(true);
                      }}
                      className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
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
              disabled={warnings.length < pageSize}
              className="px-3 py-1.5 border border-gray-200 rounded text-sm disabled:opacity-50 hover:bg-gray-50"
            >
              下一页
            </button>
          </div>
        </div>
      </div>

      {showDetailModal && selectedWarning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 m-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">处理预警</h3>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-gray-500">员工：</span>
                  <span className="text-gray-900">{selectedWarning.employeeName}</span>
                </div>
                <div>
                  <span className="text-gray-500">房间：</span>
                  <span className="text-gray-900">{selectedWarning.roomNumber}室</span>
                </div>
                <div>
                  <span className="text-gray-500">类型：</span>
                  <StatusBadge
                    status={selectedWarning.type as any}
                    text={typeMap[selectedWarning.type]}
                  />
                </div>
                <div>
                  <span className="text-gray-500">状态：</span>
                  <StatusBadge
                    status={selectedWarning.status as any}
                    text={statusMap[selectedWarning.status]}
                  />
                </div>
              </div>
              <div>
                <span className="text-gray-500">到期日期：</span>
                <span className="text-gray-900">{selectedWarning.expireDate}</span>
              </div>
              <div>
                <span className="text-gray-500">生成时间：</span>
                <span className="text-gray-900">{selectedWarning.createTime}</span>
              </div>
              {selectedWarning.status !== 'resolved' && (
                <div className="pt-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    处理备注
                  </label>
                  <textarea
                    value={resolveRemark}
                    onChange={(e) => setResolveRemark(e.target.value)}
                    rows={3}
                    placeholder="请输入处理说明..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
              {selectedWarning.remark && (
                <div className="pt-2">
                  <span className="text-gray-500">备注：</span>
                  <p className="text-gray-700 mt-1">{selectedWarning.remark}</p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setResolveRemark('');
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
              >
                关闭
              </button>
              {selectedWarning.status !== 'resolved' && (
                <button
                  onClick={handleResolve}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  标记已处理
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
