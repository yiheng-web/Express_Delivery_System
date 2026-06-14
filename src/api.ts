const API_BASE = '/api';

let authToken: string | null = localStorage.getItem('authToken');

export function setToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }
}

export function getToken(): string | null {
  return authToken;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ code: number; message: string; data: T }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(API_BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  if (json.code === 401) {
    setToken(null);
  }
  return json;
}

// --- Auth ---

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface UserInfo {
  id: string;
  name: string;
  phone: string;
  role: string;
  verified: boolean;
  creditScore: number;
}

export interface LoginResponse {
  token: string;
  user: UserInfo;
}

export const apiAuth = {
  login: (data: LoginRequest) =>
    request<LoginResponse>('POST', '/auth/login', data),

  me: () => request<UserInfo>('GET', '/auth/me'),
};

// --- Packages ---

export interface PackageItem {
  id: string;
  trackingNumber: string;
  carrier: string;
  recipientName: string;
  recipientPhone: string;
  recipientId?: string;
  senderId?: string;
  shelfLocation: string;
  pickupCode: string;
  status: string;
  checkInTime?: string;
  pickupTime?: string;
  proxyFlag: boolean;
  proxyUserId?: string;
  destination?: string;
  remark?: string;
  exceptionReason?: string;
  createdAt: string;
}

export interface PackageListResponse {
  items: PackageItem[];
  total: number;
}

export const apiPackages = {
  list: (params?: { status?: string; phone?: string; trackingNumber?: string }) => {
    const search = new URLSearchParams();
    if (params?.status) search.set('status', params.status);
    if (params?.phone) search.set('phone', params.phone);
    if (params?.trackingNumber) search.set('trackingNumber', params.trackingNumber);
    const qs = search.toString();
    return request<PackageListResponse>('GET', `/packages${qs ? '?' + qs : ''}`);
  },

  my: () => request<PackageListResponse>('GET', '/packages/my'),

  inbound: (data: {
    trackingNumber: string;
    carrier: string;
    recipientPhone: string;
    recipientName?: string;
    shelfLocation: string;
  }) => request<PackageItem>('POST', '/packages/inbound', data),

  verifyPickup: (data: { pickupCode: string }) =>
    request<PackageItem>('POST', '/packages/verify-pickup', data),

  updateStatus: (id: string, patch: Record<string, unknown>) =>
    request<PackageItem>('PATCH', `/packages/${id}/status`, patch),

  reportException: (id: string, reason: string) =>
    request<PackageItem>('POST', `/packages/${id}/exception`, { reason }),
};

// --- Send Orders ---

export interface SendOrderItem {
  id: string;
  packageId: string;
  senderId: string;
  receiverName: string;
  receiverPhone: string;
  destination: string;
  status: string;
  createdAt: string;
  trackingNumber?: string;
}

export const apiSendOrders = {
  create: (data: {
    receiverName: string;
    receiverPhone: string;
    destination: string;
    remark?: string;
  }) => request<SendOrderItem>('POST', '/send-orders', data),

  my: () => request<{ items: SendOrderItem[]; total: number }>('GET', '/send-orders/my'),

  pending: () => request<{ items: SendOrderItem[]; total: number }>('GET', '/send-orders/pending'),

  collect: (id: string) => request<SendOrderItem>('POST', `/send-orders/${id}/collect`),
};

// --- Proxy Orders ---

export interface ProxyOrderItem {
  id: string;
  packageId: string;
  publisherId: string;
  takerId?: string;
  deliveryAddress: string;
  expectedTime: string;
  reward: string;
  status: string;
  rating?: number;
  comment?: string;
  createdAt: string;
  completedAt?: string;
  package?: {
    trackingNumber: string;
    carrier: string;
    pickupCode: string;
    shelfLocation: string;
  };
  publisher?: {
    id: string;
    name: string;
    phone: string;
    creditScore: number;
  };
}

export const apiProxyOrders = {
  create: (data: {
    packageId: string;
    deliveryAddress: string;
    expectedTime: string;
    reward: string;
  }) => request<ProxyOrderItem>('POST', '/proxy-orders', data),

  hall: () => request<{ items: ProxyOrderItem[]; total: number }>('GET', '/proxy-orders/hall'),

  my: () => request<{ items: ProxyOrderItem[]; total: number }>('GET', '/proxy-orders/my'),

  accept: (id: string) => request<ProxyOrderItem>('POST', `/proxy-orders/${id}/accept`),

  complete: (id: string, data?: { rating?: number; comment?: string }) =>
    request<ProxyOrderItem>('POST', `/proxy-orders/${id}/complete`, data),

  cancel: (id: string) => request<ProxyOrderItem>('POST', `/proxy-orders/${id}/cancel`),
};

// --- Notices ---

export interface NoticeItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export const apiNotices = {
  my: () => request<{ items: NoticeItem[]; total: number }>('GET', '/notices/my'),

  markRead: (id: string) => request<NoticeItem>('POST', `/notices/${id}/read`),
};

// --- Users ---

export const apiUsers = {
  list: () => request<{ items: UserInfo[]; total: number }>('GET', '/users'),

  updateRole: (id: string, role: string) =>
    request<UserInfo>('PATCH', `/users/${id}/role`, { role }),
};

// --- Statistics ---

export interface StatisticsData {
  todayInbound: number;
  todayOutbound: number;
  waitingPickup: number;
  exceptionCount: number;
  proxyOrders: number;
  openProxy: number;
  totalPackages: number;
  totalUsers: number;
  avgCredit: number;
  totalNotices: number;
}

export const apiStatistics = {
  overview: () => request<StatisticsData>('GET', '/statistics/overview'),
};
