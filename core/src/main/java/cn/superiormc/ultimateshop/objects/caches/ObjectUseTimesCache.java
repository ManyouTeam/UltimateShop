package cn.superiormc.ultimateshop.objects.caches;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.database.PlayerDataSnapshot.UseTimesSnapshot;
import cn.superiormc.ultimateshop.managers.BungeeCordManager;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.ErrorManager;
import cn.superiormc.ultimateshop.objects.buttons.ObjectItem;
import cn.superiormc.ultimateshop.objects.items.subobjects.ObjectRandomPlaceholder;
import cn.superiormc.ultimateshop.utils.CommandUtil;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.TextUtil;
import org.bukkit.entity.Player;
import org.jspecify.annotations.NonNull;

import java.time.DateTimeException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.UUID;

public class ObjectUseTimesCache {

    private static final int NEVER_REFRESH_YEAR = 2999;

    private final ObjectCache cache;

    private final UseTimesState buy = new UseTimesState();

    private final UseTimesState sell = new UseTimesState();

    private ObjectItem product;

    public ObjectUseTimesCache(ObjectCache cache) {
        this.cache = cache;
    }

    public ObjectUseTimesCache(ObjectCache cache,
                               int buyUseTimes,
                               int totalBuyUseTimes,
                               int sellUseTimes,
                               int totalSellUseTimes,
                               String lastBuyTime,
                               String lastSellTime,
                               String lastResetBuyTime,
                               String lastResetSellTime,
                               String cooldownBuyTime,
                               String cooldownSellTime,
                               ObjectItem product) {
        this(cache);
        loadState(buy, buyUseTimes, totalBuyUseTimes, lastBuyTime, lastResetBuyTime, cooldownBuyTime);
        loadState(sell, sellUseTimes, totalSellUseTimes, lastSellTime, lastResetSellTime, cooldownSellTime);
        this.product = product;
        if (product != null) {
            refreshTimes();
        }
    }

    private void loadState(UseTimesState state,
                           int useTimes,
                           int totalUseTimes,
                           String lastTime,
                           String lastResetTime,
                           String cooldownTime) {
        state.useTimes = useTimes;
        state.totalUseTimes = totalUseTimes;
        state.lastTime = parseTime(lastTime);
        state.lastResetTime = parseTime(lastResetTime);
        state.cooldownTime = parseTime(cooldownTime);
    }

    private LocalDateTime parseTime(String value) {
        return value == null ? null : CommonUtil.stringToTime(value);
    }

    public synchronized void bindProduct(ObjectItem product) {
        if (this.product != null || product == null) {
            return;
        }
        this.product = product;
        refreshTimes();
    }

    public synchronized ObjectItem getProduct() {
        return product;
    }

    public synchronized void refreshTimes() {
        refresh(Direction.BUY);
        refresh(Direction.SELL);
        initResetTask(Direction.BUY, null);
        initResetTask(Direction.SELL, null);
    }

    private void initResetTask(Direction direction, LocalDateTime refreshTime) {
        if (product == null || cache.canNotModify()
                || !ConfigManager.configManager.getBoolean("use-times.auto-reset-mode")) {
            return;
        }

        LocalDateTime target = refreshTime == null ? getRefreshTime(direction, false) : refreshTime;
        if (isNever(target)) {
            unregisterResetTask(direction);
            return;
        }

        if (direction == Direction.BUY) {
            ResetTaskPool.registerBuy(this, target);
        } else {
            ResetTaskPool.registerSell(this, target);
        }
    }

    private void unregisterResetTask(Direction direction) {
        if (direction == Direction.BUY) {
            ResetTaskPool.unregisterBuy(this);
        } else {
            ResetTaskPool.unregisterSell(this);
        }
    }

    public synchronized void cancelResetTime() {
        unregisterResetTask(Direction.BUY);
        unregisterResetTask(Direction.SELL);
    }

