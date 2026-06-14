import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Empty, Form, Input, Space, Table, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AlertTriangle, Bike, PackageCheck } from 'lucide-react';
import { PackageStatusTag, ProxyStatusTag } from '../../components/StatusTag';
import { formatTime, useStore } from '../../store';
import { apiPackages, apiSendOrders, apiProxyOrders, type PackageItem, type SendOrderItem, type ProxyOrderItem } from '../../api';
import type { ExpressPackage, ProxyOrder } from '../../types';

const { Title, Text } = Typography;

interface CourierPagesProps {
  activeKey: string;
}

interface ExceptionValues {
  reason: string;
}

export function CourierPages({ activeKey }: CourierPagesProps) {
  if (activeKey === 'proxy') return <CourierProxyHall />;
  if (activeKey === 'exceptions') return <ExceptionPage />;
  return <CourierOverview />;
}

function CourierOverview() {
  const { state, currentUser } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  const [allPackages, setAllPackages] = useState<PackageItem[]>([]);
  const [pendingSends, setPendingSends] = useState<SendOrderItem[]>([]);

  const loadData = useCallback(async () => {
    const [pkgRes, sendRes] = await Promise.all([
      apiPackages.list(),
      apiSendOrders.pending(),
    ]);
    if (pkgRes.code === 0) setAllPackages(pkgRes.data.items);
    if (sendRes.code === 0) setPendingSends(sendRes.data.items);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const markArrived = async (pkg: PackageItem) => {
    const pickupCode = Math.floor(100000 + Math.random() * 900000).toString();
    const res = await apiPackages.updateStatus(pkg.id, {
      status: 'WAITING_PICKUP',
      pickupCode,
      shelfLocation: pkg.shelfLocation || 'D-01-01',
      checkInTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
    });
    if (res.code === 0) {
      messageApi.success(`已标记到站，取件码 ${pickupCode}`);
      loadData();
    } else {
      messageApi.error(res.message);
    }
  };

  const collectSend = async (pkg: PackageItem) => {
    const sendOrder = pendingSends.find((s) => s.packageId === pkg.id);
    if (!sendOrder) return;
    const res = await apiSendOrders.collect(sendOrder.id);
    if (res.code === 0) {
      messageApi.success('已确认揽收，包裹进入运输中');
      loadData();
    } else {
      messageApi.error(res.message);
    }
  };

  const inbound = allPackages.filter((item) => item.status === 'IN_TRANSIT' && !item.senderId);
  const sends = allPackages.filter((item) => item.status === 'SENDING_REQUESTED');

  const inboundColumns: ColumnsType<PackageItem> = [
    { title: '快递单号', dataIndex: 'trackingNumber' },
    { title: '快递公司', dataIndex: 'carrier' },
    { title: '收件人电话', dataIndex: 'recipientPhone' },
    { title: '状态', dataIndex: 'status', render: (value: ExpressPackage['status']) => <PackageStatusTag status={value} /> },
    {
      title: '操作',
      render: (_, record) => (
        <Button type="primary" icon={<PackageCheck size={16} />} onClick={() => markArrived(record)}>
          标记到站
        </Button>
      ),
    },
  ];

  const sendColumns: ColumnsType<PackageItem> = [
    { title: '寄件单号', dataIndex: 'trackingNumber' },
    { title: '目的地', dataIndex: 'destination' },
    { title: '备注', dataIndex: 'remark', render: (value: string | undefined) => value || '-' },
    {
      title: '操作',
      render: (_, record) => (
        <Button type="primary" icon={<Bike size={16} />} onClick={() => collectSend(record)}>
          确认揽收
        </Button>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={18} className="page-stack">
      {contextHolder}
      <Card title="运输到站处理">
        <Table
          rowKey="id"
          columns={inboundColumns}
          dataSource={inbound}
          locale={{ emptyText: '暂无待到站包裹' }}
          pagination={false}
        />
      </Card>
      <Card title="上门揽收任务">
        <Table
          rowKey="id"
          columns={sendColumns}
          dataSource={sends}
          locale={{ emptyText: '暂无待揽收申请' }}
          pagination={false}
        />
      </Card>
    </Space>
  );
}

function CourierProxyHall() {
  const { currentUser } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  const [orders, setOrders] = useState<ProxyOrderItem[]>([]);

  const loadHall = useCallback(async () => {
    const res = await apiProxyOrders.hall();
    if (res.code === 0) setOrders(res.data.items);
  }, []);

  useEffect(() => { loadHall(); }, [loadHall]);

  if (!currentUser) return null;

  const accept = async (order: ProxyOrderItem) => {
    const res = await apiProxyOrders.accept(order.id);
    if (res.code === 0) {
      messageApi.success('代拿任务已接单');
      loadHall();
    } else {
      messageApi.error(res.message);
    }
  };

  return (
    <Card title="代拿任务大厅">
      {contextHolder}
      {orders.length === 0 ? (
        <Empty description="暂无可接代拿任务" />
      ) : (
        <div className="proxy-list">
          {orders.map((order) => (
            <Card key={order.id} className="proxy-card">
              <Space direction="vertical" className="full-width">
                <Space className="spread">
                  <Title level={4}>{order.package?.trackingNumber ?? '-'}</Title>
                  <ProxyStatusTag status={order.status as ProxyOrder['status']} />
                </Space>
                <Text>取件码：{order.package?.pickupCode ?? '-'}</Text>
                <Text>货架：{order.package?.shelfLocation ?? '-'}</Text>
                <Text>送达地点：{order.deliveryAddress}</Text>
                <Text strong>酬金：{order.reward}</Text>
                <Button type="primary" onClick={() => accept(order)}>
                  接单
                </Button>
              </Space>
            </Card>
          ))}
        </div>
      )}
    </Card>
  );
}

function ExceptionPage() {
  const [form] = Form.useForm<ExceptionValues & { packageId: string }>();
  const [messageApi, contextHolder] = message.useMessage();
  const [packages, setPackages] = useState<PackageItem[]>([]);

  useEffect(() => {
    apiPackages.list().then((res) => {
      if (res.code === 0) {
        setPackages(res.data.items.filter((p) => p.status !== 'PICKED_UP'));
      }
    });
  }, []);

  const submit = async (values: ExceptionValues & { packageId: string }) => {
    const res = await apiPackages.reportException(values.packageId, values.reason);
    if (res.code === 0) {
      form.resetFields();
      messageApi.success('异常已上报，管理员可在包裹管理中查看');
      // Refresh list
      const pkgRes = await apiPackages.list();
      if (pkgRes.code === 0) setPackages(pkgRes.data.items.filter((p) => p.status !== 'PICKED_UP'));
    } else {
      messageApi.error(res.message);
    }
  };

  return (
    <Card className="form-card">
      {contextHolder}
      <AlertTriangle size={46} className="danger-icon" />
      <Title level={3}>异常包裹上报</Title>
      <Text type="secondary">用于面单破损、货架丢失、电话无法匹配、包裹滞留等场景。</Text>
      <Form form={form} layout="vertical" onFinish={submit} className="feature-form">
        <Form.Item label="选择包裹" name="packageId" rules={[{ required: true }]}>
          <select className="native-select">
            <option value="">请选择包裹</option>
            {packages.map((item) => (
              <option value={item.id} key={item.id}>
                {item.trackingNumber} - {item.recipientName} - {formatTime(item.createdAt)}
              </option>
            ))}
          </select>
        </Form.Item>
        <Form.Item label="异常原因" name="reason" rules={[{ required: true }]}>
          <Input.TextArea rows={4} placeholder="请描述异常情况和处理建议" />
        </Form.Item>
        <Button type="primary" danger htmlType="submit" icon={<AlertTriangle size={16} />}>
          提交异常
        </Button>
      </Form>
    </Card>
  );
}
