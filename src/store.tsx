import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { initialState } from './mockData';
import type {
  AppState,
  ExpressPackage,
  Notice,
  PackageStatus,
  ProxyOrder,
  SendOrder,
  User,
} from './types';

const STORAGE_KEY = 'campus-express-state-v1';

type Action =
  | { type: 'LOGIN'; userId: string }
  | { type: 'LOGOUT' }
  | { type: 'ADD_PACKAGE'; payload: ExpressPackage; notice?: Notice }
  | { type: 'UPDATE_PACKAGE'; packageId: string; patch: Partial<ExpressPackage> }
  | { type: 'ADD_PROXY_ORDER'; payload: ProxyOrder }
  | { type: 'UPDATE_PROXY_ORDER'; orderId: string; patch: Partial<ProxyOrder> }
  | { type: 'ADD_SEND_ORDER'; payload: SendOrder; package: ExpressPackage }
  | { type: 'UPDATE_SEND_ORDER'; orderId: string; status: PackageStatus }
  | { type: 'ADD_NOTICE'; payload: Notice }
  | { type: 'RESET_DEMO' };

interface StoreApi {
  state: AppState;
  currentUser?: User;
  dispatch: React.Dispatch<Action>;
}

const StoreContext = createContext<StoreApi | null>(null);

const loadState = (): AppState => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return initialState;
    return JSON.parse(stored) as AppState;
  } catch {
    return initialState;
  }
};

const reducer = (state: AppState, action: Action): AppState => {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, currentUserId: action.userId };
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
    case 'RESET_DEMO':
      return initialState;
    default:
      return state;
  }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const value = useMemo<StoreApi>(
    () => ({
      state,
      currentUser: state.users.find((user) => user.id === state.currentUserId),
      dispatch,
    }),
    [state],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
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
