import { Tag } from 'antd';
import type { PackageStatus, ProxyOrderStatus, Role } from '../types';

const packageStatusMap: Record<PackageStatus, { label: string; color: string }> = {
  WAITING_INBOUND: { label: '待入库', color: 'default' },
  WAITING_PICKUP: { label: '待取件', color: 'gold' },
  PICKED_UP: { label: '已取件', color: 'green' },
  PROXY_REQUESTED: { label: '代拿待接单', color: 'purple' },
  PROXY_ACCEPTED: { label: '代拿中', color: 'blue' },
  SENDING_REQUESTED: { label: '待揽收', color: 'orange' },
  IN_TRANSIT: { label: '运输中', color: 'cyan' },
  EXCEPTION: { label: '异常', color: 'red' },
};

const proxyStatusMap: Record<ProxyOrderStatus, { label: string; color: string }> = {
  OPEN: { label: '待接单', color: 'purple' },
  ACCEPTED: { label: '已接单', color: 'blue' },
  COMPLETED: { label: '已完成', color: 'green' },
  CANCELLED: { label: '已取消', color: 'default' },
};

export const roleLabel: Record<Role, string> = {
  admin: '管理员',
  student: '学生',
  courier: '快递员',
};

export function PackageStatusTag({ status }: { status: PackageStatus }) {
  const item = packageStatusMap[status];
  return <Tag color={item.color}>{item.label}</Tag>;
}

export function ProxyStatusTag({ status }: { status: ProxyOrderStatus }) {
  const item = proxyStatusMap[status];
  return <Tag color={item.color}>{item.label}</Tag>;
}
