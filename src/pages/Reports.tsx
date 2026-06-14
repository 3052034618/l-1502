import { useState, useEffect } from 'react';
import {
  Download,
  FileText,
  TrendingUp,
  Calendar,
  BarChart3,
  PieChart,
  LineChart as LineChartIcon,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api from '@/utils/api';
import dayjs from 'dayjs';

export default function Reports() {
  const [dateRange, setDateRange] = useState({
    start: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
    end: dayjs().format('YYYY-MM-DD'),
  });
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  useEffect(() => {
    loadReportData();
  }, [dateRange]);

  const loadReportData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/reports', {
        startDate: dateRange.start,
        endDate: dateRange.end,
      });
      setReportData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      const response = await fetch(
        `/api/admin/reports/export/excel?startDate=${dateRange.start}&endDate=${dateRange.end}`
      );
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `宿舍报表-${dateRange.start}-${dateRange.end}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      alert('导出失败：' + e.message);
    } finally {
      setExporting(false);
    }
  };

  const presetRanges = [
    { label: '近7天', days: 7 },
    { label: '近30天', days: 30 },
    { label: '近90天', days: 90 },
    { label: '本月', days: dayjs().date() - 1 },
  ];

  const occupancyTrend = reportData?.occupancyRate?.trend || [];
  const utilityTrend = reportData?.averageUtility?.trend || [];
  const dormStats = reportData?.dormitoryStats || [];
  const durationBreakdown = reportData?.checkOutDuration?.breakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">统计报表</h2>
          <p className="text-sm text-gray-500 mt-1">查看入住率、水电费、退宿时长等统计数据</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            disabled={exporting}
            className="px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {exporting ? '导出中...' : '导出Excel'}
          </button>
          <button className="px-4 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2 text-sm font-medium">
            <FileText className="w-4 h-4" />
            导出PDF
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-sm text-gray-500 flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            时间范围：
          </span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-gray-400">至</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-1">
            {presetRanges.map((range) => (
              <button
                key={range.label}
                onClick={() => {
                  setDateRange({
                    start: dayjs().subtract(range.days, 'day').format('YYYY-MM-DD'),
                    end: dayjs().format('YYYY-MM-DD'),
                  });
                }}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-md hover:bg-gray-50"
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          {
            label: '当前入住率',
            value: `${reportData?.occupancyRate?.current || 0}%`,
            icon: TrendingUp,
            color: 'bg-blue-500',
          },
          {
            label: '平均水费',
            value: `¥${reportData?.averageUtility?.water || 0}`,
            icon: BarChart3,
            color: 'bg-cyan-500',
          },
          {
            label: '平均电费',
            value: `¥${reportData?.averageUtility?.electricity || 0}`,
            icon: PieChart,
            color: 'bg-amber-500',
          },
          {
            label: '平均退宿时长',
            value: `${reportData?.checkOutDuration?.averageDays || 0} 天`,
            icon: LineChartIcon,
            color: 'bg-green-500',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl p-5 shadow-sm border border-gray-100"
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

      {loading ? (
        <div className="bg-white rounded-xl p-12 shadow-sm border border-gray-100 text-center text-gray-400">
          加载中...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-5">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <LineChartIcon className="w-5 h-5 text-blue-600" />
                入住率趋势
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={occupancyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value) => dayjs(value).format('MM/DD')}
                    />
                    <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="rate"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      name="入住率(%)"
                      fill="url(#colorRate)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                水电费趋势
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={utilityTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="waterFee" name="水费(元)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="electricityFee" name="电费(元)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-5">
            <div className="col-span-2 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-600" />
                各楼栋入住情况
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dormStats} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="dormitoryName" type="category" tick={{ fontSize: 11 }} width={80} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="totalBeds" name="总床位" fill="#e5e7eb" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="occupiedBeds" name="已入住" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-amber-600" />
                退宿时长分布
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={durationBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="count"
                      nameKey="range"
                    >
                      {durationBreakdown.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">各楼栋详细数据</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">宿舍楼</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">总床位</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">已入住</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">空闲</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">入住率</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {dormStats.map((dorm: any, index: number) => (
                    <tr key={dorm.dormitoryName} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          {dorm.dormitoryName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900">{dorm.totalBeds}</td>
                      <td className="px-4 py-3 text-right text-green-600">{dorm.occupiedBeds}</td>
                      <td className="px-4 py-3 text-right text-gray-500">
                        {dorm.totalBeds - dorm.occupiedBeds}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${dorm.occupancyRate}%` }}
                            />
                          </div>
                          <span className="text-gray-900 font-medium">
                            {dorm.occupancyRate.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
