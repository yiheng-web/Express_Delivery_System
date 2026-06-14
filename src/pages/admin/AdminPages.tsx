import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  BarChart3,
  CheckCircle2,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PackageStatusTag, roleLabel } from '../../components/StatusTag';
import { formatTime, useStore } from '../../store';
import { apiPackages, apiStatistics, apiUsers, type StatisticsData, type PackageItem } from '../../api';
import type { ExpressPackage, PackageStatus, User } from '../../types';

const { Title, Text } = Typography;

interface AdminPagesProps {
  activeKey: string;
}

interface InboundValues {
  trackingNumber: string;
  carrier: string;
  recipientPhone: string;
  recipientName?: string;
  shelfLocation: string;
}

interface VerifyValues {
  pickupCode: string;
}

const packageStatuses: { value: PackageStatus; label: string }[] = [
  { value: 'WAITING_PICKUP', label: '待取件' },
  { value: 'PICKED_UP', label: '已取件' },
  { value: 'PROXY_REQUESTED', label: '代拿待接单' },
  { value: 'PROXY_ACCEPTED', label: '代拿中' },
  { value: 'SENDING_REQUESTED', label: '待揽收' },
  { value: 'IN_TRANSIT', label: '运输中' },
  { value: 'EXCEPTION', label: '异常' },
];

export function AdminPages({ activeKey }: AdminPagesProps) {
  if (activeKey === 'inbound') return <InboundPage />;
  if (activeKey === 'verify') return <VerifyPage />;
  if (activeKey === 'users') return <UsersPage />;
  if (activeKey === 'packages') return <PackageManagePage />;
  return <AdminOverview />;
}

