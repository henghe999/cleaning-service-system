# 前端改动：免费优先区域、专项加做与报价明细

只改 `frontend/`，沿用服务详情页和现有的 `/pricing`、`/quote`。试算不会创建订单。开工前先查 `GET /api/v1/services/DEEP/pricing`：出现 `priorityRoomCodes` 和 `extras` 才是新版后端；没有这两个字段时提示更新后端，不要在页面里自行算价。

## 详情页怎样改

1. `ServiceDetailView.vue`、`FloorplanVisualizer.vue`：把 `selectedRooms: string[]` 改为可空的单个房间 ID。默认“无特别偏好”，移除全选、至少选一个、套餐默认勾多个房间的逻辑。点另一间替换，再点同一间可取消。用现有房间的 `id` 与 `pricing.priorityRoomCodes` 取交集；显示房名，传 ID，不传中文。切换户型后选中房间消失，清空区域及备注。
2. 文案为“优先区域（免费，可不选）”。选中后可填最多 120 字的要求，展示 `pricing.priorityInstruction`：日常在套餐时长内优先打扫；深度和开荒仍做全屋，交单前重点核对。不要把免费偏好写成加时或额外精洗。
3. `BookingPrototypeCard.vue`：另设“专项加做（自愿）”，默认全不选。逐项展示 `pricing.extras` 的 `name`、`description`、`unitPrice` 和 `unit`。用户明确勾选后才启用数量，初始 1，可选 1–9。`included:true` 显示“已包含”，不能加购，不发送。项目和价格来自当前服务的接口；切换服务时重置。
4. 扩展 `types/catalog.ts`、`api/catalogApi.ts` 中的请求类型、响应类型及校验。按下方示例提交。结果展示 `baseAmount`、`extraLines` 的名称 / 数量 / 单价 / 小计、`extrasAmount` 和 `total`；优先区域单列为“免费”。所有金额使用后端返回值。改变任何试算输入时清空或明确作废旧报价，丢弃迟到的旧响应。不要将新选项与旧总价拼在一起。

## 接口样例

`GET /api/v1/services/DEEP/pricing` 在原有字段外新增：

```json
{
  "priorityRoomCodes":["living","kitchen","bath","balcony","bed1","bed2","bed3","study"],
  "priorityInstruction":"全屋按清单完成，交单前核对所选区域",
  "extras":[
    {"code":"FRIDGE","name":"空冰箱内部清洁","description":"需提前清空；清洁内壁、隔板和抽屉。","unit":"台","unitPrice":30.00,"included":false},
    {"code":"MATTRESS","name":"床垫双面吸尘","description":"吸除一张床垫正反面及边缘的灰尘。","unit":"张","unitPrice":25.00,"included":false},
    {"code":"OVEN","name":"空烤箱内胆清洁","description":"清洁内胆、烤架和接渣盘，不拆机器。","unit":"台","unitPrice":35.00,"included":false}
  ]
}
```

`POST /api/v1/services/DEEP/quote`，JSON 请求体：

```json
{"area":90,"priorityRoom":"kitchen","priorityNote":"请留意灶台","extras":[{"code":"FRIDGE","quantity":1}]}
```

日常保洁用 `"packageCode":"H3"` **替换** `area`。无特别偏好就省略 `priorityRoom` 和 `priorityNote`；无加项可省略 `extras` 或传 `[]`。请勿发送价格、中文房名或房间数组。

上例响应：

```json
{"serviceCode":"DEEP","billingMode":"AREA","currency":"CNY","packageCode":null,"quantity":90,"unit":"平方米","unitPrice":6.50,"total":615.00,"priorityRoom":"kitchen","priorityNote":"请留意灶台","priorityInstruction":"全屋按清单完成，交单前核对所选区域","baseAmount":585.00,"extraLines":[{"code":"FRIDGE","name":"空冰箱内部清洁","unit":"台","quantity":1,"unitPrice":30.00,"subtotal":30.00}],"extrasAmount":30.00}
```

错误为 HTTP 400，显示后端 `message`。区域、备注错误为 `INVALID_PRIORITY_ROOM`、`INVALID_PRIORITY_NOTE`；无效专项或数量为 `INVALID_EXTRA`，重复或已含为 `DUPLICATE_EXTRA`、`EXTRA_INCLUDED`，字段或类型错误为 `INVALID_BODY`。

## 联调验收

- 90 平方米深度：不选 → 585；选厨房、填备注 → 585；另加一台冰箱 → 615；取消冰箱 → 585。
- 日常 H3：只选卫浴 → 120；加两张床垫及一台烤箱 → 205。结果仍是 3 小时基础套餐，加项单列。
- 初次打开以及切换服务都不默认勾选收费项。改了已报价的表单，无论请求先后，旧的费用不再被显示为有效。
- 旧前端只传面积或套餐仍可试算。新界面需验证手机尺寸下能取消优先区域、看清加项价格和总价；禁止显示订单已创建或模拟付款成功。
