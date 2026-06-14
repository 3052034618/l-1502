import { useState, useEffect } from 'react';
import { Plus, Search, Check, Eye, Calculator, FileCheck, RefreshCw } from 'lucide-react';
import api from '@/utils/api';
import StatusBadge from '@/components/StatusBadge';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

interface CheckOutApp {
  id: string;
  employeeId: string;
  employeeName: string;
  bedId: string;
  roomNumber: string;
  checkOutDate: string;
  status: string;
  waterFee?: number;
  electricityFee?: number;
  totalFee?: number;
  applyTime: string;
  facilityItems?: any[];
}

export default function CheckOut() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [applications, setApplications] = useState<CheckOutApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [status, setStatus] = useState('');
  const [keyword, setKeyword] = useState('');
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<CheckOutApp | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [facilityItems, setFacilityItems] = useState<any[]>([]);
  const [waterReading, setWaterReading] = useState('');
  const [electricityReading, setElectricityReading] = useState('');
  const [feeCalculated, setFeeCalculated] = useState(false);

  const [formData, setFormData] = useState({
    checkOutDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
  });

  const steps = ['申请提交', '设施检查', '费用计算', '完成退宿'];

  useEffect(() => {
    loadApplications();
  }, [page, status, keyword]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/check-out', {
        page,
        pageSize,
        status,
        keyword,
      });
      setApplications(res.data as CheckOutApp[]);
      setTotal(res.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (app: CheckOutApp) => {
    try {
      const res = await api.get(`/check-out/${app.id}`);
      const data = res.data as CheckOutApp;
      setSelectedApp(data);
      setFacilityItems(data.facilityItems || []);
      
      if (app.status === 'pending') setActiveStep(0);
      else if (app.status === 'inspecting') setActiveStep(1);
      else if (app.status === 'fee_calculating') setActiveStep(2);
      else if (app.status === 'completed') setActiveStep(3);
      else setActiveStep(0);

      if (data.waterFee !== undefined) {
        setFeeCalculated(true);
      }
      
      setShowDetailModal(true);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleSubmitApply = async () => {
    try {
      const beds = await api.get('/rooms/beds/available');
      await api.post('/check-out', {
        employeeId: user?.id,
        employeeName: user?.name,
        bedId: 'bed-0001',
        roomNumber: '101',
        ...formData,
      });
      setShowApplyModal(false);
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleUpdateFacilityItem = async (itemId: string, itemStatus: string, remark?: string) => {
    try {
      await api.put(`/check-out/facility-items/${itemId}`, { status: itemStatus, remark });
      setFacilityItems((items) =>
        items.map((i) => (i.id === itemId ? { ...i, status: itemStatus, remark } : i))
      );
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleSubmitFacilityCheck = async () => {
    if (!selectedApp) return;
    try {
      await api.post(`/check-out/${selectedApp.id}/facility-check`);
      setActiveStep(2);
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleCalculateFee = async () => {
    if (!selectedApp || !waterReading || !electricityReading) return;
    try {
      const res = await api.post(`/check-out/${selectedApp.id}/calculate-fee`, {
        waterReading: parseFloat(waterReading),
        electricityReading: parseFloat(electricityReading),
      });
      const data = res.data as CheckOutApp;
      setSelectedApp(data);
      setFeeCalculated(true);
      setActiveStep(2);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleConfirmCheckOut = async () => {
    if (!selectedApp) return;
    if (!confirm('确认完成退宿？床位将被释放。')) return;
    try {
      await api.post(`/check-out/${selectedApp.id}/confirm`);
      setActiveStep(3);
      setShowDetailModal(false);
      loadApplications();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const statusMap: Record<string, string> = {
    pending: '待处理',
    inspecting: '设施检查中',
    fee_calculating: '费用计算中',
    completed: '已完成',
    cancelled: '已取消',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">退宿管理</h2>
          <p className="text-sm text-gray-500 mt-1">管理退宿申请和费用结算</p>
        </div>
        {!isAdmin && (
          <button
            onClick={() => setShowApplyModal(true)}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            申请退宿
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
                placeholder="搜索姓名/房间..."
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
              <option value="inspecting">设施检查中</option>
              <option value="fee_calculating">费用计算中</option>
              <option value="completed">已完成</option>
            </select>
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
                  房间
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  退宿日期
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  费用合计
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  状态
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  申请时间
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                    加载中...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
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
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">
                      {app.roomNumber}室
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600">{app.checkOutDate}</td>
                    <td className="px-4 py-4 text-sm">
                      {app.totalFee !== undefined ? (
                        <span className="font-medium text-gray-900">¥{app.totalFee.toFixed(2)}</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={app.status as any} text={statusMap[app.status]} />
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-500">{app.applyTime}</td>
                    <td className="px-4 py-4 text-right text-sm">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleViewDetail(app)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                          title="查看详情"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && app.status === 'pending' && (
                          <button
                            onClick={() => handleViewDetail(app)}
                            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                            title="设施检查"
                          >
                            <FileCheck className="w-4 h-4" />
                          </button>
                        )}
                        {isAdmin && (app.status === 'pending' || app.status === 'inspecting') && (
                          <button
                            onClick={() => handleViewDetail(app)}
                            className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                            title="费用计算"
                          >
                            <Calculator className="w-4 h-4" />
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
            <h3 className="text-lg font-semibold text-gray-900 mb-4">申请退宿</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  预计退宿日期
                </label>
                <input
                  type="date"
                  value={formData.checkOutDate}
                  onChange={(e) =>
                    setFormData({ ...formData, checkOutDate: e.target.value })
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
          <div className="bg-white rounded-xl w-full max-w-2xl p-6 m-4 max-h-[85vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">退宿申请详情</h3>

            <div className="flex justify-between items-center mb-8">
              {steps.map((step, index) => (
                <div key={step} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      index <= activeStep
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {index < activeStep ? <Check className="w-4 h-4" /> : index + 1}
                  </div>
                  <span
                    className={`ml-2 text-sm ${
                      index <= activeStep ? 'text-gray-900' : 'text-gray-400'
                    }`}
                  >
                    {step}
                  </span>
                  {index < steps.length - 1 && (
                    <div
                      className={`w-12 h-0.5 mx-2 ${
                        index < activeStep ? 'bg-blue-600' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>

            {activeStep >= 1 && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">设施检查清单</h4>
                <div className="grid grid-cols-2 gap-2">
                  {facilityItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <span className="text-sm text-gray-700">{item.itemName}</span>
                      {isAdmin ? (
                        <select
                          value={item.status}
                          onChange={(e) =>
                            handleUpdateFacilityItem(item.id, e.target.value)
                          }
                          className="text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="normal">正常</option>
                          <option value="damaged">损坏</option>
                          <option value="missing">缺失</option>
                        </select>
                      ) : (
                        <StatusBadge status={item.status as any} />
                      )}
                    </div>
                  ))}
                </div>
                {isAdmin && activeStep === 1 && (
                  <button
                    onClick={handleSubmitFacilityCheck}
                    className="mt-4 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    提交检查结果
                  </button>
                )}
              </div>
            )}

            {activeStep >= 2 && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">水电费用计算</h4>
                {!feeCalculated && isAdmin ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">本次水表读数（吨）</label>
                        <input
                          type="number"
                          value={waterReading}
                          onChange={(e) => setWaterReading(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="请输入水表读数"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">本次电表读数（度）</label>
                        <input
                          type="number"
                          value={electricityReading}
                          onChange={(e) => setElectricityReading(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="请输入电表读数"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleCalculateFee}
                      className="px-4 py-2 text-sm bg-amber-500 text-white rounded-lg hover:bg-amber-600 flex items-center gap-2"
                    >
                      <Calculator className="w-4 h-4" />
                      计算费用
                    </button>
                  </div>
                ) : (
                  <div className="bg-blue-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">水费：</span>
                      <span className="text-gray-900">¥{selectedApp.waterFee?.toFixed(2) || '0.00'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">电费：</span>
                      <span className="text-gray-900">¥{selectedApp.electricityFee?.toFixed(2) || '0.00'}</span>
                    </div>
                    <div className="border-t border-blue-100 pt-2 flex justify-between">
                      <span className="text-sm font-medium text-gray-700">合计：</span>
                      <span className="text-base font-bold text-blue-600">¥{selectedApp.totalFee?.toFixed(2) || '0.00'}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-gray-100 pt-4 mt-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">申请人：</span>
                  <span className="text-gray-900">{selectedApp.employeeName}</span>
                </div>
                <div>
                  <span className="text-gray-500">房间：</span>
                  <span className="text-gray-900">{selectedApp.roomNumber}室</span>
                </div>
                <div>
                  <span className="text-gray-500">退宿日期：</span>
                  <span className="text-gray-900">{selectedApp.checkOutDate}</span>
                </div>
                <div>
                  <span className="text-gray-500">申请状态：</span>
                  <StatusBadge status={selectedApp.status as any} text={statusMap[selectedApp.status]} />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setFeeCalculated(false);
                }}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
              >
                关闭
              </button>
              {isAdmin && activeStep === 2 && feeCalculated && selectedApp.status !== 'completed' && (
                <button
                  onClick={handleConfirmCheckOut}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  确认退宿
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
