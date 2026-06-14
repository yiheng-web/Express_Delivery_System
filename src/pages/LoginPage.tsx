import { useState } from 'react';
import { Button, Card, Form, Input, Typography, message } from 'antd';
import { Truck } from 'lucide-react';
import { useStore } from '../store';

const { Title, Text } = Typography;

interface LoginValues {
  phone: string;
  password: string;
}

export function LoginPage() {
  const { apiLogin } = useStore();
  const [messageApi, contextHolder] = message.useMessage();
  const [loading, setLoading] = useState(false);

  const login = async (values: LoginValues) => {
    setLoading(true);
    try {
      const user = await apiLogin(values.phone, values.password);
      messageApi.success(`欢迎回来，${user.name}`);
    } catch {
      messageApi.error('账号或密码错误，测试账号密码均为 123');
    } finally {
      setLoading(false);
    }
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
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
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
