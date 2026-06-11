import { useMemo, useState } from 'react';
import { Avatar, Button, Layout, Menu, Space, Typography } from 'antd';
import {
  BarChart3,
  Bike,
  Box,
  ClipboardCheck,
  LogOut,
  PackagePlus,
  PackageSearch,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useStore } from '../store';
import { roleLabel } from '../components/StatusTag';
import { AdminPages } from './admin/AdminPages';
import { StudentPages } from './student/StudentPages';
import { CourierPages } from './courier/CourierPages';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

export function DashboardShell() {
  const { currentUser, dispatch } = useStore();
  const [activeKey, setActiveKey] = useState('overview');

  const menuItems = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') {
      return [
        { key: 'overview', icon: <BarChart3 size={18} />, label: '数据看板' },
        { key: 'packages', icon: <PackageSearch size={18} />, label: '包裹管理' },
        { key: 'inbound', icon: <PackagePlus size={18} />, label: '入库录入' },
        { key: 'verify', icon: <ShieldCheck size={18} />, label: '取件核销' },
        { key: 'users', icon: <Users size={18} />, label: '用户权限' },
      ];
    }
    if (currentUser.role === 'courier') {
      return [
        { key: 'overview', icon: <Bike size={18} />, label: '快递员工作台' },
        { key: 'proxy', icon: <Box size={18} />, label: '代拿任务大厅' },
        { key: 'exceptions', icon: <ClipboardCheck size={18} />, label: '异常上报' },
      ];
    }
    return [
      { key: 'overview', icon: <PackageSearch size={18} />, label: '我的包裹' },
      { key: 'send', icon: <Send size={18} />, label: '在线寄件' },
      { key: 'proxy', icon: <Box size={18} />, label: '代拿大厅' },
      { key: 'myProxy', icon: <ClipboardCheck size={18} />, label: '我的代拿' },
    ];
  }, [currentUser]);

  if (!currentUser) return null;

  const title =
    currentUser.role === 'admin'
      ? '系统管理中心'
      : currentUser.role === 'courier'
        ? '快递员工作台'
        : '师生个人中心';

  return (
    <Layout className="app-layout">
      <Sider width={248} className="app-sider">
        <div className="sider-title">
          <PackageSearch size={24} />
          <span>HDU 校园快递站</span>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[activeKey]}
          items={menuItems}
          onClick={({ key }) => setActiveKey(key)}
        />
      </Sider>
      <Layout>
        <Header className="app-header">
          <div>
            <Text type="secondary">校园快递收发系统</Text>
            <h1>{title}</h1>
          </div>
          <Space size={16}>
            <Avatar>{currentUser.name.slice(0, 1)}</Avatar>
            <span>
              {currentUser.name}（{roleLabel[currentUser.role]}）
            </span>
            <Button icon={<LogOut size={16} />} onClick={() => dispatch({ type: 'LOGOUT' })}>
              退出
            </Button>
          </Space>
        </Header>
        <Content className="app-content">
          {currentUser.role === 'admin' && <AdminPages activeKey={activeKey} />}
          {currentUser.role === 'student' && <StudentPages activeKey={activeKey} />}
          {currentUser.role === 'courier' && <CourierPages activeKey={activeKey} />}
        </Content>
      </Layout>
    </Layout>
  );
}
