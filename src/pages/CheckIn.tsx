import { useState, useEffect } from 'react';
import { Plus, Search, Filter, Check, X, Eye, RefreshCw } from 'lucide-react';
import api from '@/utils/api';
import StatusBadge from '@/components/StatusBadge';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

interface CheckInApp {
  id: string;
  employeeId: string;
  employeeName: string;
  gender: string;
  department: string;
  preferredRoomType?: string;
  checkInDate: string;
  expectedDuration: number;
  status: string;
  matchedBedId?: string;
  matchedRoomNumber?: string;
  matchedDormitoryName?: string;
  applyTime: string;
  remark?: string;
}

export default function CheckIn() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [applications, setApplications] = useState<CheckInApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [status, setStatus] = useState('');
  const [keyword, setKeyword] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<CheckInApp | null>(null);
  const [matchResult, setMatchResult] = useState<any>(null);
  const [matching, setMatching] = useState(false);

  const [formData, setFormData] = useState({
    preferredRoomType: 'quad',
    checkInDate: dayjs().add(3, 'day').format('YYYY-MM-DD'),
    expectedDuration: 90,
  });

  useEffect(() => {
    loadApplications();
  }, [page, status, keyword]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/check-in', {
        page,
        pageSize,
        status,
        keyword,
      });
      setApplications(res.data as CheckInApp[]);
      setTotal(res.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitApply = async () => {
    try {
      await api.post('/check-in', {
        employeeId: user?.id,
        employeeName: user?.name,
        gender: user?.gender,
        department: user?.department,
        ...formData,
      });
      setShowApplyModal(false);
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleMatch = async (app: CheckInApp) => {
    try {
      setMatching(true);
      const res = await api.post(`/check-in/${app.id}/match`);
      setMatchResult(res.data);
      setSelectedApp(app);
      setShowDetailModal(true);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setMatching(false);
    }
  };

  const handleApprove = async (app: CheckInApp) => {
    try {
      if (!matchResult?.bedId) {
        alert('请先进行智能匹配');
        return;
      }
      await api.post(`/check-in/${app.id}/approve`, {
        bedId: matchResult.bedId,
      });
      setShowDetailModal(false);
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleReject = async (app: CheckInApp) => {
    const reason = prompt('请输入拒绝原因：');
    if (!reason) return;
    try {
      await api.post(`/check-in/${app.id}/reject`, { reason });
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleConfirm = async (app: CheckInApp) => {
    if (!confirm('确认该员工已入住？')) return;
    try {
      await api.post(`/check-in/${app.id}/confirm`);
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const roomTypeMap: Record<string, string> = {
    single: '单人间',
    double: '双人间',
    quad: '四人间',
  };

  const genderMap: Record<string, string> = {
    male: '男',
    female: '女',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">入住管理</h2>
          <p className="text-sm text-gray-500 mt-1">管理入住申请和床位分配</p>
        </div>
        {!isAdmin && (
          <button
            onClick={() => setShowApplyModal(true)}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            提交申请
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 border-b border-gray-100 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="搜索姓名/工号..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">全部状态</option>
              <option value="pending">待处理</option>
              <option value="approved">已审批</option>
              <option value="completed">已入住</option>
              <option value="rejected">已拒绝</option>
            </select>
            <button className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 flex items-center gap-1.5">
              <Filter className="w-4 h-4" />
              更多筛选
            </button>
          </div>
          <button
            onClick={loadApplications}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            刷新
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  申请人
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  性别/部门
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  期望房型
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  入住日期
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  预计时长
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  分配房间
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状态
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    加载中...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                    暂无数据
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4">
                      <div className="font-medium text-gray-900 text-sm">
                        {app.employeeName}
                      </div>
                      <div className="text-xs text-gray-500">{app.employeeId}</div>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      <div>{genderMap[app.gender] || app.gender}</div>
                      <div className="text-xs text-gray-400">{app.department}</div>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {roomTypeMap[app.preferredRoomType || ''] || '不限'}
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">{app.checkInDate}</td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {app.expectedDuration} 天
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {app.matchedDormitoryName && app.matchedRoomNumber
                        ? `${app.matchedDormitoryName} ${app.matchedRoomNumber}室`
                        : '-'}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={app.status as any} />
                    </td>
                    <td className="px-4 py-4 text-right text-sm">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => {
                            setSelectedApp(app);
                            setShowDetailModal(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && app.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleMatch(app)}
                              className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                              title="智能匹配"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleApprove(app)}
                              className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                              title="通过"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleReject(app)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                              title="拒绝"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {isAdmin && app.status === 'approved' && (
                          <button
                            onClick={() => handleConfirm(app)}
                            className="px-2 py-1 text-xs bg-green-50 text-green-600 hover:bg-green-100 rounded"
                          >
                            确认入住
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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
              disabled={applications.length < pageSize}
              className="px-3 py-1.5 border border-gray-200 rounded text-sm disabled:opacity-50 hover:bg-gray-50"
            >
              下一页
            </button>
          </div>
        </div>
      </div>

      {showApplyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 m-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">提交入住申请</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  期望房型
                </label>
                <select
                  value={formData.preferredRoomType}
                  onChange={(e) =>
                    setFormData({ ...formData, preferredRoomType: e.target.value as any })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="single">单人间</option>
                  <option value="double">双人间</option>
                  <option value="quad">四人间</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  预计入住日期
                </label>
                <input
                  type="date"
                  value={formData.checkInDate}
                  onChange={(e) =>
                    setFormData({ ...formData, checkInDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  预计住宿时长（天）
                </label>
                <input
                  type="number"
                  value={formData.expectedDuration}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      expectedDuration: parseInt(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowApplyModal(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleSubmitApply}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                提交申请
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedApp && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 m-4 max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">入住申请详情</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">申请人：</span>
                  <span className="text-gray-900">{selectedApp.employeeName}</span>
                </div>
                <div>
                  <span className="text-gray-500">工号：</span>
                  <span className="text-gray-900">{selectedApp.employeeId}</span>
                </div>
                <div>
                  <span className="text-gray-500">性别：</span>
                  <span className="text-gray-900">
                    {genderMap[selectedApp.gender] || selectedApp.gender}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">部门：</span>
                  <span className="text-gray-900">{selectedApp.department}</span>
                </div>
                <div>
                  <span className="text-gray-500">期望房型：</span>
                  <span className="text-gray-900">
                    {roomTypeMap[selectedApp.preferredRoomType || ''] || '不限'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">入住日期：</span>
                  <span className="text-gray-900">{selectedApp.checkInDate}</span>
                </div>
                <div>
                  <span className="text-gray-500">预计时长：</span>
                  <span className="text-gray-900">{selectedApp.expectedDuration} 天</span>
                </div>
                <div>
                  <span className="text-gray-500">申请状态：</span>
                  <StatusBadge status={selectedApp.status as any} />
                </div>
              </div>

              {matchResult && matchResult.success && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-100">
                  <h4 className="text-sm font-medium text-green-800 mb-2">智能匹配结果</h4>
                  <div className="text-sm text-green-700 space-y-1">
                    <p>宿舍楼：{matchResult.dormitoryName}</p>
                    <p>房间号：{matchResult.roomNumber}</p>
                    <p>房型：{roomTypeMap[matchResult.roomType || ''] || matchResult.roomType}</p>
                  </div>
                </div>
              )}

              {matchResult && !matchResult.success && (
                <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-100">
                  <h4 className="text-sm font-medium text-amber-800 mb-1">匹配失败</h4>
                  <p className="text-sm text-amber-700">{matchResult.reason}</p>
                </div>
              )}

              <div className="text-sm">
                <span className="text-gray-500">申请时间：</span>
                <span className="text-gray-900">{selectedApp.applyTime}</span>
              </div>
              {selectedApp.remark && (
                <div className="text-sm">
                  <span className="text-gray-500">备注：</span>
                  <span className="text-gray-900">{selectedApp.remark}</span>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setMatchResult(null);
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
              >
                关闭
              </button>
              {isAdmin && selectedApp.status === 'pending' && (
                <button
                  onClick={() => handleMatch(selectedApp)}
                  disabled={matching}
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {matching ? '匹配中...' : '智能匹配'}
                </button>
              )}
              {isAdmin && selectedApp.status === 'pending' && matchResult?.success && (
                <button
                  onClick={() => handleApprove(selectedApp)}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  审批通过
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
