# 校园快递收发系统后端 PRD

## 1. 项目背景与目标

校园快递收发系统用于支撑校园驿站的包裹入库、取件通知、师生取件、在线寄件、互助代拿、异常处理和后台统计。后端需要为 React 前端、后续移动端或自助终端提供统一 REST API。

本 PRD 面向后端开发同学，目标是明确业务边界、数据模型、接口清单、权限规则和验收标准。推荐技术栈为 Spring Boot 3、Spring Security + JWT、MyBatis-Plus、MySQL 8，可选 Redis。

## 2. 用户角色与权限

| 角色 | 说明 | 主要权限 |
| --- | --- | --- |
| 管理员 admin | 驿站管理人员 | 包裹入库、货架维护、取件核销、用户管理、异常处理、数据看板 |
| 学生 student | 师生用户 | 查看本人包裹、查看取件码、在线寄件、发布代拿、接单代拿、确认完成和评价 |
| 快递员 courier | 快递站/物流人员 | 运输到站确认、上门揽收、代拿接单、异常上报 |

鉴权要求：

- 登录成功后返回 JWT access token。
- 所有业务接口除登录外均需要 `Authorization: Bearer <token>`。
- 后端根据 token 中的 `userId` 和 `role` 做接口级权限控制。
- 用户只能访问本人包裹、本人寄件和本人代拿记录；管理员可查看全量数据。

## 3. 核心业务流程

### 3.1 包裹入库与通知

1. 管理员或快递员录入快递单号、快递公司、收件人手机号、货架编号。
2. 系统按手机号匹配用户表。
3. 系统生成唯一取件码。
4. 包裹状态变为 `WAITING_PICKUP`。
5. 系统生成通知记录，后续可接短信或站内通知。

### 3.2 取件核销

1. 用户出示取件码。
2. 管理员提交取件码。
3. 后端校验取件码存在且包裹未签收。
4. 包裹状态更新为 `PICKED_UP`，记录 `pickupTime`。

### 3.3 在线寄件与揽收

1. 学生提交收件人、电话、地址、备注。
2. 系统生成寄件申请和临时寄件单号。
3. 包裹状态为 `SENDING_REQUESTED`。
4. 快递员确认揽收后，状态变为 `IN_TRANSIT`。

### 3.4 代拿服务

1. 学生对待取件包裹发布代拿需求，填写送达地点、期望时间、酬金。
2. 包裹状态更新为 `PROXY_REQUESTED`，代拿订单状态为 `OPEN`。
3. 其他学生或快递员接单后，订单状态为 `ACCEPTED`，包裹状态为 `PROXY_ACCEPTED`。
4. 发布人确认送达后，订单状态为 `COMPLETED`，包裹状态为 `PICKED_UP`，记录评价。

### 3.5 异常处理

1. 快递员或管理员提交异常原因。
2. 包裹状态更新为 `EXCEPTION`。
3. 管理员后续可人工处理，必要时恢复到业务状态。

## 4. 数据模型

### 4.1 users 用户表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | varchar(50) PK | 用户 ID |
| name | varchar(50) | 姓名 |
| phone | varchar(20) unique | 手机号或管理员账号 |
| password_hash | varchar(255) | 密码哈希 |
| role | varchar(20) | admin/student/courier |
| verified | tinyint | 是否实名认证 |
| credit_score | int | 信用分 |
| created_at | datetime | 创建时间 |
| updated_at | datetime | 更新时间 |

### 4.2 express_packages 包裹表

对齐已有 `EXPRESS_PACKAGE` 表结构，建议扩展为：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | varchar(50) PK | 包裹内部 ID |
| tracking_number | varchar(50) unique | 快递单号 |
| carrier | varchar(50) | 快递公司 |
| recipient_name | varchar(50) | 收件人姓名 |
| recipient_phone | varchar(20) index | 收件人电话 |
| recipient_id | varchar(50) FK | 匹配到的用户 ID |
| sender_id | varchar(50) FK nullable | 寄件人 ID |
| shelf_location | varchar(50) | 货架编号 |
| pickup_code | varchar(50) index | 取件码 |
| status | varchar(30) | 包裹状态 |
| check_in_time | datetime | 入库时间 |
| pickup_time | datetime | 取件/签收时间 |
| proxy_flag | tinyint | 是否代拿 |
| proxy_user_id | varchar(50) FK nullable | 代拿人 ID |
| destination | varchar(255) nullable | 寄件目的地 |
| remark | varchar(255) nullable | 备注 |
| exception_reason | varchar(255) nullable | 异常原因 |
| created_at | datetime | 创建时间 |
| updated_at | datetime | 更新时间 |