    public synchronized int getBuyUseTimes() {
        return buy.useTimes;
    }

    public synchronized int getTotalBuyUseTimes() {
        return UltimateShop.freeVersion ? 0 : buy.totalUseTimes;
    }

    public synchronized int getSellUseTimes() {
        return sell.useTimes;
    }

    public synchronized int getTotalSellUseTimes() {
        return UltimateShop.freeVersion ? 0 : sell.totalUseTimes;
    }

    public synchronized void addBuyUseTimes(long increment) {
        addBuyUseTimes(increment, false);
    }

    public synchronized void addBuyUseTimes(long increment, boolean notUseBungee) {
        addUseTimes(Direction.BUY, increment, notUseBungee);
    }

    public synchronized void addSellUseTimes(long increment) {
        addSellUseTimes(increment, false);
    }

    public synchronized void addSellUseTimes(long increment, boolean notUseBungee) {
        addUseTimes(Direction.SELL, increment, notUseBungee);
    }

    public synchronized boolean applyServerSnapshot(UseTimesSnapshot value) {
        if (!cache.isServer() || snapshot().equals(value)) {
            return false;
        }
        loadState(buy, value.buyUseTimes(), value.totalBuyUseTimes(), value.lastBuyTime(),
                value.lastResetBuyTime(), value.cooldownBuyTime());
        loadState(sell, value.sellUseTimes(), value.totalSellUseTimes(), value.lastSellTime(),
                value.lastResetSellTime(), value.cooldownSellTime());
        if (product != null) {
            initResetTask(Direction.BUY, null);
            initResetTask(Direction.SELL, null);
        }
        return true;
    }

    public synchronized void recordServerTrade(boolean buying, long increment, UUID reservation) {
        Direction direction = buying ? Direction.BUY : Direction.SELL;
        boolean sql = cache.isServer() && BungeeCordManager.useSharedSQL();
        UseTimesSnapshot before = sql ? snapshot() : null;
        addUseTimes(direction, increment, sql);
        setLastTime(direction, CommonUtil.getNowTime(), sql, true);
        initResetTask(direction, ensureCooldownTime(direction, sql));
        if (sql) {
            saveServerChange(direction, before, increment, false, true, reservation);
        }
    }

    private void saveServerChange(Direction direction, UseTimesSnapshot before, Long increment,
                                  boolean reset, boolean trade, UUID reservation) {
        boolean buying = direction == Direction.BUY;
        UseTimesState state = state(direction);
        int value = state.useTimes;
        int maximum = getMaxTimes(direction);
        boolean capTotal = ConfigManager.configManager.getBoolean("use-times.max-value-for-total-only");
        String last = formatTime(state.lastTime);
        String lastReset = formatTime(state.lastResetTime);
        String cooldown = formatTime(state.cooldownTime);
        BungeeCordManager.bungeeCordManager.updateServerTimes(product.getUseTimesStorageKey(), before,
                reservation, buying, increment == null ? 0 : increment, current -> {
                    int count = buying ? current.buyUseTimes() : current.sellUseTimes();
                    int total = buying ? current.totalBuyUseTimes() : current.totalSellUseTimes();
                    String previousReset = buying ? current.lastResetBuyTime() : current.lastResetSellTime();
                    String previousLast = buying ? current.lastBuyTime() : current.lastSellTime();
                    String previousCooldown = buying ? current.cooldownBuyTime() : current.cooldownSellTime();
                    if (reset && (!Objects.equals(previousReset, buying ? before.lastResetBuyTime() : before.lastResetSellTime())
                            || !Objects.equals(previousLast, buying ? before.lastBuyTime() : before.lastSellTime())
                            || !Objects.equals(previousCooldown, buying ? before.cooldownBuyTime() : before.cooldownSellTime()))) {
                        return current;
                    }
                    int updated = increment == null ? value : addWithoutOverflow(count, increment);
                    if (!reset) {
                        total = addWithoutOverflow(total, increment == null ? (long) value - count : increment);
                        if (maximum >= 0 && capTotal) {
                            total = Math.min(total, maximum);
                        }
                    }
                    if (maximum >= 0 && reservation == null) {
                        updated = Math.min(updated, maximum);
                        if (increment != null && increment >= 0) {
                            updated = Math.max(count, updated);
                        }
                    }
                    String nextLast = reset || trade ? last : previousLast;
                    String nextReset = reset ? lastReset : previousReset;
                    String nextCooldown = reset ? null : previousCooldown == null ? cooldown : previousCooldown;
                    if (buying) {
                        return new UseTimesSnapshot(updated, total, current.sellUseTimes(), current.totalSellUseTimes(),
                                nextLast, current.lastSellTime(), nextReset, current.lastResetSellTime(),
                                nextCooldown, current.cooldownSellTime());
                    }
                    return new UseTimesSnapshot(current.buyUseTimes(), current.totalBuyUseTimes(), updated, total,
                            current.lastBuyTime(), nextLast, current.lastResetBuyTime(), nextReset,
                            current.cooldownBuyTime(), nextCooldown);
                });
    }

