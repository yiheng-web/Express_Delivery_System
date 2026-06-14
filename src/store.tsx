import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useCallback,
  type ReactNode,
} from 'react';
import type {
  AppState,
  ExpressPackage,
  Notice,
  PackageStatus,
  ProxyOrder,
  SendOrder,
  User,
} from './types';
import {
  apiAuth,
  apiPackages,
  apiProxyOrders,
  apiSendOrders,
  setToken,
  getToken,
  type UserInfo,
} from './api';

const initialState: AppState = {
  currentUserId: undefined,
  users: [],
  packages: [],
  proxyOrders: [],
  sendOrders: [],
  notices: [],
};

type Action =
  | { type: 'SET_STATE'; payload: Partial<AppState> }
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'ADD_PACKAGE'; payload: ExpressPackage; notice?: Notice }
  | { type: 'UPDATE_PACKAGE'; packageId: string; patch: Partial<ExpressPackage> }
  | { type: 'ADD_PROXY_ORDER'; payload: ProxyOrder }
  | { type: 'UPDATE_PROXY_ORDER'; orderId: string; patch: Partial<ProxyOrder> }
  | { type: 'ADD_SEND_ORDER'; payload: SendOrder; package: ExpressPackage }
  | { type: 'UPDATE_SEND_ORDER'; orderId: string; status: PackageStatus }
  | { type: 'ADD_NOTICE'; payload: Notice };

interface StoreApi {
  state: AppState;
  currentUser?: User;
  dispatch: React.Dispatch<Action>;
  apiLogin: (phone: string, password: string) => Promise<User>;
  apiLogout: () => void;
  apiFetchMyPackages: () => Promise<void>;
  apiFetchPackageList: (params?: {
    status?: string;
    phone?: string;
    trackingNumber?: string;
  }) => Promise<void>;
  apiFetchUsers: () => Promise<void>;
  apiFetchStatistics: () => Promise<{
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
  }>;
  apiFetchProxyHall: () => Promise<void>;
  apiFetchMyProxy: () => Promise<void>;
  apiFetchSendOrders: () => Promise<void>;
  apiFetchNotices: () => Promise<void>;
}

const StoreContext = createContext<StoreApi | null>(null);

const reducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'SET_STATE':
      return { ...state, ...action.payload };
    case 'LOGIN':
      return { ...state, currentUserId: action.payload.id, users: [action.payload] };
    case 'LOGOUT':
      return { ...state, currentUserId: undefined };
    case 'ADD_PACKAGE':
      return {
        ...state,
        packages: [action.payload, ...state.packages],
        notices: action.notice ? [action.notice, ...state.notices] : state.notices,
      };
    case 'UPDATE_PACKAGE':
      return {
        ...state,
        packages: state.packages.map((item) =>
          item.id === action.packageId ? { ...item, ...action.patch } : item,
        ),
      };
    case 'ADD_PROXY_ORDER':
      return {
        ...state,
        proxyOrders: [action.payload, ...state.proxyOrders],
        packages: state.packages.map((item) =>
          item.id === action.payload.packageId
            ? { ...item, status: 'PROXY_REQUESTED', proxyFlag: true }
            : item,
        ),
      };
    case 'UPDATE_PROXY_ORDER':
      return {
        ...state,
        proxyOrders: state.proxyOrders.map((item) =>
          item.id === action.orderId ? { ...item, ...action.patch } : item,
        ),
      };
    case 'ADD_SEND_ORDER':
      return {
        ...state,
        sendOrders: [action.payload, ...state.sendOrders],
        packages: [action.package, ...state.packages],
      };
    case 'UPDATE_SEND_ORDER':
      return {
        ...state,
        sendOrders: state.sendOrders.map((item) =>
          item.id === action.orderId ? { ...item, status: action.status } : item,
        ),
      };
    case 'ADD_NOTICE':
      return { ...state, notices: [action.payload, ...state.notices] };
    default:
      return state;
  }
};