### 4.3 proxy_orders 代拿订单表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | varchar(50) PK | 订单 ID |
| package_id | varchar(50) FK | 包裹 ID |
| publisher_id | varchar(50) FK | 发布人 |
| taker_id | varchar(50) FK nullable | 接单人 |
| delivery_address | varchar(255) | 送达地点 |
| expected_time | varchar(100) | 期望送达时间 |
| reward | varchar(100) | 酬金/感谢 |
| status | varchar(30) | OPEN/ACCEPTED/COMPLETED/CANCELLED |
| rating | int nullable | 评分 1-5 |
| comment | varchar(255) nullable | 评价 |
| created_at | datetime | 创建时间 |
| completed_at | datetime nullable | 完成时间 |

### 4.4 send_orders 寄件申请表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | varchar(50) PK | 寄件申请 ID |
| package_id | varchar(50) FK | 关联包裹 ID |
| sender_id | varchar(50) FK | 发件人 |
| receiver_name | varchar(50) | 收件人 |
| receiver_phone | varchar(20) | 收件人电话 |
| destination | varchar(255) | 收件地址 |
| status | varchar(30) | SENDING_REQUESTED/IN_TRANSIT/EXCEPTION |
| created_at | datetime | 创建时间 |

### 4.5 notices 通知表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | varchar(50) PK | 通知 ID |
| user_id | varchar(50) FK | 接收人 |
| type | varchar(30) | PICKUP/PROXY/SEND/EXCEPTION |
| title | varchar(100) | 标题 |
| content | varchar(500) | 内容 |
| read_flag | tinyint | 是否已读 |
| created_at | datetime | 创建时间 |

## 5. 状态机

### 5.1 包裹状态

| 状态 | 含义 | 可流转到 |
| --- | --- | --- |
| WAITING_INBOUND | 待入库 | WAITING_PICKUP, EXCEPTION |
| WAITING_PICKUP | 待取件 | PICKED_UP, PROXY_REQUESTED, EXCEPTION |
| PROXY_REQUESTED | 代拿待接单 | PROXY_ACCEPTED, WAITING_PICKUP, EXCEPTION |
| PROXY_ACCEPTED | 代拿中 | PICKED_UP, EXCEPTION |
| SENDING_REQUESTED | 待揽收 | IN_TRANSIT, EXCEPTION |
| IN_TRANSIT | 运输中 | WAITING_PICKUP, EXCEPTION |
| PICKED_UP | 已取件 | 终态 |
| EXCEPTION | 异常 | 管理员人工恢复 |

### 5.2 代拿订单状态

| 状态 | 含义 | 可流转到 |
| --- | --- | --- |
| OPEN | 待接单 | ACCEPTED, CANCELLED |
| ACCEPTED | 已接单 | COMPLETED, CANCELLED |
| COMPLETED | 已完成 | 终态 |
| CANCELLED | 已取消 | 终态 |

## 6. REST API 清单

统一响应结构：

```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```

错误码建议：

| code | 说明 |
| --- | --- |
| 0 | 成功 |
| 400 | 参数错误 |
| 401 | 未登录或 token 失效 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 409 | 状态冲突，例如重复取件或重复接单 |
| 500 | 服务端错误 |

### 6.1 认证

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | 登录，返回 token 和用户信息 | 公开 |
| GET | `/api/auth/me` | 获取当前用户 | 登录 |

`POST /api/auth/login` 请求：

```json
{
  "phone": "13800000001",
  "password": "123"
}
```

