import { Button, Card, Empty, Form, Input, Modal, Space, Table, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AlertTriangle, Bike, PackageCheck } from 'lucide-react';
import { PackageStatusTag, ProxyStatusTag } from '../../components/StatusTag';
import { formatTime, useStore } from '../../store';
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
  const { state, dispatch } = useStore();
  const [messageApi, contextHolder] = message.useMessage();

  const markArrived = (pkg: ExpressPackage) => {
    const pickupCode = Math.floor(100000 + Math.random() * 900000).toString();
    dispatch({
      type: 'UPDATE_PACKAGE',
      packageId: pkg.id,
      patch: {
        status: 'WAITING_PICKUP',
        pickupCode,
        shelfLocation: pkg.shelfLocation || 'D-01-01',
        checkInTime: new Date().toISOString(),
      },
    });
    messageApi.success(`已标记到站，取件码 ${pickupCode}`);
  };

  const collectSend = (pkg: ExpressPackage) => {
    dispatch({
      type: 'UPDATE_PACKAGE',
      packageId: pkg.id,
      patch: { status: 'IN_TRANSIT' },
    });
    const sendOrder = state.sendOrders.find((item) => item.packageId === pkg.id);
    if (sendOrder) {
      dispatch({ type: 'UPDATE_SEND_ORDER', orderId: sendOrder.id, status: 'IN_TRANSIT' });
    }
    messageApi.success('已确认揽收，包裹进入运输中');
  };

  const inboundColumns: ColumnsType<ExpressPackage> = [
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

  const sendColumns: ColumnsType<ExpressPackage> = [
    { title: '寄件单号', dataIndex: 'trackingNumber' },
    { title: '发件人电话', render: (_, record) => state.users.find((user) => user.id === record.senderId)?.phone ?? '-' },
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

  const inbound = state.packages.filter((item) => item.status === 'IN_TRANSIT' && !item.senderId);
  const sends = state.packages.filter((item) => item.status === 'SENDING_REQUESTED');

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
  const { state, currentUser, dispatch } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  if (!currentUser) return null;

  const openOrders = state.proxyOrders.filter((item) => item.status === 'OPEN');

  const accept = (order: ProxyOrder) => {
    dispatch({
      type: 'UPDATE_PROXY_ORDER',
      orderId: order.id,
      patch: { status: 'ACCEPTED', takerId: currentUser.id },
    });
    dispatch({
      type: 'UPDATE_PACKAGE',
      packageId: order.packageId,
      patch: { status: 'PROXY_ACCEPTED', proxyUserId: currentUser.id },
    });
    messageApi.success('代拿任务已接单');
  };

  return (
    <Card title="代拿任务大厅">
      {contextHolder}
      {openOrders.length === 0 ? (
        <Empty description="暂无可接代拿任务" />
      ) : (
        <div className="proxy-list">
          {openOrders.map((order) => {
            const pkg = state.packages.find((item) => item.id === order.packageId);
            return (
              <Card key={order.id} className="proxy-card">
                <Space direction="vertical" className="full-width">
                  <Space className="spread">
                    <Title level={4}>{pkg?.trackingNumber ?? '-'}</Title>
                    <ProxyStatusTag status={order.status} />
                  </Space>
                  <Text>取件码：{pkg?.pickupCode ?? '-'}</Text>
                  <Text>货架：{pkg?.shelfLocation ?? '-'}</Text>
                  <Text>送达地点：{order.deliveryAddress}</Text>
                  <Text strong>酬金：{order.reward}</Text>
                  <Button type="primary" onClick={() => accept(order)}>
                    接单
                  </Button>
                </Space>
              </Card>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function ExceptionPage() {
  const { state, dispatch } = useStore();
  const [form] = Form.useForm<ExceptionValues & { packageId: string }>();
  const [messageApi, contextHolder] = message.useMessage();

  const submit = (values: ExceptionValues & { packageId: string }) => {
    dispatch({
      type: 'UPDATE_PACKAGE',
      packageId: values.packageId,
      patch: { status: 'EXCEPTION', exceptionReason: values.reason },
    });
    form.resetFields();
    messageApi.success('异常已上报，管理员可在包裹管理中查看');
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
            {state.packages
              .filter((item) => item.status !== 'PICKED_UP')
              .map((item) => (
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
