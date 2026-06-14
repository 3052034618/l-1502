import { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  RefreshCw,
  DollarSign,
  Clock,
  Shield,
} from 'lucide-react';
import api from '@/utils/api';

interface SystemSetting {
  id: string;
  key: string;
  value: string;
  description?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/settings');
      const data = (res.data as SystemSetting[]) || [];
      setSettings(data);
      const form: Record<string, string> = {};
      data.forEach((s) => {
        form[s.key] = s.value;
      });
      setFormData(form);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const settingsArray = Object.entries(formData).map(([key, value]) => {
        const existing = settings.find((s) => s.key === key);
        return {
          key,
          value,
          description: existing?.description,
        };
      });
      await api.put('/admin/settings', { settings: settingsArray });
      alert('保存成功');
      loadSettings();
    } catch (e: any) {
      alert('保存失败：' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const settingGroups = [
    {
      title: '费用设置',
      icon: DollarSign,
      color: 'bg-green-500',
      items: [
        { key: 'water_unit_price', label: '水费单价', unit: '元/吨', type: 'number', description: '每吨水的价格' },
        { key: 'electricity_unit_price', label: '电费单价', unit: '元/度', type: 'number', description: '每度电的价格' },
      ],
    },
    {
      title: '预警设置',
      icon: Clock,
      color: 'bg-amber-500',
      items: [
        { key: 'warning_days_before', label: '预警提前天数', unit: '天', type: 'number', description: '住宿到期前多少天开始预警' },
      ],
    },
    {
      title: '审批设置',
      icon: Shield,
      color: 'bg-blue-500',
      items: [
        { key: 'check_in_approval_required', label: '入住审批', type: 'select', options: [
          { value: 'true', label: '需要审批' },
          { value: 'false', label: '无需审批' },
        ], description: '入住申请是否需要管理员审批' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">系统设置</h2>
          <p className="text-sm text-gray-500 mt-1">配置系统参数和规则</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadSettings}
            className="px-4 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 text-sm font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            刷新
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? '保存中...' : '保存设置'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-12 shadow-sm border border-gray-100 text-center text-gray-400">
          加载中...
        </div>
      ) : (
        <div className="space-y-6">
          {settingGroups.map((group) => (
            <div
              key={group.title}
              className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
                <div className={`w-10 h-10 ${group.color} rounded-lg flex items-center justify-center`}>
                  <group.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{group.title}</h3>
                  <p className="text-xs text-gray-500">
                    共 {group.items.length} 项配置
                  </p>
                </div>
              </div>
              <div className="divide-y divide-gray-100">
                {group.items.map((item) => (
                  <div
                    key={item.key}
                    className="px-6 py-4 flex items-center justify-between"
                  >
                    <div>
                      <label className="text-sm font-medium text-gray-900">
                        {item.label}
                      </label>
                      {item.description && (
                        <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {item.type === 'select' ? (
                        <select
                          value={formData[item.key] || ''}
                          onChange={(e) => handleChange(item.key, e.target.value)}
                          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-40"
                        >
                          {item.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="flex items-center">
                          <input
                            type={item.type || 'text'}
                            value={formData[item.key] || ''}
                            onChange={(e) => handleChange(item.key, e.target.value)}
                            className="w-32 px-3 py-2 border border-gray-200 rounded-lg text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          {item.unit && (
                            <span className="ml-2 text-sm text-gray-500">{item.unit}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">其他设置</h3>
                <p className="text-xs text-gray-500">系统其他配置项</p>
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-900 mb-2">系统信息</p>
                  <div className="text-xs text-gray-500 space-y-1">
                    <p>版本号：v1.0.0</p>
                    <p>数据库：SQLite</p>
                    <p>最后更新：{new Date().toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-900 mb-2">快捷操作</p>
                  <div className="space-y-2">
                    <button className="w-full text-left text-xs text-blue-600 hover:text-blue-700">
                      → 清空缓存数据
                    </button>
                    <button className="w-full text-left text-xs text-blue-600 hover:text-blue-700">
                      → 导出系统配置
                    </button>
                    <button className="w-full text-left text-xs text-blue-600 hover:text-blue-700">
                      → 导入系统配置
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
