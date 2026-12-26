package cn.superiormc.ultimateshop.objects.items.prices;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.managers.CacheManager;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.ErrorManager;
import cn.superiormc.ultimateshop.methods.StaticPlaceholder;
import cn.superiormc.ultimateshop.objects.buttons.ObjectItem;
import cn.superiormc.ultimateshop.objects.caches.ObjectCache;
import cn.superiormc.ultimateshop.objects.caches.ObjectUseTimesCache;
import cn.superiormc.ultimateshop.objects.items.AbstractSingleThing;
import cn.superiormc.ultimateshop.objects.items.GiveItemStack;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.ItemUtil;
import cn.superiormc.ultimateshop.utils.MathUtil;
import cn.superiormc.ultimateshop.utils.TextUtil;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static cn.superiormc.ultimateshop.utils.MathUtil.scale;

public class ObjectSinglePrice extends AbstractSingleThing {

    private final Map<Integer, BigDecimal> applyCostMap = new HashMap<>();

    private ObjectItem item;

    private PriceMode priceMode;

    private boolean isStatic;

    private boolean isAlwaysApply = false;

    private BigDecimal baseAmount;

    private String amountOption;

    public ObjectSinglePrice() {
        super();
    }

    public ObjectSinglePrice(String id, ObjectPrices prices, ConfigurationSection section) {
        super(id, prices, section);
        this.item = prices.getItem();
        this.priceMode = prices.getPriceMode();
        this.amountOption = singleSection.getString("amount", "1");
        this.isStatic = amountOption.matches("-?\\d+(\\.\\d+)?");
        if (!amountOption.contains("{conditional_") &&
                ConfigManager.configManager.getBooleanOrDefault("placeholder.auto-settings.add-discount-in-all-price-amount.enabled",
                        "placeholder.auto-settings.add-conditional-in-all-price-amount.enabled") &&
                !ConfigManager.configManager.getStringListOrDefault("placeholder.auto-settings.add-discount-in-all-price-amount.black-shops",
                        "placeholder.auto-settings.add-conditional-in-all-price-amount.black-shops").contains(prices.getItem().getShop())) {
            if (!ConfigManager.configManager.getBooleanOrDefault("placeholder.auto-settings.add-discount-in-all-price-amount.black-dynamic-price",
                    "placeholder.auto-settings.add-conditional-in-all-price-amount.black-dynamic-price") ||
                    isStatic) {
                if (prices.getPriceMode() == PriceMode.BUY) {
                    this.amountOption = "{conditional_" + ConfigManager.configManager.getStringOrDefault("placeholder.auto-settings.add-discount-in-all-price-amount.buy-placeholder",
                            "placeholder.auto-settings.add-conditional-in-all-price-amount.black-dynamic-price", "") + "} * (" + amountOption + ")";
                } else {
                    this.amountOption = "{conditional_" + ConfigManager.configManager.getStringOrDefault("placeholder.auto-settings.add-discount-in-all-price-amount.sell-placeholder",
                            "placeholder.auto-settings.add-conditional-in-all-price-amount.sell-placeholder", "") +
                            "} * (" + amountOption + ")";
                }
                isStatic = false;
            }
        }
        Pattern pattern = Pattern.compile("-?\\d+(\\.\\d+)?");
        Matcher matcher = pattern.matcher(amountOption);
        if (matcher.find()) {
            this.baseAmount = new BigDecimal(matcher.group());
        }
        initApplyCostMap();
        initApplyCondition();
        initRequireCondition();
        initAction();
    }

    private void initApplyCostMap() {
        if (Objects.isNull(singleSection) || (singleSection.getInt("start-apply", -1) != -1
                && singleSection.getInt("end-apply", -1) != -1)) {
            isAlwaysApply = true;
            return;
        }
        List<Integer> apply = singleSection.getIntegerList("apply");
        List<?> costs = singleSection.getList("cost", List.of());
        BigDecimal original = BigDecimal.valueOf(-1);
        for (int i = 0; i < apply.size(); i++) {
            String value = i < costs.size() ? Objects.toString(costs.get(i), "").trim() : "";
            if (value.isEmpty()) {
                applyCostMap.put(apply.get(i), original);
                continue;
            }
            BigDecimal cost = CommonUtil.isNumberValue(value) ? new BigDecimal(value) : null;
            if (cost == null || (cost.signum() < 0 && cost.compareTo(original) != 0)) {
                ErrorManager.errorManager.sendErrorMessage("§cError: " + singleSection.getCurrentPath()
                        + ".cost[" + i + "] must be a non-negative amount or -1. Using the original amount.");
                cost = original;
            }
            applyCostMap.put(apply.get(i), cost);
        }
    }

