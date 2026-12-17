package cn.superiormc.ultimateshop.managers;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.database.DatabaseExecutor;
import cn.superiormc.ultimateshop.database.PlayerDataSnapshot.UseTimesSnapshot;
import cn.superiormc.ultimateshop.database.SQLDatabase;
import cn.superiormc.ultimateshop.listeners.BungeeCordSyncListener;
import cn.superiormc.ultimateshop.methods.ProductTradeStatus;
import cn.superiormc.ultimateshop.objects.buttons.ObjectItem;
import cn.superiormc.ultimateshop.objects.caches.ObjectUseTimesCache;
import cn.superiormc.ultimateshop.objects.caches.UseTimesStorageKey;
import cn.superiormc.ultimateshop.utils.CommandUtil;
import cn.superiormc.ultimateshop.utils.SchedulerUtil;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.BiFunction;
import java.util.function.Consumer;
import java.util.function.UnaryOperator;

public class BungeeCordManager extends AbstractManager {

    public static volatile BungeeCordManager bungeeCordManager;

    private final Map<UUID, UUID> inFlightTrades = new ConcurrentHashMap<>();

    private final Set<UUID> settling = ConcurrentHashMap.newKeySet();

    private final Set<UseTimesStorageKey> fetching = ConcurrentHashMap.newKeySet();

    private final Map<UseTimesStorageKey, Long> revisions = new ConcurrentHashMap<>();

    private SQLDatabase database;

    private SchedulerUtil reconcileTask;

    private volatile boolean stopped;

    private long revision;

    private BungeeCordSyncListener listener;

    private final String serverId;

    public BungeeCordManager() {
        String configuredId = ConfigManager.configManager.getString("bungeecord-sync.redis.server-id", "");
        this.serverId = configuredId == null || configuredId.isBlank()
                ? UUID.randomUUID().toString()
                : configuredId.trim();
        if (enableThis()) {
            bungeeCordManager = this;
            init();
        }
    }

    public String getServerId() {
        return serverId;
    }

    public void init() {
        if (DatabaseManager.databaseManager.database instanceof SQLDatabase sql && sql.supportsServerSync()) {
            database = sql;
            reconcileTask = SchedulerUtil.runTaskTimer(() -> refreshServerTimes(null), 60L, 600L);
        } else if (strictLimits()) {
            ErrorManager.errorManager.sendErrorMessage("§cError: bungeecord-sync.strict-server-limit requires "
                    + "database.enabled and a shared MySQL, MariaDB, PostgreSQL or H2 TCP database. Limited trades are blocked.");
        }
        Bukkit.getMessenger().registerOutgoingPluginChannel(UltimateShop.instance, "BungeeCord");
        listener = new BungeeCordSyncListener();
        Bukkit.getMessenger().registerIncomingPluginChannel(UltimateShop.instance, "BungeeCord", listener);
    }

    public void disable() {
        stopped = true;
        Bukkit.getMessenger().unregisterOutgoingPluginChannel(UltimateShop.instance, "BungeeCord");
        if (listener != null) {
            Bukkit.getMessenger().unregisterIncomingPluginChannel(UltimateShop.instance, "BungeeCord", listener);
            listener = null;
        }
        if (reconcileTask != null) {
            reconcileTask.cancel();
        }
        if (bungeeCordManager == this) {
            bungeeCordManager = null;
        }
    }

    public void handleSyncPayload(String payload) {
        if (!stopped && listener != null) {
            listener.handleSyncPayload(payload);
        }
    }

    public static boolean useSharedSQL() {
        return bungeeCordManager != null && bungeeCordManager.database != null;
    }

    public static boolean strictLimits() {
        return bungeeCordManager != null
                && ConfigManager.configManager.config.getBoolean("bungeecord-sync.strict-server-limit", true);
    }

    @Override
    public synchronized void onPluginReload() {
        stopped = true;
        inFlightTrades.keySet().forEach(this::cancelTrade);
    }

