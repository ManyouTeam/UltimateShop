package cn.superiormc.ultimateshop.listeners;

import cn.superiormc.ultimateshop.api.ShopHelper;
import cn.superiormc.ultimateshop.database.PlayerDataSnapshot.RandomPlaceholderSnapshot;
import cn.superiormc.ultimateshop.managers.BungeeCordManager;
import cn.superiormc.ultimateshop.managers.CacheManager;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.ErrorManager;
import cn.superiormc.ultimateshop.objects.ObjectShop;
import cn.superiormc.ultimateshop.objects.buttons.ObjectItem;
import cn.superiormc.ultimateshop.objects.caches.ObjectRandomPlaceholderCache;
import cn.superiormc.ultimateshop.objects.caches.ObjectUseTimesCache;
import cn.superiormc.ultimateshop.objects.caches.UseTimesStorageKey;
import cn.superiormc.ultimateshop.objects.items.subobjects.ObjectCustomPlaceholder;
import cn.superiormc.ultimateshop.objects.items.subobjects.ObjectRandomPlaceholder;
import cn.superiormc.ultimateshop.utils.CommandUtil;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import org.bukkit.entity.Player;
import org.bukkit.plugin.messaging.PluginMessageListener;
import org.jetbrains.annotations.NotNull;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashSet;
import java.util.Set;

public class BungeeCordSyncListener implements PluginMessageListener {

    private final Set<String> received = new LinkedHashSet<>();