### 6.2 包裹

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/packages` | 包裹列表，支持状态/手机号/单号筛选 | admin/courier |
| GET | `/api/packages/my` | 当前用户包裹 | student |
| POST | `/api/packages/inbound` | 包裹入库并生成取件码 | admin/courier |
| POST | `/api/packages/verify-pickup` | 取件码核销 | admin |
| PATCH | `/api/packages/{id}/status` | 更新包裹状态 | admin/courier |
| POST | `/api/packages/{id}/exception` | 异常上报 | admin/courier |

`POST /api/packages/inbound` 请求：

```json
{
  "trackingNumber": "SF1425367890",
  "carrier": "顺丰速运",
  "recipientPhone": "13800000001",
  "recipientName": "王一恒",
  "shelfLocation": "A-01-05"
}
```

`POST /api/packages/verify-pickup` 请求：

```json
{
  "pickupCode": "610205"
}
```

### 6.3 寄件

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| POST | `/api/send-orders` | 创建寄件申请 | student |
| GET | `/api/send-orders/my` | 我的寄件申请 | student |
| GET | `/api/send-orders/pending` | 待揽收列表 | courier |
| POST | `/api/send-orders/{id}/collect` | 快递员确认揽收 | courier |

### 6.4 代拿

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| POST | `/api/proxy-orders` | 发布代拿需求 | student |
| GET | `/api/proxy-orders/hall` | 代拿任务大厅 | student/courier |
| GET | `/api/proxy-orders/my` | 我的代拿记录 | student/courier |
| POST | `/api/proxy-orders/{id}/accept` | 接单 | student/courier |
| POST | `/api/proxy-orders/{id}/complete` | 发布人确认完成并评价 | student |
| POST | `/api/proxy-orders/{id}/cancel` | 取消订单 | publisher/admin |

`POST /api/proxy-orders` 请求：

```json
{
  "packageId": "p3",
  "deliveryAddress": "生活区 6 号楼楼下",
  "expectedTime": "今天 18:30 前",
  "reward": "一杯奶茶"
}
```

### 6.5 用户与通知

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/users` | 用户列表 | admin |
| PATCH | `/api/users/{id}/role` | 修改角色 | admin |
| GET | `/api/notices/my` | 我的通知 | 登录 |
| POST | `/api/notices/{id}/read` | 标记已读 | 登录 |

### 6.6 数据看板

| 方法 | 路径 | 说明 | 权限 |
| --- | --- | --- | --- |
| GET | `/api/statistics/overview` | 今日入库、今日出库、待取件、异常数、代拿订单数 | admin |

## 7. 关键校验规则

- 快递单号唯一，不允许重复入库。
- 取件码在未取件包裹中必须唯一。
- 只有 `WAITING_PICKUP` 状态包裹可以发布代拿。
- 用户不能接自己的代拿订单。
- 已被接单的代拿订单不能重复接单。
- 只有代拿发布人可以确认完成和评价。
- 已取件包裹不能再次核销、代拿或异常上报。
- 手机号格式校验：`^1\d{10}$`，管理员账号可单独支持非手机号登录。

## 8. 联调约定

- 前端字段使用 camelCase，后端 JSON 也建议输出 camelCase。
- 时间字段使用 ISO 8601 字符串或 `yyyy-MM-dd HH:mm:ss`，前后端需统一。
- 分页接口建议统一参数：`page`, `pageSize`。
- 列表响应建议结构：

```json
{
  "items": [],
  "total": 100,
  "page": 1,
  "pageSize": 10
}
```

## 9. 验收标准

- 管理员可以完成包裹入库，学生端能查询到对应包裹和取件码。
- 管理员可以通过取件码核销，核销后包裹变为已取件。
- 学生可以提交寄件申请，快递员能看到并确认揽收。
- 学生可以发布代拿需求，其他用户或快递员可以接单。
- 发布人可以确认代拿完成并提交评分。
- 快递员可以上报异常，管理员能在列表中看到异常包裹。
- JWT 鉴权和角色权限生效，越权访问返回 403。
- 所有 P0/P1 功能均有接口、数据库记录和可验证状态流转。
