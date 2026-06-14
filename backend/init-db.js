import bcrypt from 'bcryptjs';
import { seed } from './db.js';

const hash = (pw) => bcrypt.hashSync(pw, 10);

const time = (daysAgo, hour, minute) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString().replace('T', ' ').slice(0, 19);
};

seed({
  users: [
    { id: 'u1', name: '王一恒', phone: '13800000001', password_hash: hash('123'), role: 'student', verified: 1, credit_score: 98, created_at: time(30, 8, 0), updated_at: time(30, 8, 0) },
    { id: 'u2', name: '梁瑛芝', phone: '13800000002', password_hash: hash('123'), role: 'student', verified: 1, credit_score: 96, created_at: time(30, 8, 0), updated_at: time(30, 8, 0) },
    { id: 'u3', name: '吴俊达', phone: '13800000003', password_hash: hash('123'), role: 'student', verified: 1, credit_score: 95, created_at: time(30, 8, 0), updated_at: time(30, 8, 0) },
    { id: 'c1', name: '顺丰小哥', phone: '13900000000', password_hash: hash('123'), role: 'courier', verified: 1, credit_score: 100, created_at: time(30, 8, 0), updated_at: time(30, 8, 0) },
    { id: 'admin1', name: '系统管理员', phone: 'admin', password_hash: hash('123'), role: 'admin', verified: 1, credit_score: 100, created_at: time(30, 8, 0), updated_at: time(30, 8, 0) },
  ],
  packages: [
    { id: 'p1', tracking_number: 'SF1425367890', carrier: '顺丰速运', recipient_name: '王一恒', recipient_phone: '13800000001', recipient_id: 'u1', sender_id: null, shelf_location: 'A-01-05', pickup_code: '610205', status: 'WAITING_PICKUP', check_in_time: time(0, 9, 30), pickup_time: null, proxy_flag: 0, proxy_user_id: null, destination: null, remark: null, exception_reason: null, created_at: time(0, 9, 30), updated_at: time(0, 9, 30) },
    { id: 'p2', tracking_number: 'YD2026041508', carrier: '韵达快递', recipient_name: '梁瑛芝', recipient_phone: '13800000002', recipient_id: 'u2', sender_id: null, shelf_location: 'B-03-12', pickup_code: '830612', status: 'PICKED_UP', check_in_time: time(1, 10, 10), pickup_time: time(1, 15, 20), proxy_flag: 0, proxy_user_id: null, destination: null, remark: null, exception_reason: null, created_at: time(1, 10, 10), updated_at: time(1, 15, 20) },
    { id: 'p3', tracking_number: 'ZT2026041619', carrier: '中通快递', recipient_name: '吴俊达', recipient_phone: '13800000003', recipient_id: 'u3', sender_id: null, shelf_location: 'C-02-08', pickup_code: '720208', status: 'PROXY_REQUESTED', check_in_time: time(0, 11, 5), pickup_time: null, proxy_flag: 1, proxy_user_id: null, destination: null, remark: null, exception_reason: null, created_at: time(0, 11, 5), updated_at: time(0, 11, 5) },
    { id: 'p4', tracking_number: 'JD2026041701', carrier: '京东物流', recipient_name: '王一恒', recipient_phone: '13800000001', recipient_id: 'u1', sender_id: null, shelf_location: '', pickup_code: '', status: 'IN_TRANSIT', check_in_time: null, pickup_time: null, proxy_flag: 0, proxy_user_id: null, destination: null, remark: null, exception_reason: null, created_at: time(0, 8, 0), updated_at: time(0, 8, 0) },
  ],
  proxyOrders: [
    { id: 'po1', package_id: 'p3', publisher_id: 'u3', taker_id: null, delivery_address: '杭电生活区 6 号楼楼下', expected_time: '今天 18:30 前', reward: '一杯奶茶', status: 'OPEN', rating: null, comment: null, created_at: time(0, 12, 20), completed_at: null },
  ],
  sendOrders: [],
  notices: [
    { id: 'n1', user_id: 'u1', type: 'PICKUP', title: '包裹已到站', content: '您的顺丰速运包裹已入库，取件码 610205，货架 A-01-05。', read_flag: 0, created_at: time(0, 9, 31) },
  ],
});