    public boolean isStatic() {
        return isStatic;
    }

    public BigDecimal getAmount(Player player, int times, int offsetAmount) {
        if (singleSection == null) {
            return new BigDecimal(-1);
        }
        BigDecimal cost;
        if (isStatic()) {
            cost = baseAmount;
        } else {
            String tempVal1 = amountOption;
            if (item != null && ConfigManager.configManager.getBoolean("placeholder.data.can-used-in-amount")) {
                int playerBuyTimes = 0;
                int playerSellTimes = 0;
                int playerTotalBuyTimes = 0;
                int playerTotalSellTimes = 0;
                int serverBuyTimes = 0;
                int serverSellTimes = 0;
                int serverTotalBuyTimes = 0;
                int serverTotalSellTimes = 0;
                ObjectCache cache = CacheManager.cacheManager.getObjectCache(player);
                if (cache == null) {
                    return new BigDecimal(-1);
                }
                ObjectUseTimesCache tempVal3 = cache.getUseTimesCache().get(item);
                ObjectUseTimesCache tempVal4 = CacheManager.cacheManager.serverCache.getUseTimesCache(item);
                if (tempVal3 != null) {
                    playerBuyTimes = tempVal3.getBuyUseTimes();
                    playerSellTimes = tempVal3.getSellUseTimes();
                    playerTotalBuyTimes = tempVal3.getTotalBuyUseTimes();
                    playerTotalSellTimes = tempVal3.getTotalSellUseTimes();
                }
                if (tempVal4 != null) {
                    serverBuyTimes = tempVal4.getBuyUseTimes();
                    serverSellTimes = tempVal4.getSellUseTimes();
                    serverTotalBuyTimes = tempVal4.getTotalBuyUseTimes();
                    serverTotalSellTimes = tempVal4.getTotalSellUseTimes();
                }
                tempVal1 = CommonUtil.modifyString(player, tempVal1,
                        "buy-times-player",
                        replacePlaceholder(playerBuyTimes, offsetAmount, true),
                        "sell-times-player",
                        replacePlaceholder(playerSellTimes, offsetAmount, false),
                        "buy-times-server",
                        replacePlaceholder(serverBuyTimes, offsetAmount, true),
                        "sell-times-server",
                        replacePlaceholder(serverSellTimes, offsetAmount, false),
                        "buy-total-player",
                        replacePlaceholder(playerTotalBuyTimes, offsetAmount, true),
                        "sell-total-player",
                        replacePlaceholder(playerTotalSellTimes, offsetAmount, false),
                        "buy-total-server",
                        replacePlaceholder(serverTotalBuyTimes, offsetAmount, true),
                        "sell-total-server",
                        replacePlaceholder(serverTotalSellTimes, offsetAmount, false),
                        "last-buy-player", tempVal3 != null ? tempVal3.getBuyLastTimeName() : "",
                        "last-sell-player", tempVal3 != null ? tempVal3.getSellLastTimeName() : "",
                        "last-buy-server", tempVal4 != null ? tempVal4.getBuyLastTimeName() : "",
                        "last-sell-server", tempVal4 != null ? tempVal4.getSellLastTimeName() : "",
                        "last-reset-buy-player", tempVal3 != null ? tempVal3.getBuyLastResetTimeName() : "",
                        "last-reset-sell-player", tempVal3 != null ? tempVal3.getSellLastResetTimeName() : "",
                        "last-reset-buy-server", tempVal4 != null ? tempVal4.getBuyLastResetTimeName() : "",
                        "last-reset-sell-server", tempVal4 != null ? tempVal4.getSellLastResetTimeName() : "");
            }
            cost = MathUtil.doCalculate(TextUtil.withPAPI(tempVal1, player));
        }
        if (singleSection.getString("max-amount") != null) {
            BigDecimal maxAmount = new BigDecimal(TextUtil.withPAPI(singleSection.getString("max-amount"), player));
            if (cost.compareTo(maxAmount) > 0) {
                cost = maxAmount;
            }
        }
        if (singleSection.getString("min-amount") != null) {
            BigDecimal minAmount = new BigDecimal(TextUtil.withPAPI(singleSection.getString("min-amount"), player));
            if (cost.compareTo(minAmount) < 0) {
                cost = minAmount;
            }
        }
        BigDecimal override = applyCostMap.get(times);
        if (override != null && override.signum() >= 0) {
            cost = override;
        }
        if (ConfigManager.configManager.getBoolean("math.static-scale")) {
            return cost.setScale(scale, RoundingMode.HALF_UP);
        }
        return cost;
    }