function AdminOverview() {
  const { state, dispatch, apiFetchPackageList } = useStore();
  const [stats, setStats] = useState<StatisticsData | null>(null);

  const loadData = useCallback(async () => {
    const s = await apiStatistics.overview();
    if (s.code === 0) setStats(s.data);
    apiFetchPackageList();
  }, [apiFetchPackageList]);

  useEffect(() => { loadData(); }, [loadData]);

  const todayPackages = stats?.todayInbound ?? 0;
  const pickedToday = stats?.todayOutbound ?? 0;

  const statCards = [
    { title: '今日入库', value: todayPackages, icon: <PackagePlus size={22} /> },
    { title: '今日出库', value: pickedToday, icon: <PackageCheck size={22} /> },
    { title: '待取件', value: stats?.waitingPickup ?? 0, icon: <CheckCircle2 size={22} /> },
    { title: '代拿订单', value: stats?.proxyOrders ?? 0, icon: <BarChart3 size={22} /> },
  ];

  return (
    <Space direction="vertical" size={18} className="page-stack">
      <Row gutter={[16, 16]}>
        {statCards.map((item) => (
          <Col xs={24} md={12} xl={6} key={item.title}>
            <Card>
              <Statistic title={item.title} value={item.value} prefix={item.icon} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card title="运营概览" extra={<Button icon={<RotateCcw size={16} />} onClick={loadData}>刷新数据</Button>}>
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={8}>
            <div className="metric-panel">
              <span>异常包裹</span>
              <strong>{stats?.exceptionCount ?? 0}</strong>
            </div>
          </Col>
          <Col xs={24} lg={8}>
            <div className="metric-panel">
              <span>平均信用分</span>
              <strong>{stats?.avgCredit ?? 0}</strong>
            </div>
          </Col>
          <Col xs={24} lg={8}>
            <div className="metric-panel">
              <span>通知记录</span>
              <strong>{stats?.totalNotices ?? 0}</strong>
            </div>
          </Col>
        </Row>
      </Card>
      <PackageManagePage compact />
    </Space>
  );
}

function PackageManagePage({ compact = false }: { compact?: boolean }) {
  const { state, dispatch, apiFetchPackageList } = useStore();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<PackageStatus | undefined>();

  useEffect(() => {
    apiFetchPackageList({ status, trackingNumber: query || undefined });
  }, [status, query, apiFetchPackageList]);

  const data = state.packages;

  const columns: ColumnsType<PackageItem> = [
    { title: '快递单号', dataIndex: 'trackingNumber', width: 170 },
    { title: '快递公司', dataIndex: 'carrier', width: 110 },
    { title: '收件人', dataIndex: 'recipientName', width: 100 },
    { title: '手机号', dataIndex: 'recipientPhone', width: 130 },
    { title: '货架', dataIndex: 'shelfLocation', width: 100, render: (value: string) => value || '-' },
    { title: '取件码', dataIndex: 'pickupCode', width: 100, render: (value: string) => value || '-' },
    { title: '状态', dataIndex: 'status', width: 130, render: (value: PackageStatus) => <PackageStatusTag status={value} /> },
    { title: '入库时间', dataIndex: 'checkInTime', width: 180, render: formatTime },
    {
      title: '操作',
      fixed: 'right',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            disabled={record.status === 'PICKED_UP'}
            onClick={async () => {
              await apiPackages.updateStatus(record.id, { status: 'PICKED_UP' });
              message.success('已标记取件');
              apiFetchPackageList();
            }}
          >
            标记取件
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title={compact ? '近期包裹' : '包裹管理台'}
      extra={
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="搜索单号/姓名/手机号"
            onSearch={setQuery}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Select
            allowClear
            placeholder="状态筛选"
            value={status}
            onChange={setStatus}
            options={packageStatuses}
            style={{ width: 150 }}
          />
        </Space>
      }
    >
      <Table
        rowKey="id"
        columns={columns as ColumnsType<ExpressPackage>}
        dataSource={compact ? data.slice(0, 6) : data}
        pagination={compact ? false : { pageSize: 8 }}
        scroll={{ x: 1160 }}
      />
    </Card>
  );
}

function InboundPage() {
  const { apiFetchPackageList } = useStore();
  const [form] = Form.useForm<InboundValues>();
  const [messageApi, contextHolder] = message.useMessage();

  const submit = async (values: InboundValues) => {
    const res = await apiPackages.inbound(values);
    if (res.code === 0) {
      form.resetFields();
      messageApi.success(`入库成功，取件码 ${res.data.pickupCode}`);
      apiFetchPackageList();
    } else {
      messageApi.error(res.message);
    }
  };

  return (
    <Card className="form-card">
      {contextHolder}
      <Title level={3}>包裹到站入库录入</Title>
      <Text type="secondary">录入快递面单信息，系统会自动匹配学生并生成取件码。</Text>
      <Form form={form} layout="vertical" onFinish={submit} className="feature-form">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item label="快递单号" name="trackingNumber" rules={[{ required: true }]}>
              <Input placeholder="例如 SF1425367890" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item label="快递公司" name="carrier" rules={[{ required: true }]}>
              <Select
                placeholder="选择快递公司"
                options={['顺丰速运', '中通快递', '圆通速递', '韵达快递', '京东物流', '邮政 EMS'].map(
                  (item) => ({ value: item, label: item }),
                )}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              label="收件人手机号"
              name="recipientPhone"
              rules={[
                { required: true },
                { pattern: /^1\d{10}$/, message: '请输入 11 位手机号' },
              ]}
            >
              <Input placeholder="用于匹配系统学生" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item label="收件人姓名" name="recipientName">
              <Input placeholder="未匹配学生时手动填写" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item label="货架编号" name="shelfLocation" rules={[{ required: true }]}>
              <Input placeholder="例如 A-01-05" />
            </Form.Item>
          </Col>
        </Row>
        <Button type="primary" htmlType="submit" icon={<PackagePlus size={16} />}>
          确认入库并通知
        </Button>
      </Form>
    </Card>
  );
}

function VerifyPage() {
  const { state, apiFetchPackageList } = useStore();
  const [messageApi, contextHolder] = message.useMessage();

  const submit = async (values: VerifyValues) => {
    const res = await apiPackages.verifyPickup(values);
    if (res.code === 0) {
      messageApi.success('核销成功，包裹已签收出库');
      apiFetchPackageList();
    } else {
      messageApi.error(res.message);
    }
  };

  return (
    <Card className="verify-card">
      {contextHolder}
      <ShieldCheck size={54} className="verify-icon" />
      <Title level={2}>取件码核销台</Title>
      <Text type="secondary">师生出示取件码后，管理员在此完成校验和出库。</Text>
      <Form<VerifyValues> layout="inline" onFinish={submit} className="verify-form">
        <Form.Item
          name="pickupCode"
          rules={[
            { required: true, message: '请输入取件码' },
            { pattern: /^\d{6}$/, message: '取件码为 6 位数字' },
          ]}
        >
          <Input maxLength={6} className="code-input" placeholder="6 位取件码" />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large">
          核销出库
        </Button>
      </Form>
    </Card>
  );
}

function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    apiUsers.list().then((res) => {
      if (res.code === 0) {
        setUsers(res.data.items.map((u) => ({
          id: u.id, name: u.name, phone: u.phone,
          password: '', role: u.role as User['role'],
          verified: u.verified, creditScore: u.creditScore,
        })));
      }
    });
  }, []);

  const columns: ColumnsType<User> = [
    { title: '用户 ID', dataIndex: 'id' },
    { title: '姓名', dataIndex: 'name' },
    { title: '账号/手机号', dataIndex: 'phone' },
    { title: '角色', dataIndex: 'role', render: (value: User['role']) => roleLabel[value] },
    { title: '实名认证', dataIndex: 'verified', render: (value: boolean) => (value ? '已认证' : '未认证') },
    { title: '信用分', dataIndex: 'creditScore' },
  ];

  return (
    <Card title="用户权限管理">
      <Descriptions className="section-note" bordered column={1} size="small">
        <Descriptions.Item label="说明">
          用户角色管理，管理员可查看所有用户信息。
        </Descriptions.Item>
      </Descriptions>
      <Table rowKey="id" columns={columns} dataSource={users} pagination={false} />
    </Card>
  );
}