    @Override
    public void onPluginMessageReceived(@NotNull String channel, @NotNull Player player, byte[] message) {
        if (!channel.equals("BungeeCord")) {
            return;
        }
        DataInputStream in = new DataInputStream(new ByteArrayInputStream(message));
        try {
            String subChannel = in.readUTF();
            if (!subChannel.equals("UltimateShop")) {
                return;
            }
            int len = in.readUnsignedShort();
            if (len != in.available()) {
                ErrorManager.errorManager.sendErrorMessage("§cError: Invalid UltimateShop sync packet size. Ignoring packet.");
                return;
            }
            byte[] msgBytes = new byte[len];
            in.readFully(msgBytes);
            DataInputStream msgIn = new DataInputStream(new ByteArrayInputStream(msgBytes));
            String payload = msgIn.readUTF();
            handleSyncPayload(payload);
        } catch (IOException exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Failed to read cross-server sync message: "
                    + exception.getMessage());
        }
    }

    public void handleSyncPayload(String payload) {
        if (payload == null || payload.isEmpty() || CacheManager.cacheManager == null
                || CacheManager.cacheManager.serverCache == null) {
            return;
        }
        JSONObject json;
        try {
            json = new JSONObject(payload);
        } catch (JSONException exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Invalid cross-server sync payload: "
                    + exception.getMessage());
            return;
        }
        String origin = json.optString("origin", "");
        if (BungeeCordManager.bungeeCordManager != null
                && BungeeCordManager.bungeeCordManager.getServerId().equals(origin)) {
            return;
        }
        String messageId = json.optString("idempotencyKey", "");
        synchronized (received) {
            if (!messageId.isEmpty() && !received.add(messageId)) {
                return;
            }
            if (received.size() > 4096) {
                received.remove(received.iterator().next());
            }
        }
        String type = json.optString("type", "");
        if ("SERVER_TIMES_CHANGED".equals(type)) {
            String shop = json.optString("shop", "");
            String product = json.optString("product", "");
            if (BungeeCordManager.useSharedSQL() && resolveItem(shop, product) != null) {
                BungeeCordManager.bungeeCordManager.refreshServerTimes(new UseTimesStorageKey(shop, product));
            }
            return;
        }
        switch (type) {
            case "RANDOM_PH_REQUEST":
                if (ConfigManager.configManager.getBoolean("bungeecord-sync.save-server-cache")) {
                    sendRandomPlaceholder(json.optString("id", ""));
                }
                return;
            case "RANDOM_PH":
                handleRandomPlaceholder(json);
                break;
            case "CUSTOM_PH_SET":
                handleCustomPlaceholderSet(json);
                break;
            case "CUSTOM_PH_DELTA":
                handleCustomPlaceholderDelta(json);
                break;
            case "USE_TIMES_DELTA":
            case "USE_TIMES_SET":
            case "USE_TIMES_LAST_TIME":
            case "USE_TIMES_COOLDOWN":
                if (BungeeCordManager.useSharedSQL()) {
                    return;
                }
                handleUseTimes(type, json);
                break;
            default:
                return;
        }
        CommandUtil.refreshPrices();
    }

    private void sendRandomPlaceholder(String id) {
        ObjectRandomPlaceholder placeholder = ConfigManager.configManager.getRandomPlaceholder(id);
        if (placeholder == null || placeholder.isPerPlayer() || "ONCE".equals(placeholder.getMode())) {
            return;
        }
        ObjectRandomPlaceholderCache cache = CacheManager.cacheManager.serverCache.getRandomPlaceholderCache(placeholder);
        if (cache != null) {
            cache.setRefreshTime(true);
            RandomPlaceholderSnapshot state = cache.snapshot();
            if (state != null && BungeeCordManager.bungeeCordManager != null) {
                BungeeCordManager.bungeeCordManager.sendRandomPlaceholderToOtherServer(id,
                        state.nowValue(), state.refreshDoneTime(), state.lastResetTime());
            }
        }
    }

    private void handleRandomPlaceholder(JSONObject json) {
        ObjectRandomPlaceholder placeholder = ConfigManager.configManager.getRandomPlaceholder(json.optString("id", ""));
        if (placeholder == null || placeholder.isPerPlayer()) {
            return;
        }
        String nowValue = json.optString("nowValue", null);
        String refreshDoneTime = nullableString(json, "lastRefreshTime");
        String lastResetTime = nullableString(json, "lastResetTime");
        if (nowValue == null) {
            return;
        }
        try {
            CacheManager.cacheManager.serverCache.setRandomPlaceholderCache(
                    placeholder,
                    refreshDoneTime == null ? "null" : refreshDoneTime,
                    lastResetTime,
                    CommonUtil.translateString(nowValue));
        } catch (DateTimeParseException exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Invalid sync time for random placeholder "
                    + placeholder.getID() + ". Keeping the previous value.");
        }
    }

    private void handleCustomPlaceholderSet(JSONObject json) {
        String id = json.optString("id", "");
        String value = nullableString(json, "value");
        if (id.isEmpty() || value == null) {
            return;
        }
        ObjectCustomPlaceholder placeholder = ConfigManager.configManager.getCustomPlaceholder(id);
        if (placeholder == null || placeholder.isPerPlayer()) {
            return;
        }
        CacheManager.cacheManager.serverCache.setCustomPlaceholderCache(id, value);
    }

    private void handleCustomPlaceholderDelta(JSONObject json) {
        String id = json.optString("id", "");
        String deltaRaw = nullableString(json, "delta");
        if (id.isEmpty() || deltaRaw == null) {
            return;
        }
        ObjectCustomPlaceholder placeholder = ConfigManager.configManager.getCustomPlaceholder(id);
        if (placeholder == null || placeholder.isPerPlayer()) {
            return;
        }
        try {
            CacheManager.cacheManager.serverCache.addCustomPlaceholderValue(placeholder, new BigDecimal(deltaRaw), true);
        } catch (NumberFormatException exception) {
            ErrorManager.errorManager.sendErrorMessage("§cError: Invalid custom placeholder sync delta: " + deltaRaw);
        }
    }

    private void handleUseTimes(String type, JSONObject json) {
        String shopId = json.optString("shop", "");
        String productId = json.optString("product", "");
        ObjectItem item = resolveItem(shopId, productId);
        if (item == null) {
            return;
        }
        ObjectUseTimesCache useTimesCache = CacheManager.cacheManager.serverCache.getUseTimesCache(item);
        boolean buy = json.optBoolean("buy", true);
        switch (type) {
            case "USE_TIMES_DELTA":
                long delta = json.optLong("delta", 0L);
                if (delta != 0L) {
                    if (buy) {
                        useTimesCache.addBuyUseTimes(delta, true);
                    } else {
                        useTimesCache.addSellUseTimes(delta, true);
                    }
                }
                break;
            case "USE_TIMES_SET":
                int value = json.optInt("value", 0);
                boolean isReset = json.optBoolean("reset", false);
                if (buy) {
                    useTimesCache.setBuyUseTimes(value, true, isReset);
                } else {
                    useTimesCache.setSellUseTimes(value, true, isReset);
                }
                break;
            case "USE_TIMES_LAST_TIME":
                LocalDateTime lastTime = parseNullableTime(json, "lastTime");
                LocalDateTime lastResetTime = parseNullableTime(json, "lastResetTime");
                useTimesCache.setLastTime(buy, lastTime, lastResetTime);
                break;
            case "USE_TIMES_COOLDOWN":
                LocalDateTime cooldownTime = parseNullableTime(json, "cooldownTime");
                useTimesCache.setCooldownTime(buy, cooldownTime);
                break;
            default:
                break;
        }
    }

    private ObjectItem resolveItem(String shopId, String productId) {
        if (UseTimesStorageKey.SHARED_SHOP_ID.equals(shopId)) {
            return ShopHelper.getUseTimesGroupLinkedProduct(productId);
        }
        ObjectShop shop = ConfigManager.configManager.getShop(shopId);
        if (shop == null) {
            return null;
        }
        return shop.getProduct(productId);
    }

    private String nullableString(JSONObject json, String key) {
        if (!json.has(key) || json.isNull(key)) {
            return null;
        }
        String value = json.optString(key, null);
        return "null".equals(value) ? null : value;
    }

    private LocalDateTime parseNullableTime(JSONObject json, String key) {
        String value = nullableString(json, key);
        return value == null ? null : CommonUtil.stringToTime(value);
    }
}