    @Override
    public void onPluginDisable() {
        onPluginReload();
    }

    public synchronized void cancelTrade(UUID playerId) {
        UUID reservation = inFlightTrades.remove(playerId);
        if (reservation != null) {
            releaseReservation(reservation);
        }
    }

    private void releaseReservation(UUID reservation) {
        DatabaseExecutor.executePlayerTask("Global-Server", () -> database.cancelServerTrade(reservation))
                .exceptionally(error -> {
                    ErrorManager.errorManager.sendErrorMessage("§cError: Could not cancel reservation " + reservation
                            + ": " + error.getMessage());
                    return null;
                });
    }

    public void startLimitedTrade(Player player, ObjectItem item, boolean buy, int count, int limit,
                                  boolean allowPartial, boolean displayMessage,
                                  BiFunction<Integer, UUID, ProductTradeStatus> execute,
                                  Consumer<ProductTradeStatus> callback) {
        UUID playerId = player.getUniqueId();
        UUID reservation = UUID.randomUUID();
        int increment = buy ? item.getBuyTimesIncrement() : item.getSellTimesIncrement();
        UseTimesStorageKey key = item.getUseTimesStorageKey();
        ObjectUseTimesCache cache = CacheManager.cacheManager.serverCache.getUseTimesCache(item);
        UseTimesSnapshot initial = cache.snapshot();
        CompletableFuture<Map.Entry<Integer, UseTimesSnapshot>> pending = null;
        long submitted;
        synchronized (this) {
            submitted = ++revision;
            if (!stopped && database != null && count > 0 && limit >= 0 && !settling.contains(playerId)
                    && inFlightTrades.putIfAbsent(playerId, reservation) == null) {
                pending = DatabaseExecutor.supplyPlayerTask("Global-Server", () -> database.reserveServerTrade(
                        reservation, key, initial, buy, count, increment, limit, allowPartial));
            }
        }
        if (pending == null) {
            if (displayMessage) {
                LanguageManager.languageManager.sendStringText(player, "error.stock-unavailable");
            }
            if (callback != null) {
                callback.accept(ProductTradeStatus.ERROR);
            }
            return;
        }
        pending.whenComplete((result, error) -> {
            if (stopped || !reservation.equals(inFlightTrades.get(playerId))) {
                return;
            }
            SchedulerUtil.runSync(player, () -> {
                synchronized (this) {
                    if (stopped || !inFlightTrades.remove(playerId, reservation)) {
                        return;
                    }
                    settling.add(playerId);
                }
                ProductTradeStatus status = ProductTradeStatus.ERROR;
                boolean uncertain = false;
                try {
                    if (error != null || result == null) {
                        if (error != null) {
                            ErrorManager.errorManager.sendErrorMessage("§cError: Cannot reserve " + key + ": " + error.getMessage());
                        }
                        if (displayMessage) {
                            LanguageManager.languageManager.sendStringText(player, "error.stock-unavailable");
                        }
                        return;
                    }
                    if (!player.isOnline()) {
                        return;
                    }
                    if (applyServerTimes(key, result.getValue(), submitted)) {
                        CommandUtil.refreshPrices();
                    }
                    if (result.getKey() == 0) {
                        if (displayMessage) {
                            LanguageManager.languageManager.sendStringText(player,
                                    buy ? "limit-reached-buy-server" : "limit-reached-sell-server",
                                    "item", item.getDisplayName(player),
                                    "times", String.valueOf(buy ? cache.getBuyUseTimes() : cache.getSellUseTimes()),
                                    "limit", String.valueOf(limit),
                                    "refresh", buy ? cache.getBuyRefreshTimeDisplayName(player) : cache.getSellRefreshTimeDisplayName(player),
                                    "next", buy ? cache.getBuyRefreshTimeNextName(player) : cache.getSellRefreshTimeNextName(player));
                        }
                        status = ProductTradeStatus.SERVER_MAX;
                        return;
                    }
                    // Never release capacity on an ambiguous failure after item/economy side effects.
                    uncertain = true;
                    status = execute.apply(result.getKey(), reservation);
                    uncertain = false;
                } catch (RuntimeException exception) {
                    ErrorManager.errorManager.sendErrorMessage("§cError: Trade " + reservation + " failed for " + key
                            + "; verify the reservation before releasing it: " + exception.getMessage());
                } finally {
                    if (!uncertain && status.getStatus() != ProductTradeStatus.Status.DONE
                            && (result == null || result.getKey() > 0)) {
                        releaseReservation(reservation);
                    }
                    settling.remove(playerId);
                    if (callback != null) {
                        callback.accept(status);
                    }
                }
            }, () -> {
                if (inFlightTrades.remove(playerId, reservation)) {
                    releaseReservation(reservation);
                }
            });
        });
    }

