export type Role = 'admin' | 'student' | 'courier';

export type PackageStatus =
  | 'WAITING_INBOUND'
  | 'WAITING_PICKUP'
  | 'PICKED_UP'
  | 'PROXY_REQUESTED'
  | 'PROXY_ACCEPTED'
  | 'SENDING_REQUESTED'
  | 'IN_TRANSIT'
  | 'EXCEPTION';

export type ProxyOrderStatus = 'OPEN' | 'ACCEPTED' | 'COMPLETED' | 'CANCELLED';

export type NoticeType = 'PICKUP' | 'PROXY' | 'SEND' | 'EXCEPTION';

export interface User {
  id: string;
  name: string;
  phone: string;
  password: string;
  role: Role;
  verified: boolean;
  creditScore: number;
}

export interface ExpressPackage {
  id: string;
  trackingNumber: string;
  carrier: string;
  recipientName: string;
  recipientPhone: string;
  recipientId?: string;
  senderId?: string;
  shelfLocation: string;
  pickupCode: string;
  status: PackageStatus;
  checkInTime?: string;
  pickupTime?: string;
  proxyFlag: boolean;
  proxyUserId?: string;
  destination?: string;
  remark?: string;
  exceptionReason?: string;
  createdAt: string;
}

export interface ProxyOrder {
  id: string;
  packageId: string;
  publisherId: string;
  takerId?: string;
  deliveryAddress: string;
  expectedTime: string;
  reward: string;
  status: ProxyOrderStatus;
  rating?: number;
  comment?: string;
  createdAt: string;
  completedAt?: string;
}

export interface SendOrder {
  id: string;
  packageId: string;
  senderId: string;
  receiverName: string;
  receiverPhone: string;
  destination: string;
  status: PackageStatus;
  createdAt: string;
}

export interface Notice {
  id: string;
  userId: string;
  type: NoticeType;
  title: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface AppState {
  currentUserId?: string;
  users: User[];
  packages: ExpressPackage[];
  proxyOrders: ProxyOrder[];
  sendOrders: SendOrder[];
  notices: Notice[];
}
