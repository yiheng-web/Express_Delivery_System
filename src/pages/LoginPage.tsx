import { Button, Card, Form, Input, Typography, message } from 'antd';
import { Truck } from 'lucide-react';
import { useStore } from '../store';

const { Title, Text } = Typography;

interface LoginValues {
  phone: string;
  password: string;
}

export function LoginPage() {
  const { state, dispatch } = useStore();
  const [messageApi, contextHolder] = message.useMessage();

  const login = (values: LoginValues) => {
    const user = state.users.find(
      (item) => item.phone === values.phone && item.password === values.password,
    );
    if (!user) {
      messageApi.error('账号或密码错误，测试账号密码均为 123');
      return;
    }
    dispatch({ type: 'LOGIN', userId: user.id });
    messageApi.success(`欢迎回来，${user.name}`);
  };

  return (
    <main className="login-page">
      {contextHolder}
      <Card className="login-card" bordered={false}>
        <div className="brand-mark">
          <Truck size={34} />
        </div>
        <Title level={2}>校园快递收发系统</Title>
        <Text type="secondary">面向校园驿站、师生用户与快递员的收发管理平台</Text>

        <Form<LoginValues> layout="vertical" onFinish={login} className="login-form">
          <Form.Item
            label="账号"
            name="phone"
            rules={[{ required: true, message: '请输入手机号或管理员账号' }]}
          >
            <Input size="large" placeholder="13800000001 或 admin" />
          </Form.Item>
          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password size="large" placeholder="统一为 123" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block>
            立即登录
          </Button>
        </Form>

        <div className="account-box">
          <strong>测试账号</strong>
          <span>管理员：admin / 123</span>
          <span>学生：13800000001 / 123</span>
          <span>快递员：13900000000 / 123</span>
        </div>
      </Card>
    </main>
  );
}