    public synchronized void updateServerTimes(UseTimesStorageKey key, UseTimesSnapshot before,
                                                UUID reservation, boolean buy, long increment,
                                                UnaryOperator<UseTimesSnapshot> change) {
        long submitted = ++revision;
        revisions.put(key, submitted);
        DatabaseExecutor.supplyPlayerTask("Global-Server", () ->
                database.updateServerTimes(key, before, reservation, buy, increment, change))
                .whenComplete((result, error) -> {
                    if (error != null) {
                        ErrorManager.errorManager.sendErrorMessage("§cError: Could not persist " + key + ": " + error.getMessage());
                    } else if (!stopped && result != null) {
                        SchedulerUtil.runSync(() -> {
                            if (stopped) {
                                return;
                            }
                            applyServerTimes(key, result, submitted);
                            JSONObject message = new JSONObject();
                            message.put("type", "SERVER_TIMES_CHANGED");
                            message.put("shop", key.shop());
                            message.put("product", key.product());
                            broadcast(message);
                        });
                    }
                });
    }

    public synchronized void refreshServerTimes(UseTimesStorageKey key) {
        if (database == null || stopped || CacheManager.cacheManager.serverCache.canNotModify()
                || key != null && !fetching.add(key)) {
            return;
        }
        long submitted = ++revision;
        DatabaseExecutor.supplyPlayerTask("Global-Server", () -> {
            if (key != null) {
                fetching.remove(key);
            }
            return database.readServerTimes(key);
        }).whenComplete((states, error) -> {
            if (error != null) {
                if (key != null) {
                    fetching.remove(key);
                }
                ErrorManager.errorManager.sendErrorMessage("§cError: Could not refresh Global-Server: " + error.getMessage());
            } else if (!stopped) {
                SchedulerUtil.runSync(() -> {
                    if (stopped) {
                        return;
                    }
                    boolean changed = false;
                    for (Map.Entry<UseTimesStorageKey, UseTimesSnapshot> entry : states.entrySet()) {
                        changed |= applyServerTimes(entry.getKey(), entry.getValue(), submitted);
                    }
                    if (changed) {
                        CommandUtil.refreshPrices();
                    }
                });
            }
        });
    }

    private boolean applyServerTimes(UseTimesStorageKey key, UseTimesSnapshot state, long submitted) {
        synchronized (CacheManager.cacheManager.serverCache) {
            if (revisions.merge(key, submitted, Math::max) > submitted) {
                return false;
            }
            return CacheManager.cacheManager.serverCache.applyServerTimes(key, state);
        }
    }

    public void sendUseTimesDelta(String shop, String product, boolean buy, long delta, int currentValue) {
        JSONObject json = new JSONObject();
        json.put("type", "USE_TIMES_DELTA");
        json.put("shop", shop);
        json.put("product", product);
        json.put("buy", buy);
        json.put("delta", delta);
        json.put("value", currentValue);
        broadcast(json);
    }