    @Override
    public String getDisplayName(Player player, int multi, BigDecimal amount, boolean alwaysStatic) {
        if (empty) {
            return ConfigManager.configManager.getStringWithLang(player, "placeholder.price.empty");
        }
        if (singleSection == null) {
            return ConfigManager.configManager.getStringWithLang(player, "placeholder.price.unknown");
        }
        String tempVal2 = singleSection.getString("placeholder",
                ConfigManager.configManager.getStringWithLang(player, "placeholder.price.unknown"));
        tempVal2 = CommonUtil.parseLang(player, tempVal2);
        if (!alwaysStatic && !tempVal2.contains("{status}") && !isStatic && baseAmount != null && !UltimateShop.freeVersion &&
                ConfigManager.configManager.getBoolean("placeholder.auto-settings.add-status-in-dynamic-price-placeholder.enabled")) {
            tempVal2 = tempVal2 + " " + StaticPlaceholder.getCompareValue(player, baseAmount.multiply(new BigDecimal(multi)), amount);
        }
        if (tempVal2.contains("{amount}") && ConfigManager.configManager.getBoolean("placeholder.auto-settings.change-amount-in-all-price-placeholder.enabled")) {
            tempVal2 = tempVal2.replace("{amount}", ConfigManager.configManager.getStringWithLang(player, "placeholder.auto-settings.change-amount-in-all-price-placeholder.replace-value", "{amount}"));
        }
        String itemName = "";
        if (tempVal2.contains("{display}")) {
            itemName = resolveDisplayPlaceholder(player);
        }
        return CommonUtil.modifyString(player, tempVal2,
                        "amount",
                        MathUtil.toDisplayString(amount),
                        "display",
                        itemName,
                        "status",
                        alwaysStatic || baseAmount == null ? "" : StaticPlaceholder.getCompareValue(player, baseAmount.multiply(new BigDecimal(multi)), amount));
    }

    private String resolveDisplayPlaceholder(Player player) {
        ConfigurationSection section = singleSection;
        switch (type) {
            case VANILLA_ITEM, HOOK_ITEM:
                GiveItemStack itemThing = getItemThing(section, player, 1, true);
                ItemStack displayItem = itemThing.getDisplayItem();
                if (displayItem == null) {
                    displayItem = itemThing.getTargetItem();
                }
                return ItemUtil.getItemName(displayItem);
            case VANILLA_ECONOMY:
                return section.getString("economy-type");
            case HOOK_ECONOMY:
                return section.getString("economy-plugin");
            default:
                return "";
        }
    }

    public int getStartApply() {
        if (isAlwaysApply || singleSection == null) {
            return -1;
        } else {
            return singleSection.getInt("start-apply", -1);
        }
    }

    public int getEndApply() {
        if (isAlwaysApply || singleSection == null) {
            return Integer.MAX_VALUE;
        } else {
            return singleSection.getInt("end-apply", Integer.MAX_VALUE);
        }
    }

    public boolean isAlwaysApply() {
        return isAlwaysApply;
    }

    public Map<Integer, BigDecimal> getApplyCostMap() {
        return applyCostMap;
    }

    private String replacePlaceholder(int baseAmount, int offsetAmount, boolean buyOrSell) {
        // 如果是buy
        if ((buyOrSell && priceMode == PriceMode.BUY) || (!buyOrSell && priceMode == PriceMode.SELL)) {
            int increment = 1;
            if (item != null) {
                increment = buyOrSell ? item.getBuyTimesIncrement() : item.getSellTimesIncrement();
            }
            return String.valueOf(baseAmount + (long) offsetAmount * increment);
        }
        return String.valueOf(baseAmount);
    }

    public ObjectItem getItem() {
        return item;
    }

    @Override
    public String toString() {
        if (singleSection == null) {
            return "Empty Price";
        }
        return "Named Price: " + singleSection.getName();
    }

}
