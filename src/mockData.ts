import type { AppState } from './types';

const now = new Date();

const time = (daysAgo: number, hour: number, minute: number): string => {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

export const initialState: AppState = {
  currentUserId: undefined,
  users: [
    {
      id: 'u1',
      name: '王一恒',
      phone: '13800000001',
      password: '123',
      role: 'student',
      verified: true,
      creditScore: 98,
    },
    {
      id: 'u2',
      name: '梁瑛芝',
      phone: '13800000002',
      password: '123',
      role: 'student',
      verified: true,
      creditScore: 96,
    },
    {
      id: 'u3',
      name: '吴俊达',
      phone: '13800000003',
      password: '123',
      role: 'student',
      verified: true,
      creditScore: 95,
    },
    {
      id: 'c1',
      name: '顺丰小哥',
      phone: '13900000000',
      password: '123',
      role: 'courier',
      verified: true,
      creditScore: 100,
    },
    {
      id: 'admin1',
      name: '系统管理员',
      phone: 'admin',
      password: '123',
      role: 'admin',
      verified: true,
      creditScore: 100,
    },
  ],
  packages: [
    {
      id: 'p1',
      trackingNumber: 'SF1425367890',
      carrier: '顺丰速运',
      recipientName: '王一恒',
      recipientPhone: '13800000001',
      recipientId: 'u1',
      shelfLocation: 'A-01-05',
      pickupCode: '610205',
      status: 'WAITING_PICKUP',
      checkInTime: time(0, 9, 30),
      proxyFlag: false,
      createdAt: time(0, 9, 30),
    },
    {
      id: 'p2',
      trackingNumber: 'YD2026041508',
      carrier: '韵达快递',
      recipientName: '梁瑛芝',
      recipientPhone: '13800000002',
      recipientId: 'u2',
      shelfLocation: 'B-03-12',
      pickupCode: '830612',
      status: 'PICKED_UP',
      checkInTime: time(1, 10, 10),
      pickupTime: time(1, 15, 20),
      proxyFlag: false,
      createdAt: time(1, 10, 10),
    },
    {
      id: 'p3',
      trackingNumber: 'ZT2026041619',
      carrier: '中通快递',
      recipientName: '吴俊达',
      recipientPhone: '13800000003',
      recipientId: 'u3',
      shelfLocation: 'C-02-08',
      pickupCode: '720208',
      status: 'PROXY_REQUESTED',
      checkInTime: time(0, 11, 5),
      proxyFlag: true,
      createdAt: time(0, 11, 5),
    },
    {
      id: 'p4',
      trackingNumber: 'JD2026041701',
      carrier: '京东物流',
      recipientName: '王一恒',
      recipientPhone: '13800000001',
      recipientId: 'u1',
      shelfLocation: '',
      pickupCode: '',
      status: 'IN_TRANSIT',
      proxyFlag: false,
      createdAt: time(0, 8, 0),
    },
  ],
  proxyOrders: [
    {
      id: 'po1',
      packageId: 'p3',
      publisherId: 'u3',
      deliveryAddress: '杭电生活区 6 号楼楼下',
      expectedTime: '今天 18:30 前',
      reward: '一杯奶茶',
      status: 'OPEN',
      createdAt: time(0, 12, 20),
    },
  ],
  sendOrders: [],
  notices: [
    {
      id: 'n1',
      userId: 'u1',
      type: 'PICKUP',
      title: '包裹已到站',
      content: '您的顺丰速运包裹已入库，取件码 610205，货架 A-01-05。',
      read: false,
      createdAt: time(0, 9, 31),
    },
  ],
};