    public void sendUseTimesSet(String shop, String product, boolean buy, int value, boolean isReset) {
        JSONObject json = new JSONObject();
        json.put("type", "USE_TIMES_SET");
        json.put("shop", shop);
        json.put("product", product);
        json.put("buy", buy);
        json.put("value", value);
        json.put("reset", isReset);
        broadcast(json);
    }

    public void sendUseTimesLastTime(String shop, String product, boolean buy, String lastTime, String lastResetTime) {
        JSONObject json = new JSONObject();
        json.put("type", "USE_TIMES_LAST_TIME");
        json.put("shop", shop);
        json.put("product", product);
        json.put("buy", buy);
        json.put("lastTime", lastTime == null ? JSONObject.NULL : lastTime);
        json.put("lastResetTime", lastResetTime == null ? JSONObject.NULL : lastResetTime);
        broadcast(json);
    }

    public void sendUseTimesCooldown(String shop, String product, boolean buy, String cooldownTime) {
        JSONObject json = new JSONObject();
        json.put("type", "USE_TIMES_COOLDOWN");
        json.put("shop", shop);
        json.put("product", product);
        json.put("buy", buy);
        json.put("cooldownTime", cooldownTime == null ? JSONObject.NULL : cooldownTime);
        broadcast(json);
    }

    public void requestRandomPlaceholder(String id) {
        JSONObject json = new JSONObject();
        json.put("type", "RANDOM_PH_REQUEST");
        json.put("id", id);
        broadcast(json);
    }

    public void sendRandomPlaceholderToOtherServer(String id,
                                                   String nowValue,
                                                   String lastRefreshTime,
                                                   String lastResetTime) {
        JSONObject json = new JSONObject();
        json.put("type", "RANDOM_PH");
        json.put("id", id);
        json.put("nowValue", nowValue);
        json.put("lastRefreshTime", lastRefreshTime == null ? JSONObject.NULL : lastRefreshTime);
        json.put("lastResetTime", lastResetTime == null ? JSONObject.NULL : lastResetTime);
        broadcast(json);
    }

    public void sendCustomPlaceholderSet(String id, String storedValue) {
        JSONObject json = new JSONObject();
        json.put("type", "CUSTOM_PH_SET");
        json.put("id", id);
        json.put("value", storedValue);
        broadcast(json);
    }

    public void sendCustomPlaceholderDelta(String id, String delta) {
        JSONObject json = new JSONObject();
        json.put("type", "CUSTOM_PH_DELTA");
        json.put("id", id);
        json.put("delta", delta);
        broadcast(json);
    }

    private void broadcast(JSONObject json) {
        json.put("origin", serverId);
        json.put("idempotencyKey", UUID.randomUUID().toString());
        String payload = json.toString();
        if (!"RANDOM_PH_REQUEST".equals(json.optString("type"))) {
            CommandUtil.refreshPrices();
        }
        if (RedisSyncManager.redisSyncManager != null && RedisSyncManager.redisSyncManager.publish(payload)) {
            return;
        }
        sendPluginMessage(payload);
    }

    private void sendPluginMessage(String payload) {
        ByteArrayOutputStream outer = new ByteArrayOutputStream();
        DataOutputStream out = new DataOutputStream(outer);
        try {
            out.writeUTF("Forward");
            out.writeUTF("ALL");
            out.writeUTF("UltimateShop");
            ByteArrayOutputStream inner = new ByteArrayOutputStream();
            DataOutputStream msgOut = new DataOutputStream(inner);
            msgOut.writeUTF(payload);
            byte[] innerBytes = inner.toByteArray();
            out.writeShort(innerBytes.length);
            out.write(innerBytes);
            Bukkit.getServer().sendPluginMessage(UltimateShop.instance, "BungeeCord", outer.toByteArray());
        } catch (IOException exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Failed to send cross-server sync message: "
                    + exception.getMessage());
        }
    }

    public static boolean enableThis() {
        return !UltimateShop.freeVersion && ConfigManager.configManager.getBoolean("bungeecord-sync.enabled");
    }
}