    private void addUseTimes(Direction direction, long increment, boolean notUseBungee) {
        UseTimesState state = state(direction);
        boolean sql = !notUseBungee && cache.isServer() && BungeeCordManager.useSharedSQL();
        UseTimesSnapshot before = sql ? snapshot() : null;
        int requestedValue = addWithoutOverflow(state.useTimes, increment);
        if (product == null) {
            state.useTimes = requestedValue;
            return;
        }
        int maxTimes = getMaxTimes(direction);
        state.totalUseTimes = addWithoutOverflow(state.totalUseTimes, increment);
        if (!UltimateShop.freeVersion
                && ConfigManager.configManager.getBoolean("use-times.max-value-for-total-only")
                && maxTimes >= 0) {
            state.totalUseTimes = Math.min(state.totalUseTimes, maxTimes);
        }
        state.useTimes = !UltimateShop.freeVersion && maxTimes >= 0
                ? Math.min(requestedValue, maxTimes)
                : requestedValue;
        if (sql) {
            saveServerChange(direction, before, increment, false, false, null);
        } else if (!notUseBungee && cache.isServer() && BungeeCordManager.bungeeCordManager != null) {
            BungeeCordManager.bungeeCordManager.sendUseTimesDelta(
                    product.getUseTimesStorageShop(),
                    product.getUseTimesStorageProduct(),
                    direction == Direction.BUY,
                    increment,
                    state.useTimes);
        }
    }

    public void setBuyUseTimes(int value) {
        setBuyUseTimes(value, false, false);
    }

    public synchronized void setBuyUseTimes(int value, boolean notUseBungee, boolean isReset) {
        setUseTimes(Direction.BUY, value, notUseBungee, isReset);
    }

    public void setSellUseTimes(int value) {
        setSellUseTimes(value, false, false);
    }

    public synchronized void setSellUseTimes(int value, boolean notUseBungee, boolean isReset) {
        setUseTimes(Direction.SELL, value, notUseBungee, isReset);
    }

