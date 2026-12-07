# 家政保洁后端：服务目录与费用试算

当前提供四个公开接口。服务和价格从 MySQL 读取；全部价格为毕业设计演示数据，币种为人民币。费用试算只读，不创建订单，不扣款。

## Windows 本机启动

双击 `start.cmd`。首次启动会在当前用户的 `%LOCALAPPDATA%\CleaningGraduationDemo\v1` 建立专用 MySQL 数据目录，之后直接复用。它使用空闲数据库端口、本地连接及每次启动生成的凭据；应用账号只有查询权限。不需要已有 MySQL 服务的密码。窗口出现 `Started CleaningApplication` 后，打开 `http://127.0.0.1:8080/api/v1/services/DAILY/pricing` 查看两个套餐。保持窗口打开，演示结束后按 Ctrl+C。

运行条件：本地安装 JDK 17、Python 3、MySQL Server 8（命令行能找到 `java`、`python`、`mysql` 和 `mysqld`）。如果 8080 被占用，先在 PowerShell 执行 `$env:SERVER_PORT='8081'`，从同一窗口运行 `./start.cmd`，浏览器和前端地址相应改为 8081。首次初始化可能需要几十秒。要从源码重新打包，在本目录执行 `mvn package`；编译好的应用在 `target/cleaning-backend-0.2.0.jar`。

若已有专用 MySQL 库，也可以跳过启动脚本：在一个新的空库中依次执行 `db/setup.sql` 和 `db/v2_quote_options.sql`（UTF-8）；已有 v1 库只执行后者，给应用账号授予该库的 SELECT 权限；设置 `DB_URL`（JDBC MySQL 连接地址）、`DB_USER`、`DB_PASSWORD` 后运行 `java -jar target/cleaning-backend-0.2.0.jar`。不要对已初始化的库重复执行建表脚本。

## 给 Gemini 的联调说明

0.2.0 的免费优先区域、备注、收费专项、完整请求与返回样例见[前端交接单](../doc/Gemini前端交接-优先区域与专项.md)。下文保留基础字段示例。`start.cmd` 重启后会给已有演示库自动增量建表。

本机默认地址 `http://127.0.0.1:8080`，允许来自 `http://localhost:5173`、`http://127.0.0.1:5173` 的开发请求。返回 JSON，无 `data` 外层。路径中的服务编码区分大小写：`DAILY` 日常、`DEEP` 深度、`MOVE_IN` 新房开荒。

| 请求 | 用途与返回 |
| --- | --- |
| `GET /api/v1/services` | 服务数组，每项有 `code`、`name`、`billingMode`、`description` |
| `GET /api/v1/services/{code}` | 单项服务，字段与列表一致 |
| `GET /api/v1/services/{code}/pricing` | 选择服务后调用。`TIME_PACKAGE` 用 `packages` 渲染套餐选择；`AREA` 用 `areaUnitPrice` 展示每平方米单价 |
| `POST /api/v1/services/{code}/quote` | 提交套餐编码或面积。请求头 `Content-Type: application/json`；显示服务端返回的数量、单位、单价与合计 |

日常保洁的价格规则响应示例：

```json
{"serviceCode":"DAILY","billingMode":"TIME_PACKAGE","currency":"CNY","areaUnitPrice":null,"packages":[{"code":"H3","hours":3,"price":120.00},{"code":"H4","hours":4,"price":156.00}]}
```

| 试算路径（POST） | JSON 请求体 | 默认演示结果 |
| --- | --- | --- |
| `/api/v1/services/DAILY/quote` | `{"packageCode":"H3"}` | 1 个 3 小时套餐，共 120.00 元 |
| `/api/v1/services/DEEP/quote` | `{"area":90}` | 90 × 6.50 = 585.00 元 |
| `/api/v1/services/MOVE_IN/quote` | `{"area":90}` | 90 × 9.00 = 810.00 元 |

深度保洁的基础响应字段：

```json
{"serviceCode":"DEEP","billingMode":"AREA","currency":"CNY","packageCode":null,"quantity":90,"unit":"平方米","unitPrice":6.50,"total":585.00}
```

价格字段是 JSON 数字（元）；前端展示时保留两位小数。面积是数字，大于 0 且不超过 1000 平方米，精度最多到 0.01 平方米。演示规则暂不设起步价；面积乘单价后四舍五入至分。日常保洁按整个套餐收费，切换服务时清除上一类输入，不发送旧字段或前端算出的总价。界面按钮可标作“试算费用”。

错误响应形如 `{"code":"INVALID_AREA","message":"请只填写面积：大于 0、不超过 1000 平方米，最多两位小数"}`。服务不存在为 404 `SERVICE_NOT_FOUND`；无效面积、缺套餐、套餐不存在、请求格式错误分别为 400 `INVALID_AREA`、`PACKAGE_REQUIRED`、`PACKAGE_NOT_FOUND`、`INVALID_BODY`。网络失败和服务器报错请单独处理，不能显示为 0 元。

## 复核结果

在本目录执行 `python check_catalog.py`。脚本用临时目录启动真实 MySQL 和打包后的 Spring Boot，不会修改日常演示库。它检查目录、规则、六种有效试算、十三种无效试算、本地 Vue 的跨域预检、数据库改价立即生效以及重启后价格保留。两周交付与具体结果见[后端工作记录](../doc/后端第1至2周.md)。
