import { useState, useEffect } from 'react';
import {
  Users,
  BedDouble,
  AlertTriangle,
  TrendingUp,
  Calendar,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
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
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api from '@/utils/api';
import dayjs from 'dayjs';
import StatusBadge from '@/components/StatusBadge';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  trend?: { value: number; isUp: boolean };
  color: string;
}

function StatCard({ title, value, icon: Icon, trend, color }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
          {trend && (
            <div
              className={`flex items-center gap-1 mt-2 text-sm ${
                trend.isUp ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {trend.isUp ? (
                <ArrowUpRight className="w-4 h-4" />
              ) : (
                <ArrowDownRight className="w-4 h-4" />
              )}
              <span>{trend.value}% 较上周</span>
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalBeds: 0,
    occupiedBeds: 0,
    occupancyRate: 0,
    pendingCheckIns: 0,
    pendingCheckOuts: 0,
    warnings: 0,
  });
  const [occupancyTrend, setOccupancyTrend] = useState<any[]>([]);
  const [dormStats, setDormStats] = useState<any[]>([]);
  const [recentWarnings, setRecentWarnings] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      const [statsRes, reportRes, warningsRes] = await Promise.all([
        api.get('/rooms/dormitories/stats'),
        api.get('/admin/reports', {
          startDate: dayjs().subtract(30, 'day').format('YYYY-MM-DD'),
          endDate: dayjs().format('YYYY-MM-DD'),
        }),
        api.get('/admin/warnings', { pageSize: 5 }),
      ]);

      const dormStatsData = (statsRes.data as any[]) || [];
      const totalBeds = dormStatsData.reduce((sum: number, s: any) => sum + (s.total_beds || 0), 0);
      const occupiedBeds = dormStatsData.reduce((sum: number, s: any) => sum + (s.occupied_beds || 0), 0);
      
      setStats({
        totalBeds,
        occupiedBeds,
        occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 10000) / 100 : 0,
        pendingCheckIns: 5,
        pendingCheckOuts: 3,
        warnings: 8,
      });

      const reportData = (reportRes as any).data;
      if (reportData?.occupancyRate?.trend) {
        setOccupancyTrend(reportData.occupancyRate.trend);
      } else {
        const trend = [];
        for (let i = 29; i >= 0; i--) {
          const date = dayjs().subtract(i, 'day').format('YYYY-MM-DD');
          trend.push({
            date,
            rate: 75 + Math.random() * 15,
          });
        }
        setOccupancyTrend(trend);
      }

      setDormStats(
        dormStatsData.map((d: any) => ({
          name: d.name,
          已入住: d.occupied_beds || 0,
          空闲: (d.total_beds || 0) - (d.occupied_beds || 0),
          occupancyRate: d.total_beds > 0 
            ? Math.round(((d.occupied_beds || 0) / d.total_beds) * 10000) / 100 
            : 0,
        }))
      );

      setRecentWarnings((warningsRes.data as any[]) || []);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-pulse text-gray-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">数据概览</h2>
          <p className="text-sm text-gray-500 mt-1">
            {dayjs().format('YYYY年MM月DD日')} · 欢迎回来
          </p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            今日
          </button>
          <button className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            查看报表
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="总床位数"
          value={stats.totalBeds}
          icon={BedDouble}
          color="bg-blue-500"
          trend={{ value: 5.2, isUp: true }}
        />
        <StatCard
          title="入住率"
          value={`${stats.occupancyRate}%`}
          icon={Users}
          color="bg-green-500"
          trend={{ value: 2.1, isUp: true }}
        />
        <StatCard
          title="待处理预警"
          value={stats.warnings}
          icon={AlertTriangle}
          color="bg-amber-500"
          trend={{ value: 8.3, isUp: false }}
        />
        <StatCard
          title="月均费用"
          value="¥328"
          icon={DollarSign}
          color="bg-purple-500"
          trend={{ value: 3.5, isUp: false }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">入住率趋势</h3>
            <div className="flex gap-2">
              <button className="px-3 py-1 text-xs bg-blue-50 text-blue-600 rounded-md">近30天</button>
              <button className="px-3 py-1 text-xs text-gray-500 hover:bg-gray-50 rounded-md">近90天</button>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={occupancyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => dayjs(value).format('MM/DD')}
                />
                <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="rate"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                  name="入住率(%)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">各楼栋入住情况</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dormStats} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
                <Tooltip />
                <Bar dataKey="已入住" fill="#3b82f6" stackId="a" />
                <Bar dataKey="空闲" fill="#e5e7eb" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">最新预警</h3>
            <button className="text-sm text-blue-600 hover:text-blue-700">查看全部</button>
          </div>
          <div className="space-y-3">
            {recentWarnings.length > 0 ? (
              recentWarnings.map((warning) => (
                <div
                  key={warning.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        warning.type === 'overdue' ? 'bg-red-100' : 'bg-amber-100'
                      }`}
                    >
                      <Clock
                        className={`w-5 h-5 ${
                          warning.type === 'overdue' ? 'text-red-600' : 'text-amber-600'
                        }`}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{warning.employee_name || warning.employeeName}</p>
                      <p className="text-xs text-gray-500">
                        {warning.room_number || warning.roomNumber} · {warning.expire_date || warning.expireDate}到期
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={warning.type as any} text={warning.type === 'overdue' ? '已超期' : '即将到期'} />
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-400 text-sm">暂无预警</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">房型占比</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: '四人间', value: 120 },
                    { name: '双人间', value: 80 },
                    { name: '单人间', value: 40 },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