    private void setUseTimes(Direction direction, int requestedValue, boolean notUseBungee, boolean isReset) {
        UseTimesState state = state(direction);
        if (product == null) {
            state.useTimes = requestedValue;
            return;
        }

        boolean sql = !notUseBungee && cache.isServer() && BungeeCordManager.useSharedSQL();
        UseTimesSnapshot before = sql ? snapshot() : null;
        int maxTimes = getMaxTimes(direction);
        if (!isReset) {
            state.totalUseTimes = addWithoutOverflow(
                    state.totalUseTimes,
                    (long) requestedValue - state.useTimes);
            if (!UltimateShop.freeVersion
                    && ConfigManager.configManager.getBoolean("use-times.max-value-for-total-only")
                    && maxTimes >= 0) {
                state.totalUseTimes = Math.min(state.totalUseTimes, maxTimes);
            }
        }

        state.useTimes = !UltimateShop.freeVersion && maxTimes >= 0
                ? Math.min(requestedValue, maxTimes)
                : requestedValue;
        if (sql) {
            saveServerChange(direction, before, null, isReset, false, null);
        } else if (!notUseBungee && cache.isServer() && BungeeCordManager.bungeeCordManager != null) {
            boolean isBuy = direction == Direction.BUY;
            BungeeCordManager.bungeeCordManager.sendUseTimesSet(
                    product.getUseTimesStorageShop(),
                    product.getUseTimesStorageProduct(),
                    isBuy,
                    state.useTimes,
                    isReset);
        }
    }

    private int addWithoutOverflow(int currentValue, long delta) {
        long result = currentValue + delta;
        if (result > Integer.MAX_VALUE) {
            return Integer.MAX_VALUE;
        }
        if (result < Integer.MIN_VALUE) {
            return Integer.MIN_VALUE;
        }
        return (int) result;
    }

    public synchronized void setLastBuyTime(LocalDateTime time) {
        setLastTime(Direction.BUY, time, false, true);
    }

    public synchronized void setLastBuyTime(LocalDateTime time, boolean notUseBungee) {
        setLastTime(Direction.BUY, time, notUseBungee, false);
    }

    public synchronized void setLastSellTime(LocalDateTime time) {
        setLastTime(Direction.SELL, time, false, true);
    }

    public synchronized void setLastSellTime(LocalDateTime time, boolean notUseBungee) {
        setLastTime(Direction.SELL, time, notUseBungee, false);
    }

    private void setLastTime(Direction direction,
                             LocalDateTime time,
                             boolean notUseBungee,
                             boolean updateLastResetTime) {
        UseTimesState state = state(direction);
        if (time == null && updateLastResetTime) {
            state.lastResetTime = state.cooldownTime == null ? CommonUtil.getNowTime() : state.cooldownTime;
        }
        state.lastTime = time;
        if (!notUseBungee && product != null && cache.isServer() && BungeeCordManager.bungeeCordManager != null) {
            BungeeCordManager.bungeeCordManager.sendUseTimesLastTime(
                    product.getUseTimesStorageShop(),
                    product.getUseTimesStorageProduct(),
                    direction == Direction.BUY,
                    formatTime(time),
                    formatTime(state.lastResetTime));
        }
        if (time != null && resetTimeDependsOnLastTime(direction)) {
            initResetTask(direction, null);
        }
    }

    public synchronized void setLastTime(boolean isBuy, LocalDateTime time, LocalDateTime lastResetTime) {
        Direction direction = isBuy ? Direction.BUY : Direction.SELL;
        UseTimesState state = state(direction);
        state.lastTime = time;
        if (lastResetTime != null || time == null) {
            state.lastResetTime = lastResetTime;
        }
        if (time != null && resetTimeDependsOnLastTime(direction)) {
            initResetTask(direction, null);
        }
    }

    public synchronized void setCooldownTime(boolean isBuy, LocalDateTime cooldownTime) {
        Direction direction = isBuy ? Direction.BUY : Direction.SELL;
        state(direction).cooldownTime = cooldownTime;
        initResetTask(direction, cooldownTime);
    }

    public synchronized void setCooldownBuyTime() {
        initResetTask(Direction.BUY, ensureCooldownTime(Direction.BUY, false));
    }

    public synchronized void setCooldownBuyTime(boolean notUseBungee) {
        initResetTask(Direction.BUY, ensureCooldownTime(Direction.BUY, notUseBungee));
    }

    public synchronized void setCooldownSellTime() {
        initResetTask(Direction.SELL, ensureCooldownTime(Direction.SELL, false));
    }

