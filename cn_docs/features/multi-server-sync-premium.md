# 🌐多服务器同步 - 付费版

开启后，可以把多台子服的**全服限购、全服买卖次数、全服动态价格**以及**全服随机/自定义占位符**同步起来。

* **不会超卖**：两个服的玩家同时抢最后 1 个全服限购商品，只有一个能买到。
* **价格跟着变**：一边买完涨跌后，其他服正在看商店的玩家界面也会跟着刷新。即使偶尔漏收通知，插件也会每隔约 30 秒自动和数据库对一次账。

## 准备条件

在开始配置前，请先确认下面三件事：

1. **版本一致**：所有子服的 UltimateShop 一起升级到相同版本。
2. **配置一致**：所有子服的商品 ID、共享次数分组、限购数量、每次增加的次数和重置时间规则保持一致。
3. **共享数据库**：准备一个所有子服都能连上的 **MySQL、MariaDB、PostgreSQL 或 H2 TCP** 数据库。
   * ⚠️ 本地 SQLite 或单机文件版 H2 **不能**用于跨服同步（子服之间互相看不到对方本地文件）。

## 快速配置

### 1. 配好代理端

Velocity 兼容 BungeeCord 的插件消息功能，同样可以使用。

* 子服 `spigot.yml`：将 `bungeecord` 设为 `true`。
* 代理端 `config.yml`：将 `ip_forward` 设为 `true`（Velocity 按自身玩家信息转发方式开启即可）。

### 2. 连接同一个数据库

在所有子服的 `config.yml` 中开启数据库，并填好相同的连接信息：

```yaml
database:
  enabled: true
  jdbc-url: "jdbc:mysql://localhost:3306/ultimateshop?useSSL=false&autoReconnect=true"
  properties:
    user: root
    password: 123456
```

### 3. 开启同步（注意区分主服和从服）

在所有子服的 `config.yml` 中打开同步开关：

```yaml
bungeecord-sync:
  enabled: true
  save-server-cache: true   # 只有 1 台主服设为 true，其他服都设为 false
  strict-server-limit: true # 所有子服都设为 true
```

* **选 1 台“主服”**：只在这台服上把 `save-server-cache` 设为 `true`，**其余所有子服都设为 `false`**。主服负责保存全服变量，以及定时刷新全服随机变量（`ONCE` 模式除外）。
  * 不用担心丢数据：每台子服自己的交易次数都会直接写进数据库，从服设为 `false` 只是为了避免多台服互相覆盖全服变量。
  * 如果主服没开或忘了设成 `true`，从服在缺少/过期时会每隔 5 秒向主服问一次，拿到前该随机变量会先显示为空。
* **开启防超卖**：新配置中 `strict-server-limit` 默认就是 `true`。如果是从旧版本升级上来的，请检查是否曾手动写过 `false`，有的话改成 `true`。

## 可选：开启 Redis

默认情况下，插件通过 BungeeCord 自带的消息通道在子服之间传通知。但代理通道有个限制：**子服里必须至少有 1 个在线玩家才能收发消息**，空服期间会收不到通知。

如果你希望**空服也能正常收发通知**，可以在所有子服开启 Redis：

```yaml
bungeecord-sync:
  redis:
    enabled: true
    uri: "" # 可直接填完整 Redis URI；留空则使用下面的分项配置
    host: "localhost"
    port: 6379
    username: ""
    password: ""
    database: 0
    ssl: false
    timeout-ms: 3000
    channel: "ultimateshop:sync" # 所有子服必须填同一个频道名
    server-id: "" # 留空会自动生成不重复 ID，也可每服自己起一个不重名的名字
    auto-download: true
```

* **Redis 只负责发通知**：真正的限购和买卖次数依然存在数据库里。如果 Redis 填错了或突然断线，插件会自动退回用 BungeeCord 发通知；等 Redis 恢复连接后，会自动和数据库重新对一次账。
* **离线 / 无外网环境**：首次开启 Redis 时，插件会自动从 Maven Central 下载缺少的依赖到 `plugins/UltimateShop/libs/`。如果你的服务器连不上外网，请提前把下面 5 个文件放进去，并把 `auto-download` 设为 `false`：
  * `jedis-5.0.2.jar`
  * `commons-pool2-2.11.1.jar`
  * `json-20231013.jar`
  * `gson-2.10.1.jar`
  * `slf4j-api-1.7.36.jar`

## 常见问题

* **为什么提示“暂时无法确认全服库存”（`error.stock-unavailable`）？**  
  有全服限购的商品在扣钱或给物品前，会先去数据库“占一个名额”。如果此时数据库连不上、没连共享数据库，或者玩家上一笔限购交易还没处理完（例如连点），插件会先拒绝本次交易以防止超卖。
* **两个人同一瞬间点购买，价格会不一样吗？**  
  同一毫秒下单的两人可能会按同一次看到的报价成交，但**限购名额绝不会超卖**，每个人都会单独去数据库抢名额。成交后，其他服开着的商店界面会立刻刷新成新价格。
* **服务器突然崩溃后怎么办？**  
  如果数据库里的 `ultimateshop_reservations` 表还残留着记录，说明崩溃时刚好有交易卡在半路。**千万不要直接清空整张表**，请先核对那笔交易到底有没有扣钱、发物品和记次数，再手动处理对应记录。
* **玩家切服太快，个人数据没同步过来？**  
  个人限购和收藏夹是在退服时写入数据库、进服时读取的。如果切服后偶尔读到旧数据，可以把 `config.yml` 里的 `cache.load-delay` 适当调大一点。
* **插件开发者注意**  
  调用严格全服限购商品的交易时，请使用带回调的 `BuyProductMethod.startBuy`、`SellProductMethod.startSell` 或 `ShopHelper.sellAll`（同步版本无法等待数据库占名额，会直接返回 `ERROR`）。如果只是想只读检查能否交易，请用 `BuyProductMethod.checkBuy` / `SellProductMethod.checkSell`。详情见[开发者指南](../develop/develop-guide.md)。
