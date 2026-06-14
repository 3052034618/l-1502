import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BedDouble,
  LogOut,
  AlertTriangle,
  BarChart3,
  FileText,
  Settings,
  Home,
  LogIn,
  Building2,
  ScrollText,
} from 'lucide-react';
import { useAuthStore, useAppStore } from '@/store';
import { cn } from '@/lib/utils';

const adminMenuItems = [
  { path: '/dashboard', label: '控制台', icon: LayoutDashboard, key: 'dashboard' },
  { path: '/check-in', label: '入住管理', icon: BedDouble, key: 'check-in' },
  { path: '/check-out', label: '退宿管理', icon: LogOut, key: 'check-out' },
  { path: '/rooms', label: '房间管理', icon: Building2, key: 'rooms' },
  { path: '/warnings', label: '预警管理', icon: AlertTriangle, key: 'warnings' },
  { path: '/reports', label: '统计报表', icon: BarChart3, key: 'reports' },
  { path: '/logs', label: '操作日志', icon: ScrollText, key: 'logs' },
  { path: '/settings', label: '系统设置', icon: Settings, key: 'settings' },
];

const employeeMenuItems = [
  { path: '/dashboard', label: '首页', icon: Home, key: 'dashboard' },
  { path: '/check-in', label: '我的入住', icon: BedDouble, key: 'check-in' },
  { path: '/check-out', label: '退宿申请', icon: LogOut, key: 'check-out' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { sidebarCollapsed } = useAppStore();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const menuItems = isAdmin ? adminMenuItems : employeeMenuItems;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={cn(
        'h-screen bg-slate-900 text-white flex flex-col transition-all duration-300',
        sidebarCollapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className="h-16 flex items-center justify-center border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-500 rounded-lg flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          {!sidebarCollapsed && (
            <span className="text-lg font-bold whitespace-nowrap">宿舍管理系统</span>
          )}
        </div>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-2">
          {menuItems.map((item) => (
            <li key={item.key}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  )
                }
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!sidebarCollapsed && <span className="text-sm">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-slate-700 p-3">
        <div
          className={cn(
            'flex items-center gap-3 mb-3 px-2',
            sidebarCollapsed && 'justify-center'
          )}
        >
          <div className="w-8 h-8 bg-slate-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-medium">{user?.name?.charAt(0) || 'U'}</span>
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name || '用户'}</p>
              <p className="text-xs text-slate-400 truncate">{user?.department || ''}</p>
            </div>
          )}
        </div>
        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-2 w-full px-3 py-2 text-slate-300 hover:bg-slate-800 hover:text-white rounded-lg transition-colors',
            sidebarCollapsed && 'justify-center'
          )}
        >
          <LogIn className="w-4 h-4 rotate-180" />
          {!sidebarCollapsed && <span className="text-sm">退出登录</span>}
        </button>
      </div>
    </aside>
  );
}