    public synchronized void setCooldownSellTime(boolean notUseBungee) {
        initResetTask(Direction.SELL, ensureCooldownTime(Direction.SELL, notUseBungee));
    }

    private LocalDateTime ensureCooldownTime(Direction direction, boolean notUseBungee) {
        if (product == null) {
            return null;
        }

        UseTimesState state = state(direction);
        LocalDateTime now = CommonUtil.getNowTime();
        if (state.cooldownTime != null && !state.cooldownTime.isBefore(now)) {
            return state.cooldownTime;
        }

        String mode = getResetMode(direction);
        String time = getResetTime(direction);
        if (mode == null || time.isEmpty()) {
            return state.cooldownTime;
        }

        switch (mode) {
            case "COOLDOWN_TIMED":
                state.cooldownTime = createTimedRefreshTime(direction, time, true);
                sendCooldownSync(direction, state.cooldownTime, notUseBungee);
                break;
            case "COOLDOWN_TIMER":
                state.cooldownTime = createTimerRefreshTime(direction, time, true);
                sendCooldownSync(direction, state.cooldownTime, notUseBungee);
                break;
            case "COOLDOWN_CUSTOM":
                LocalDateTime customRefreshTime = createCustomRefreshTime(direction, time, UltimateShop.freeVersion);
                if (isNever(customRefreshTime)) {
                    state.cooldownTime = null;
                    return customRefreshTime;
                }
                state.cooldownTime = customRefreshTime;
                sendCooldownSync(direction, state.cooldownTime, notUseBungee);
                break;
            default:
                break;
        }
        return state.cooldownTime;
    }

    public synchronized String getLastBuyTime() {
        return formatTime(buy.lastTime);
    }

    public synchronized String getLastSellTime() {
        return formatTime(sell.lastTime);
    }

    public synchronized String getLastResetBuyTime() {
        return formatTime(buy.lastResetTime);
    }

    public synchronized String getLastResetSellTime() {
        return formatTime(sell.lastResetTime);
    }

    public synchronized String getCooldownBuyTime() {
        return formatTime(buy.cooldownTime);
    }

    public synchronized String getCooldownSellTime() {
        return formatTime(sell.cooldownTime);
    }

    private String formatTime(LocalDateTime time) {
        return time == null ? null : CommonUtil.timeToString(time);
    }

    private LocalDateTime getRefreshTime(Direction direction, boolean updateCooldown) {
        if (product == null) {
            return null;
        }

        String mode = getResetMode(direction);
        String time = getResetTime(direction);
        if (isCooldownMode(mode)) {
            UseTimesState state = state(direction);
            if (updateCooldown || state.cooldownTime == null) {
                return ensureCooldownTime(direction, false);
            }
            return state.cooldownTime;
        }
        return createRefreshTime(direction, mode, time);
    }

    private boolean isCooldownMode(String mode) {
        return "COOLDOWN_TIMED".equals(mode)
                || "COOLDOWN_TIMER".equals(mode)
                || "COOLDOWN_CUSTOM".equals(mode);
    }

    private boolean resetTimeDependsOnLastTime(Direction direction) {
        String mode = getResetMode(direction);
        return "TIMED".equals(mode) || "TIMER".equals(mode);
    }

    private LocalDateTime createRefreshTime(Direction direction, String mode, String time) {
        if (mode == null) {
            return neverRefresh();
        }
        return switch (mode) {
            case "TIMED" -> createTimedRefreshTime(direction, time, false);
            case "TIMER" -> createTimerRefreshTime(direction, time, false);
            case "CUSTOM" -> UltimateShop.freeVersion
                    ? neverRefresh()
                    : createCustomRefreshTime(direction, time, false);
            case "RANDOM_PLACEHOLDER" -> ObjectRandomPlaceholder.getRefreshDoneTimeObject(cache.getPlayer(), time);
            default -> neverRefresh();
        };
    }

