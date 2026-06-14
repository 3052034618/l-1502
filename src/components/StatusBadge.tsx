import { cn } from '@/lib/utils';

type StatusType =
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'pending'
  | 'completed'
  | 'processing'
  | 'normal'
  | 'maintenance'
  | 'closed'
  | 'empty'
  | 'occupied'
  | 'reserved'
  | 'expiring'
  | 'overdue'
  | 'notified'
  | 'resolved';

interface StatusBadgeProps {
  status: StatusType;
  text?: string;
  className?: string;
}

const statusConfig: Record<StatusType, { bg: string; text: string; dot: string; label: string }> = {
  success: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500', label: '成功' },
  warning: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', label: '警告' },
  error: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', label: '错误' },
  info: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', label: '信息' },
  pending: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', label: '待处理' },
  completed: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500', label: '已完成' },
  processing: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', label: '处理中' },
  normal: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500', label: '正常' },
  maintenance: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', label: '维护中' },
  closed: { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400', label: '已关闭' },
  empty: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500', label: '空闲' },
  occupied: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', label: '已入住' },
  reserved: { bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500', label: '已预留' },
  expiring: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', label: '即将到期' },
  overdue: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', label: '已超期' },
  notified: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500', label: '已通知' },
  resolved: { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400', label: '已处理' },
};

export default function StatusBadge({ status, text, className }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.info;
  const label = text || config.label;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
        config.bg,
        config.text,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)}></span>
      {label}
    </span>
  );
}