function toUser(info: UserInfo): User {
  return {
    id: info.id,
    name: info.name,
    phone: info.phone,
    password: '',
    role: info.role as User['role'],
    verified: info.verified,
    creditScore: info.creditScore,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const apiLogin = useCallback(async (phone: string, password: string): Promise<User> => {
    const res = await apiAuth.login({ phone, password });
    setToken(res.data.token);
    const user = toUser(res.data.user);
    dispatch({ type: 'LOGIN', payload: user });
    return user;
  }, []);

  const apiLogout = useCallback(() => {
    setToken(null);
    dispatch({ type: 'LOGOUT' });
  }, []);

  const apiFetchMyPackages = useCallback(async () => {
    try {
      const res = await apiPackages.my();
      dispatch({
        type: 'SET_STATE',
        payload: {
          packages: res.data.items.map((item) => ({
            id: item.id,
            trackingNumber: item.trackingNumber,
            carrier: item.carrier,
            recipientName: item.recipientName,
            recipientPhone: item.recipientPhone,
            recipientId: item.recipientId,
            senderId: item.senderId,
            shelfLocation: item.shelfLocation,
            pickupCode: item.pickupCode,
            status: item.status as ExpressPackage['status'],
            checkInTime: item.checkInTime,
            pickupTime: item.pickupTime,
            proxyFlag: item.proxyFlag,
            proxyUserId: item.proxyUserId,
            destination: item.destination,
            remark: item.remark,
            exceptionReason: item.exceptionReason,
            createdAt: item.createdAt,
          })),
        },
      });
    } catch { /* ignore */ }
  }, []);

  const apiFetchPackageList = useCallback(
    async (params?: { status?: string; phone?: string; trackingNumber?: string }) => {
      try {
        const res = await apiPackages.list(params);
        dispatch({
          type: 'SET_STATE',
          payload: {
            packages: res.data.items.map((item) => ({
              id: item.id,
              trackingNumber: item.trackingNumber,
              carrier: item.carrier,
              recipientName: item.recipientName,
              recipientPhone: item.recipientPhone,
              recipientId: item.recipientId,
              senderId: item.senderId,
              shelfLocation: item.shelfLocation,
              pickupCode: item.pickupCode,
              status: item.status as ExpressPackage['status'],
              checkInTime: item.checkInTime,
              pickupTime: item.pickupTime,
              proxyFlag: item.proxyFlag,
              proxyUserId: item.proxyUserId,
              destination: item.destination,
              remark: item.remark,
              exceptionReason: item.exceptionReason,
              createdAt: item.createdAt,
            })),
          },
        });
      } catch { /* ignore */ }
    },
    [],
  );

  const apiFetchUsers = useCallback(async () => {
    try {
      const { apiUsers } = await import('./api');
      const res = await apiUsers.list();
      dispatch({
        type: 'SET_STATE',
        payload: {
          users: res.data.items.map(toUser),
        },
      });
    } catch { /* ignore */ }
  }, []);

  const apiFetchStatistics = useCallback(async () => {
    const { apiStatistics } = await import('./api');
    const res = await apiStatistics.overview();
    return res.data;
  }, []);

  const apiFetchProxyHall = useCallback(async () => {
    try {
      const res = await apiProxyOrders.hall();
      // We also need users and packages for proxy display
      const usersList = res.data.items
        .map((item) => item.publisher)
        .filter(Boolean)
        .map(
          (p): User => ({
            id: p!.id,
            name: p!.name,
            phone: p!.phone,
            password: '',
            role: 'student' as User['role'],
            verified: true,
            creditScore: p!.creditScore,
          }),
        );
      const pkgList = res.data.items
        .map((item) => item.package)
        .filter(Boolean)
        .map(
          (p) =>
            ({
              id: '',
              trackingNumber: p!.trackingNumber,
              carrier: p!.carrier,
              recipientName: '',
              recipientPhone: '',
              shelfLocation: p!.shelfLocation,
              pickupCode: p!.pickupCode,
              status: 'WAITING_PICKUP' as PackageStatus,
              proxyFlag: false,
              createdAt: '',
            }) as ExpressPackage,
        );

      dispatch({
        type: 'SET_STATE',
        payload: {
          proxyOrders: res.data.items.map((item) => ({
            id: item.id,
            packageId: item.packageId,
            publisherId: item.publisherId,
            takerId: item.takerId,
            deliveryAddress: item.deliveryAddress,
            expectedTime: item.expectedTime,
            reward: item.reward,
            status: item.status as ProxyOrder['status'],
            rating: item.rating,
            comment: item.comment,
            createdAt: item.createdAt,
            completedAt: item.completedAt,
          })),
          ...(usersList.length > 0 ? { users: mergeUnique(state.users, usersList) } : {}),
          ...(pkgList.length > 0 ? { packages: mergeUnique(state.packages, pkgList) } : {}),
        },
      });
    } catch { /* ignore */ }
  }, [state.users, state.packages]);

  const apiFetchMyProxy = useCallback(async () => {
    try {
      const res = await apiProxyOrders.my();
      dispatch({
        type: 'SET_STATE',
        payload: {
          proxyOrders: res.data.items.map((item) => ({
            id: item.id,
            packageId: item.packageId,
            publisherId: item.publisherId,
            takerId: item.takerId,
            deliveryAddress: item.deliveryAddress,
            expectedTime: item.expectedTime,
            reward: item.reward,
            status: item.status as ProxyOrder['status'],
            rating: item.rating,
            comment: item.comment,
            createdAt: item.createdAt,
            completedAt: item.completedAt,
          })),
        },
      });
    } catch { /* ignore */ }
  }, []);

  const apiFetchSendOrders = useCallback(async () => {
    try {
      const { apiSendOrders } = await import('./api');
      const res = await apiSendOrders.my();
      // This loads current user's send orders
    } catch { /* ignore */ }
  }, []);

  const apiFetchNotices = useCallback(async () => {
    try {
      const { apiNotices } = await import('./api');
      const res = await apiNotices.my();
      dispatch({
        type: 'SET_STATE',
        payload: {
          notices: res.data.items.map((item) => ({
            id: item.id,
            userId: item.userId,
            type: item.type as Notice['type'],
            title: item.title,
            content: item.content,
            read: item.read,
            createdAt: item.createdAt,
          })),
        },
      });
    } catch { /* ignore */ }
  }, []);

  // On mount, try to restore session from token
  useEffect(() => {
    const token = getToken();
    if (token) {
      apiAuth.me().then((res) => {
        if (res.code === 0) {
          dispatch({ type: 'LOGIN', payload: toUser(res.data) });
        }
      }).catch(() => {});
    }
  }, []);

  const value = useMemo<StoreApi>(
    () => ({
      state,
      currentUser: state.users.find((user) => user.id === state.currentUserId),
      dispatch,
      apiLogin,
      apiLogout,
      apiFetchMyPackages,
      apiFetchPackageList,
      apiFetchUsers,
      apiFetchStatistics,
      apiFetchProxyHall,
      apiFetchMyProxy,
      apiFetchSendOrders,
      apiFetchNotices,
    }),
    [
      state,
      apiLogin,
      apiLogout,
      apiFetchMyPackages,
      apiFetchPackageList,
      apiFetchUsers,
      apiFetchStatistics,
      apiFetchProxyHall,
      apiFetchMyProxy,
      apiFetchSendOrders,
      apiFetchNotices,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function mergeUnique<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const ids = new Set(existing.map((item) => item.id));
  for (const item of incoming) {
    if (!ids.has(item.id)) {
      existing.push(item);
      ids.add(item.id);
    }
  }
  return existing;
}

export const useStore = (): StoreApi => {
  const value = useContext(StoreContext);
  if (!value) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return value;
};

export const makeId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;

export const formatTime = (value?: string): string =>
  value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '-';

export const newPickupCode = (): string =>
  Math.floor(100000 + Math.random() * 900000).toString();