    private LocalDateTime createCustomRefreshTime(Direction direction,
                                                  String configuredTime,
                                                  boolean useDefaultFormat) {
        LocalDateTime refreshTime = useDefaultFormat
                ? CommonUtil.stringToTime(configuredTime)
                : CommonUtil.stringToTime(configuredTime, getResetFormat(direction));
        LocalDateTime lastResetTime = state(direction).lastResetTime;
        if (refreshTime != null && lastResetTime != null && !lastResetTime.isBefore(refreshTime)) {
            return neverRefresh();
        }
        return refreshTime;
    }

    private LocalDateTime createTimedRefreshTime(Direction direction,
                                                 String configuredTime,
                                                 boolean startWithoutTrade) {
        LocalDateTime earliest = null;
        LocalDateTime checkTime = state(direction).lastTime;
        if (checkTime == null) {
            if (!startWithoutTrade) {
                return neverRefresh();
            }
            checkTime = CommonUtil.getNowTime();
        }

        for (String candidate : configuredTime.split(";;")) {
            String[] parts = candidate.split(":");
            if (parts.length < 3) {
                reportInvalidResetTime(candidate);
                return CommonUtil.getNowTime();
            }

            try {
                LocalDateTime result = getLocalDateTime(parts, checkTime);
                if (earliest == null || result.isBefore(earliest)) {
                    earliest = result;
                }
            } catch (NumberFormatException | DateTimeException exception) {
                reportInvalidResetTime(candidate);
                return CommonUtil.getNowTime();
            }

            if (UltimateShop.freeVersion) {
                break;
            }
        }
        return earliest;
    }

    private @NonNull LocalDateTime getLocalDateTime(String[] parts, LocalDateTime checkTime) {
        int month = parts.length == 5 ? Integer.parseInt(parts[0]) : 0;
        int day = parts.length >= 4 ? Integer.parseInt(parts[parts.length - 4]) : 0;
        LocalDateTime result = checkTime
                .withHour(Integer.parseInt(parts[parts.length - 3]))
                .withMinute(Integer.parseInt(parts[parts.length - 2]))
                .withSecond(Integer.parseInt(parts[parts.length - 1]))
                .plusMonths(month)
                .plusDays(day);
        if (!checkTime.isBefore(result)) {
            result = result.plusDays(1);
        }
        return result;
    }

    private LocalDateTime createTimerRefreshTime(Direction direction,
                                                 String configuredTime,
                                                 boolean startWithoutTrade) {
        String[] parts = configuredTime.split(":");
        if (parts.length < 3) {
            reportInvalidResetTime(configuredTime);
            return CommonUtil.getNowTime();
        }

        try {
            int month = !UltimateShop.freeVersion && parts.length == 5 ? Integer.parseInt(parts[0]) : 0;
            int day = !UltimateShop.freeVersion && parts.length >= 4
                    ? Integer.parseInt(parts[parts.length - 4])
                    : 0;
            LocalDateTime result = state(direction).lastTime;
            if (result == null) {
                if (!startWithoutTrade) {
                    return neverRefresh();
                }
                result = CommonUtil.getNowTime();
            }
            return result.plusMonths(month)
                    .plusDays(day)
                    .plusHours(Integer.parseInt(parts[parts.length - 3]))
                    .plusMinutes(Integer.parseInt(parts[parts.length - 2]))
                    .plusSeconds(Integer.parseInt(parts[parts.length - 1]));
        } catch (NumberFormatException | DateTimeException exception) {
            reportInvalidResetTime(configuredTime);
            return CommonUtil.getNowTime();
        }
    }

    private void reportInvalidResetTime(String time) {
        ErrorManager.errorManager.sendErrorMessage("§cError: Your reset time " + time + " is invalid.");
    }

    public synchronized String getBuyRefreshTimeDisplayName(Player player) {
        return getRefreshTimeDisplayName(Direction.BUY, player);
    }

    public synchronized String getSellRefreshTimeDisplayName(Player player) {
        return getRefreshTimeDisplayName(Direction.SELL, player);
    }

