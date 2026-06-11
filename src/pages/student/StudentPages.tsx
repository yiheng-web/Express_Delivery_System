import { useMemo } from 'react';
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Rate,
  Row,
  Space,
  Table,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Box, CheckCircle2, PackageOpen, Send } from 'lucide-react';
import { PackageStatusTag, ProxyStatusTag } from '../../components/StatusTag';
import { formatTime, makeId, useStore } from '../../store';
import type { ExpressPackage, ProxyOrder, SendOrder } from '../../types';

const { Title, Text } = Typography;
const { TextArea } = Input;

interface StudentPagesProps {
  activeKey: string;
}

interface SendValues {
  receiverName: string;
  receiverPhone: string;
  destination: string;
  remark?: string;
}

interface ProxyValues {
  deliveryAddress: string;
  expectedTime: string;
  reward: string;
}

export function StudentPages({ activeKey }: StudentPagesProps) {
  if (activeKey === 'send') return <SendPage />;
  if (activeKey === 'proxy') return <ProxyHall />;
  if (activeKey === 'myProxy') return <MyProxyPage />;
  return <MyPackagesPage />;
}

function MyPackagesPage() {
  const { state, currentUser, dispatch } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  if (!currentUser) return null;

  const packages = state.packages.filter(
    (item) => item.recipientId === currentUser.id || item.senderId === currentUser.id,
  );

  const openProxyModal = (pkg: ExpressPackage) => {
    let formValues: ProxyValues | undefined;
    Modal.confirm({
      title: `发布 ${pkg.trackingNumber} 的代拿需求`,
      width: 560,
      content: (
        <Form<ProxyValues>
          layout="vertical"
          className="modal-form"
          onValuesChange={(_, values) => {
            formValues = values;
          }}
        >
          <Form.Item label="送达地点" name="deliveryAddress" required>
            <Input placeholder="例如 生活区 6 号楼楼下" />
          </Form.Item>
          <Form.Item label="期望时间" name="expectedTime" required>
            <Input placeholder="例如 今天 18:30 前" />
          </Form.Item>
          <Form.Item label="酬金/感谢" name="reward" required>
            <Input placeholder="例如 一杯奶茶、3 元" />
          </Form.Item>
        </Form>
      ),
      onOk: () => {
        if (!formValues?.deliveryAddress || !formValues.expectedTime || !formValues.reward) {
          messageApi.error('请填写完整代拿信息');
          return Promise.reject();
        }
        dispatch({
          type: 'ADD_PROXY_ORDER',
          payload: {
            id: makeId('proxy'),
            packageId: pkg.id,
            publisherId: currentUser.id,
            deliveryAddress: formValues.deliveryAddress,
            expectedTime: formValues.expectedTime,
            reward: formValues.reward,
            status: 'OPEN',
            createdAt: new Date().toISOString(),
          },
        });
        messageApi.success('代拿需求已发布到任务大厅');
        return undefined;
      },
    });
  };

  return (
    <Space direction="vertical" size={18} className="page-stack">
      {contextHolder}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card>
            <span className="card-kicker">待取件</span>
            <strong className="big-number">
              {packages.filter((item) => item.status === 'WAITING_PICKUP').length}
            </strong>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <span className="card-kicker">代拿中</span>
            <strong className="big-number">
              {packages.filter((item) => item.status === 'PROXY_ACCEPTED').length}
            </strong>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <span className="card-kicker">寄件中</span>
            <strong className="big-number">
              {packages.filter((item) => item.senderId === currentUser.id).length}
            </strong>
          </Card>
        </Col>
      </Row>
      <Card title="我的包裹">
        {packages.length === 0 ? (
          <Empty description="暂无包裹" />
        ) : (
          <div className="package-grid">
            {packages.map((pkg) => (
              <Card key={pkg.id} className="package-card">
                <Space direction="vertical" size={10} className="full-width">
                  <Space className="spread">
                    <Text type="secondary">{formatTime(pkg.createdAt)}</Text>
                    <PackageStatusTag status={pkg.status} />
                  </Space>
                  <Title level={4}>{pkg.trackingNumber}</Title>
                  <Text>{pkg.carrier}</Text>
                  {pkg.status === 'WAITING_PICKUP' && (
                    <div className="pickup-code">
                      <span>取件码</span>
                      <strong>{pkg.pickupCode}</strong>
                      <small>货架 {pkg.shelfLocation}</small>
                    </div>
                  )}
                  {pkg.status === 'SENDING_REQUESTED' && <Text>等待快递员上门揽收</Text>}
                  {pkg.status === 'IN_TRANSIT' && <Text>包裹已揽收，运输中</Text>}
                  {pkg.status === 'EXCEPTION' && <Text type="danger">{pkg.exceptionReason}</Text>}
                  <Space>
                    {pkg.status === 'WAITING_PICKUP' && (
                      <Button icon={<Box size={16} />} onClick={() => openProxyModal(pkg)}>
                        找人代拿
                      </Button>
                    )}
                  </Space>
                </Space>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </Space>
  );
}

function SendPage() {
  const { currentUser, dispatch } = useStore();
  const [form] = Form.useForm<SendValues>();
  const [messageApi, contextHolder] = message.useMessage();
  if (!currentUser) return null;

  const submit = (values: SendValues) => {
    const now = new Date().toISOString();
    const packageId = makeId('pkg');
    const trackingNumber = `SEND${Math.floor(100000 + Math.random() * 900000)}`;
    const pkg: ExpressPackage = {
      id: packageId,
      trackingNumber,
      carrier: '校园寄件',
      recipientName: values.receiverName,
      recipientPhone: values.receiverPhone,
      senderId: currentUser.id,
      shelfLocation: '',
      pickupCode: '',
      status: 'SENDING_REQUESTED',
      proxyFlag: false,
      destination: values.destination,
      remark: values.remark,
      createdAt: now,
    };
    const sendOrder: SendOrder = {
      id: makeId('send'),
      packageId,
      senderId: currentUser.id,
      receiverName: values.receiverName,
      receiverPhone: values.receiverPhone,
      destination: values.destination,
      status: 'SENDING_REQUESTED',
      createdAt: now,
    };

    dispatch({ type: 'ADD_SEND_ORDER', payload: sendOrder, package: pkg });
    form.resetFields();
    messageApi.success('寄件申请已提交，等待快递员揽收');
  };

  return (
    <Card className="form-card">
      {contextHolder}
      <Title level={3}>在线寄件申请</Title>
      <Text type="secondary">填写收件信息后，快递员将在工作台看到揽收任务。</Text>
      <Form form={form} layout="vertical" onFinish={submit} className="feature-form">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item label="收件人姓名" name="receiverName" rules={[{ required: true }]}>
              <Input placeholder="张三" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              label="收件人电话"
              name="receiverPhone"
              rules={[
                { required: true },
                { pattern: /^1\d{10}$/, message: '请输入 11 位手机号' },
              ]}
            >
              <Input placeholder="13811112222" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item label="收件详细地址" name="destination" rules={[{ required: true }]}>
          <TextArea rows={4} placeholder="请输入省市区、街道和门牌号" />
        </Form.Item>
        <Form.Item label="备注" name="remark">
          <Input placeholder="可填写包裹大小、预约时间等" />
        </Form.Item>
        <Button type="primary" htmlType="submit" icon={<Send size={16} />}>
          提交寄件申请
        </Button>
      </Form>
    </Card>
  );
}

function ProxyHall() {
  const { state, currentUser, dispatch } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  if (!currentUser) return null;

  const orders = state.proxyOrders.filter(
    (item) => item.status === 'OPEN' && item.publisherId !== currentUser.id,
  );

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
    messageApi.success('接单成功，请按取件码前往驿站代拿');
  };

  return (
    <Card title="互助代拿任务大厅">
      {contextHolder}
      {orders.length === 0 ? (
        <Empty description="当前没有可接单的代拿任务" />
      ) : (
        <div className="proxy-list">
          {orders.map((order) => {
            const pkg = state.packages.find((item) => item.id === order.packageId);
            const publisher = state.users.find((item) => item.id === order.publisherId);
            return (
              <Card key={order.id} className="proxy-card">
                <Space direction="vertical" className="full-width">
                  <Space className="spread">
                    <Title level={4}>{pkg?.carrier ?? '未知快递'} 代拿任务</Title>
                    <ProxyStatusTag status={order.status} />
                  </Space>
                  <Text>发布人：{publisher?.name ?? '-'}</Text>
                  <Text>送达地点：{order.deliveryAddress}</Text>
                  <Text>期望时间：{order.expectedTime}</Text>
                  <Text strong>酬金：{order.reward}</Text>
                  <Button type="primary" onClick={() => accept(order)}>
                    接单帮忙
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

function MyProxyPage() {
  const { state, currentUser, dispatch } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  if (!currentUser) return null;

  const orders = state.proxyOrders.filter(
    (item) => item.publisherId === currentUser.id || item.takerId === currentUser.id,
  );

  const complete = (order: ProxyOrder) => {
    let rating = 5;
    let comment = '';
    Modal.confirm({
      title: '确认代拿已送达',
      content: (
        <Space direction="vertical" className="full-width">
          <Text>请对本次代拿服务进行评价。</Text>
          <Rate defaultValue={5} onChange={(value) => (rating = value)} />
          <Input.TextArea
            rows={3}
            placeholder="评价备注"
            onChange={(event) => (comment = event.target.value)}
          />
        </Space>
      ),
      onOk: () => {
        const now = new Date().toISOString();
        dispatch({
          type: 'UPDATE_PROXY_ORDER',
          orderId: order.id,
          patch: { status: 'COMPLETED', rating, comment, completedAt: now },
        });
        dispatch({
          type: 'UPDATE_PACKAGE',
          packageId: order.packageId,
          patch: { status: 'PICKED_UP', pickupTime: now },
        });
        messageApi.success('已确认完成，评价已记录');
      },
    });
  };

  const columns: ColumnsType<ProxyOrder> = [
    {
      title: '快递单号',
      render: (_, record) =>
        state.packages.find((item) => item.id === record.packageId)?.trackingNumber ?? '-',
    },
    { title: '送达地点', dataIndex: 'deliveryAddress' },
    { title: '期望时间', dataIndex: 'expectedTime' },
    { title: '酬金', dataIndex: 'reward' },
    { title: '状态', dataIndex: 'status', render: (value: ProxyOrder['status']) => <ProxyStatusTag status={value} /> },
    {
      title: '我的身份',
      render: (_, record) => (record.publisherId === currentUser.id ? '发布人' : '接单人'),
    },
    {
      title: '操作',
      render: (_, record) =>
        record.publisherId === currentUser.id && record.status === 'ACCEPTED' ? (
          <Button icon={<CheckCircle2 size={16} />} onClick={() => complete(record)}>
            确认送达
          </Button>
        ) : (
          '-'
        ),
    },
  ];

  return (
    <Card title="我的代拿">
      {contextHolder}
      <Table rowKey="id" columns={columns} dataSource={orders} locale={{ emptyText: '暂无代拿记录' }} />
    </Card>
  );
}
