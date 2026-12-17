# 🌐Multi Server Sync - Premium

This feature syncs **server-wide limits, global buy/sell counts, global dynamic prices**, and **global random/custom placeholders** across multiple servers.

* **No overselling**: If two players on different servers try to buy the last globally limited item at the same time, only one succeeds.
* **Live price updates**: After a trade changes a global counter, other servers refresh open shop menus automatically. Even if a notification is missed, each server reconciles counts with the database roughly every 30 seconds.

## Requirements

Before enabling sync, make sure:

1. **Same plugin version**: Upgrade UltimateShop on all backend servers together.
2. **Matching shop configs**: Keep product IDs, shared counter groups, limits, increments, and reset rules the same on every server.
3. **One shared database**: Connect every server to the same **MySQL, MariaDB, PostgreSQL, or H2 TCP** database.
   * ⚠️ Local SQLite and embedded H2 **cannot** be used for cross-server sync because servers cannot share each other's local files.

## Quick Setup

### 1. Configure your proxy

Velocity supports BungeeCord's plugin messaging channel, so it works as well.

* Backend `spigot.yml`: set `bungeecord` to `true`.
* Proxy `config.yml`: set `ip_forward` to `true` (on Velocity, enable its own player forwarding).

### 2. Connect every server to the same database

Enable `database` in each server's `config.yml` and point them to the same database:

```yaml
database:
  enabled: true
  jdbc-url: "jdbc:mysql://localhost:3306/ultimateshop?useSSL=false&autoReconnect=true"
  properties:
    user: root
    password: 123456
```

### 3. Enable sync (pick one primary server)

Enable `bungeecord-sync` in each server's `config.yml`:

```yaml
bungeecord-sync:
  enabled: true
  save-server-cache: true   # true on ONLY ONE primary server; false on all others
  strict-server-limit: true # true on every server
```

* **Pick 1 primary server**: Set `save-server-cache: true` on **only one** server and `false` on every other server. The primary server saves global placeholders and rolls global random placeholders (except `ONCE` mode).
  * You will not lose trades: every backend still writes its own committed trade counts directly to the database. Setting `false` on other servers only stops them from overwriting global placeholders.
  * If the primary server is offline or misconfigured, other servers will ask it every 5 seconds for missing/expired random placeholders and display an empty string until a value arrives.
* **Keep oversell protection enabled**: `strict-server-limit` defaults to `true` in new configs. If you are upgrading from an older config, check whether it was set to `false` and change it to `true`.

## Optional: Use Redis for Notifications

By default, UltimateShop sends notifications through BungeeCord plugin messages. However, proxy messaging requires **at least one online player on a server** to send or receive messages, so empty servers will miss them.

If you want **empty servers to stay notified**, enable Redis on every server:

```yaml
bungeecord-sync:
  redis:
    enabled: true
    uri: "" # Optional full Redis URI; leave blank to use the fields below
    host: "localhost"
    port: 6379
    username: ""
    password: ""
    database: 0
    ssl: false
    timeout-ms: 3000
    channel: "ultimateshop:sync" # Must match on every server
    server-id: "" # Leave blank for an auto-generated ID, or give each server a unique name
    auto-download: true
```

* **Redis only carries notifications**: Actual limits and trade counts still live in your shared SQL database. If Redis is misconfigured or disconnects, UltimateShop falls back to BungeeCord notifications automatically and re-syncs counts from SQL once Redis reconnects.
* **Offline servers**: On first startup with Redis enabled, UltimateShop downloads any missing jars from Maven Central into `plugins/UltimateShop/libs/`. If your server has no internet access, place these 5 files there manually and set `auto-download: false`:
  * `jedis-5.0.2.jar`
  * `commons-pool2-2.11.1.jar`
  * `json-20231013.jar`
  * `gson-2.10.1.jar`
  * `slf4j-api-1.7.36.jar`

## FAQ & Troubleshooting

* **Why does a player see `error.stock-unavailable` ("Global stock is unavailable")?**  
  Before taking money or giving items for a server-limited product, the plugin reserves a slot in the shared database. If the database is unreachable, not a shared SQL database, or the player still has another limited trade finishing (for example, rapid clicking), the trade is blocked to prevent overselling.
* **What if two players click buy at the exact same millisecond?**  
  They may both get the same quoted price, but **the global limit will never be exceeded**—each player still has to reserve their own slot in SQL. Once committed, open shop menus on other servers refresh to the new price.
* **What should I do after a server crash?**  
  If rows remain in `ultimateshop_reservations`, a trade was interrupted mid-flight. **Do not wipe the whole table.** Check whether payment, delivery, and the committed count actually happened for each row before removing it.
* **Player data looks outdated right after switching servers**  
  Personal limits and favourites are saved on quit and loaded on join. If players transfer very quickly and see stale data, try increasing `cache.load-delay` in `config.yml`.
* **For developers**  
  For trades with strict server-wide limits, use the callback overloads of `BuyProductMethod.startBuy`, `SellProductMethod.startSell`, or `ShopHelper.sellAll` (synchronous calls return `ERROR` because they cannot wait for a reservation). For synchronous read-only previews, use `BuyProductMethod.checkBuy` / `SellProductMethod.checkSell`. See the [Developer Guide](../develop/develop-guide.md).