    private String getRefreshTimeDisplayName(Direction direction, Player player) {
        LocalDateTime refreshTime = getRefreshTime(direction, true);
        if (isNever(refreshTime)) {
            return ConfigManager.configManager.getStringWithLang(player, "placeholder.refresh.never");
        }
        return CommonUtil.timeToString(
                refreshTime,
                ConfigManager.configManager.getStringWithLang(player, "placeholder.refresh.format"));
    }

    public synchronized String getBuyRefreshTimeNextName(Player player) {
        return UltimateShop.freeVersion ? "" : getRefreshTimeNextName(Direction.BUY, player);
    }

    public synchronized String getSellRefreshTimeNextName(Player player) {
        return UltimateShop.freeVersion ? "0" : getRefreshTimeNextName(Direction.SELL, player);
    }

    private String getRefreshTimeNextName(Direction direction, Player player) {
        LocalDateTime refreshTime = getRefreshTime(direction, true);
        if (isNever(refreshTime)) {
            return ConfigManager.configManager.getStringWithLang(player, "placeholder.next.never");
        }

        long totalSeconds = Duration.between(CommonUtil.getNowTime(), refreshTime).getSeconds();
        if (totalSeconds < 0) {
            return ConfigManager.configManager.getStringWithLang(player, "placeholder.next.never");
        }

        long days = totalSeconds / 86400;
        long hours = totalSeconds % 86400 / 3600;
        long minutes = totalSeconds % 3600 / 60;
        long seconds = totalSeconds % 60;
        if (days > 0) {
            return ConfigManager.configManager.getStringWithLang(player, "placeholder.next.with-day-format")
                    .replace("{d}", String.valueOf(days))
                    .replace("{h}", String.format("%02d", hours))
                    .replace("{m}", String.format("%02d", minutes))
                    .replace("{s}", String.format("%02d", seconds));
        }
        return ConfigManager.configManager.getStringWithLang(player, "placeholder.next.without-day-format")
                .replace("{h}", String.valueOf(hours))
                .replace("{m}", String.format("%02d", minutes))
                .replace("{s}", String.format("%02d", seconds));
    }

    public synchronized String getBuyLastTimeName() {
        return getLastTimeName(buy.lastTime);
    }

    public synchronized String getSellLastTimeName() {
        return getLastTimeName(sell.lastTime);
    }

    public synchronized String getBuyLastResetTimeName() {
        return getLastResetTimeName(buy);
    }

    public synchronized String getSellLastResetTimeName() {
        return getLastResetTimeName(sell);
    }

    private String getLastResetTimeName(UseTimesState state) {
        return state.lastResetTime == null || state.lastResetTime.getYear() == NEVER_REFRESH_YEAR
                ? getLastTimeName(state.lastTime)
                : getLastTimeName(state.lastResetTime);
    }

    private String getLastTimeName(LocalDateTime time) {
        if (UltimateShop.freeVersion || time == null || time.getYear() == NEVER_REFRESH_YEAR) {
            return "0";
        }
        return String.valueOf(Duration.between(time, CommonUtil.getNowTime()).getSeconds());
    }

    public synchronized void refreshBuyTimes() {
        refresh(Direction.BUY);
    }

    public synchronized void refreshSellTimes() {
        refresh(Direction.SELL);
    }

    private void refresh(Direction direction) {
        if (product == null || cache.canNotModify()) {
            return;
        }
        if (cache.isServer() && BungeeCordManager.bungeeCordManager != null && !BungeeCordManager.useSharedSQL()
                && !ConfigManager.configManager.getBoolean("bungeecord-sync.save-server-cache")) {
            return;
        }

        LocalDateTime refreshTime = getRefreshTime(direction, false);
        if (refreshTime == null || refreshTime.isAfter(CommonUtil.getNowTime())) {
            return;
        }

        boolean sql = cache.isServer() && BungeeCordManager.useSharedSQL();
        UseTimesSnapshot before = sql ? snapshot() : null;
        setUseTimes(direction, getResetValue(direction), sql, true);
        setLastTime(direction, null, sql, true);
        state(direction).cooldownTime = null;
        if (sql) {
            saveServerChange(direction, before, null, true, false, null);
        }
        if (resetTimeDependsOnLastTime(direction)) {
            unregisterResetTask(direction);
        } else {
            initResetTask(direction, null);
        }
        CommandUtil.updateGUI(cache.getPlayer());
    }

    public synchronized boolean isEmpty() {
        return buy.isEmpty() && sell.isEmpty();
    }

    public synchronized UseTimesSnapshot snapshot() {
        return new UseTimesSnapshot(
                buy.useTimes,
                UltimateShop.freeVersion ? 0 : buy.totalUseTimes,
                sell.useTimes,
                UltimateShop.freeVersion ? 0 : sell.totalUseTimes,
                formatTime(buy.lastTime),
                formatTime(sell.lastTime),
                formatTime(buy.lastResetTime),
                formatTime(sell.lastResetTime),
                formatTime(buy.cooldownTime),
                formatTime(sell.cooldownTime)
        );
    }

    private UseTimesState state(Direction direction) {
        return direction == Direction.BUY ? buy : sell;
    }

    private int getMaxTimes(Direction direction) {
        return direction == Direction.BUY
                ? product.getBuyTimesMaxValue(cache.getPlayer())
                : product.getSellTimesMaxValue(cache.getPlayer());
    }

    private int getResetValue(Direction direction) {
        return direction == Direction.BUY
                ? product.getBuyTimesResetValue(cache.getPlayer())
                : product.getSellTimesResetValue(cache.getPlayer());
    }

    private String getResetMode(Direction direction) {
        return direction == Direction.BUY ? product.getBuyTimesResetMode() : product.getSellTimesResetMode();
    }

    private String getResetTime(Direction direction) {
        String configuredTime = direction == Direction.BUY
                ? product.getBuyTimesResetTime()
                : product.getSellTimesResetTime();
        return TextUtil.withPAPI(configuredTime, cache.getPlayer());
    }

    private String getResetFormat(Direction direction) {
        String configuredFormat = direction == Direction.BUY
                ? product.getBuyTimesResetFormat()
                : product.getSellTimesResetFormat();
        return TextUtil.withPAPI(configuredFormat, cache.getPlayer());
    }

    private void sendCooldownSync(Direction direction, LocalDateTime cooldownTime, boolean disabled) {
        if (disabled || product == null || !cache.isServer() || BungeeCordManager.bungeeCordManager == null) {
            return;
        }
        if (BungeeCordManager.useSharedSQL()) {
            saveServerChange(direction, snapshot(), 0L, false, false, null);
            return;
        }
        BungeeCordManager.bungeeCordManager.sendUseTimesCooldown(
                product.getUseTimesStorageShop(),
                product.getUseTimesStorageProduct(),
                direction == Direction.BUY,
                formatTime(cooldownTime));
    }

    private LocalDateTime neverRefresh() {
        return CommonUtil.getNowTime().withYear(NEVER_REFRESH_YEAR);
    }

    private boolean isNever(LocalDateTime time) {
        return time == null || time.getYear() == NEVER_REFRESH_YEAR;
    }

    @Override
    public String toString() {
        return cache.isServer() ? "Server Cache" : "Player Cache: " + cache.getPlayer().getName();
    }

    private enum Direction {
        BUY,
        SELL
    }

    private static final class UseTimesState {

        private int useTimes;

        private int totalUseTimes;

        private LocalDateTime lastTime;

        private LocalDateTime lastResetTime;

        private LocalDateTime cooldownTime;

        private boolean isEmpty() {
            return useTimes == 0 && totalUseTimes == 0;
        }
    }
}
