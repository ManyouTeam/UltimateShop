package cn.superiormc.ultimateshop.api;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.managers.CacheManager;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.LanguageManager;
import cn.superiormc.ultimateshop.managers.MenuStatusManager;
import cn.superiormc.ultimateshop.managers.PriceModifierManager;
import cn.superiormc.ultimateshop.methods.Product.BuyProductMethod;
import cn.superiormc.ultimateshop.methods.Product.SellProductMethod;
import cn.superiormc.ultimateshop.methods.ProductTradeStatus;
import cn.superiormc.ultimateshop.methods.ModifyDisplayItem;
import cn.superiormc.ultimateshop.objects.ObjectShop;
import cn.superiormc.ultimateshop.objects.SearchResult;
import cn.superiormc.ultimateshop.objects.ObjectThingRun;
import cn.superiormc.ultimateshop.objects.buttons.ObjectItem;
import cn.superiormc.ultimateshop.objects.caches.ObjectCache;
import cn.superiormc.ultimateshop.objects.caches.ObjectUseTimesCache;
import cn.superiormc.ultimateshop.objects.items.AbstractSingleThing;
import cn.superiormc.ultimateshop.objects.items.GiveItemStack;
import cn.superiormc.ultimateshop.objects.items.GiveResult;
import cn.superiormc.ultimateshop.objects.items.ItemStorage;
import cn.superiormc.ultimateshop.objects.items.MaxSellResult;
import cn.superiormc.ultimateshop.objects.items.TakeResult;
import cn.superiormc.ultimateshop.objects.items.ThingType;
import cn.superiormc.ultimateshop.objects.items.ObjectCondition;
import cn.superiormc.ultimateshop.objects.items.pricemodifiers.PriceModifierChain;
import cn.superiormc.ultimateshop.objects.items.prices.ObjectPrices;
import cn.superiormc.ultimateshop.objects.menus.ObjectMenu;
import cn.superiormc.ultimateshop.objects.menus.MenuSender;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.MathUtil;
import org.bukkit.Material;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.entity.Player;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.PlayerInventory;
import org.jetbrains.annotations.Nullable;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

public class ShopHelper {

    public static List<String> getProductInfoContent(Player player, ObjectItem item, int amount) {
        return getProductInfoContent(player, item, amount,
                MenuSender.getOpeningPresentation(player));
    }

    public static List<String> getProductInfoContent(Player player, ObjectItem item, int amount, String presentation) {
        return getProductInfoContent(player, item, amount, amount, presentation);
    }

    public static List<String> getProductInfoContent(Player player, ObjectItem item, int buyAmount,
                                                     int sellAmount, String presentation) {
        List<String> result = new ArrayList<>();
        ItemStack displayItem = item.getDisplayItem(player);
        if (displayItem.hasItemMeta()) {
            List<String> lore = UltimateShop.methodUtil.getItemLore(displayItem.getItemMeta());
            if (lore != null && !lore.isEmpty()) {
                result.addAll(CommonUtil.modifyList(player, lore,
                        "amount", String.valueOf(item.getBuyPrice().empty ? sellAmount : buyAmount),
                        "buy-amount", String.valueOf(buyAmount), "sell-amount", String.valueOf(sellAmount)));
                result.add(" ");
            }
        }
        result.addAll(ModifyDisplayItem.getModifiedLore(player, item, buyAmount, sellAmount, presentation));
        return result;
    }

    @Nullable
    public static ObjectItem getItemFromID(String shop, String product) {
        ObjectShop tempVal1 = ConfigManager.configManager.getShop(shop);
        if (tempVal1 == null) {
            return null;
        }
        return tempVal1.getProduct(product);
    }

    public static ObjectUseTimesCache getPlayerUseTimesCache(ObjectItem item, Player player) {
        ObjectCache cache = CacheManager.cacheManager.getObjectCache(player);
        if (cache == null) {
            return null;
        }
        return cache.getUseTimesCache(item);
    }

    public static ObjectUseTimesCache getServerUseTimesCache(ObjectItem item) {
        return CacheManager.cacheManager.serverCache.getUseTimesCache(item);
    }

    public static int getBuyUseTimes(ObjectItem item, Player player) {
        ObjectUseTimesCache useTimesCache = getPlayerUseTimesCache(item, player);
        if (useTimesCache == null) {
            return 0;
        }
        return useTimesCache.getBuyUseTimes();
    }

    public static int getSellUseTimes(ObjectItem item, Player player) {
        ObjectUseTimesCache useTimesCache = getPlayerUseTimesCache(item, player);
        if (useTimesCache == null) {
            return 0;
        }
        return useTimesCache.getSellUseTimes();
    }

    @Nullable
    public static ObjectItem getTargetItem(ItemStorage storage, Player player) {
        List<ObjectItem> items = getTargetItems(storage, player);
        if (items.isEmpty()) {
            return null;
        }
        return items.get(0);
    }

    @Nullable
    public static ObjectItem getTargetItem(ItemStack[] items, Player player) {
        return getTargetItem(ItemStorage.of(items), player);
    }

    public static List<ObjectItem> getTargetItems(ItemStorage storage, Player player) {
        Set<ObjectItem> result = new LinkedHashSet<>();
        for (ObjectShop shop : ConfigManager.configManager.getShops()) {
            for (ObjectItem item : shop.getProductListNotHidden(player)) {
                TakeResult takeResult = item.getReward().take(storage, player, 1, 1, false);
                if (takeResult != null && !takeResult.empty && takeResult.getResultBoolean()) {
                    result.add(item);
                }
            }
        }
        return new ArrayList<>(result);
    }

    public static List<ObjectItem> getTargetItems(ItemStack[] items, Player player) {
        return getTargetItems(ItemStorage.of(items), player);
    }

    public static List<ObjectItem> getTargetItems(ItemStorage storage, Player player, String searchText) {
        return new SearchResult(storage, player, searchText).getItems();
    }

    public static List<ObjectItem> getTargetItems(ItemStack[] items, Player player, String searchText) {
        return getTargetItems(ItemStorage.of(items), player, searchText);
    }

    public static List<ObjectItem> getTargetItems(String searchText, Player player) {
        return new SearchResult(player, searchText).getItems();
    }

    @Nullable
    public static TakeResult getBuyPrices(ItemStorage storage, Player player, int amount) {
        for (ObjectShop shop : ConfigManager.configManager.getShops()) {
            for (ObjectItem item : shop.getProductList()) {
                TakeResult takeResult = item.getReward().take(storage, player, 1, 1, false);
                if (takeResult != null && !takeResult.empty && takeResult.getResultBoolean()) {
                    return item.getBuyPrice().take(storage, player, getBuyUseTimes(item, player), amount, false);
                }
            }
        }
        return null;
    }

    @Nullable
    public static TakeResult getBuyPrices(ItemStack[] items, Player player, int amount) {
        return getBuyPrices(ItemStorage.of(items), player, amount);
    }

    public static double getVaultBuyPrice(ItemStack[] items, Player player, int amount) {
        TakeResult takeResult = getBuyPrices(items, player, amount);
        if (takeResult == null) {
            return -1;
        }
        Map<AbstractSingleThing, BigDecimal> result = takeResult.getResultMap();
        if (result.size() != 1) {
            return -1;
        }
        AbstractSingleThing thing = result.keySet().iterator().next();
        if (thing.empty || thing.type != ThingType.HOOK_ECONOMY) {
            return -1;
        }
        if (thing.getSingleSection().getString("economy-plugin", "").equals("Vault")) {
            BigDecimal bigDecimal = result.get(thing);
            if (bigDecimal == null) {
                return -1;
            }
            return bigDecimal.doubleValue();
        }
        return -1;
    }

    @Nullable
    public static String getBuyPricesDisplay(ItemStorage storage, Player player, int amount) {
        for (ObjectShop shop : ConfigManager.configManager.getShops()) {
            for (ObjectItem item : shop.getProductList()) {
                TakeResult takeResult = item.getReward().take(storage, player, 1, 1, false);
                if (takeResult != null && !takeResult.empty && takeResult.getResultBoolean()) {
                    TakeResult anotherTakeResult = item.getBuyPrice().take(storage, player, getBuyUseTimes(item, player), amount, false);
                    if (anotherTakeResult != null) {
                        return ObjectPrices.getDisplayNameInLine(player, amount, anotherTakeResult.getResultMap(), item.getBuyPrice().getMode(), true);
                    }
                }
            }
        }
        return null;
    }

    @Nullable
    public static String getBuyPricesDisplay(ItemStack[] items, Player player, int amount) {
        return getBuyPricesDisplay(ItemStorage.of(items), player, amount);
    }

    @Nullable
    public static GiveResult getSellPrices(ItemStorage storage, Player player, int amount) {
        for (ObjectShop shop : ConfigManager.configManager.getShops()) {
            for (ObjectItem item : shop.getProductList()) {
                TakeResult takeResult = item.getReward().take(storage, player, 1, 1, false);
                if (takeResult != null && !takeResult.empty && takeResult.getResultBoolean()) {
                    return item.getSellPrice().give(player, getBuyUseTimes(item, player), amount);
                }
            }
        }
        return null;
    }

    @Nullable
    public static GiveResult getSellPrices(ItemStack[] items, Player player, int amount) {
        return getSellPrices(ItemStorage.of(items), player, amount);
    }

    public static double getVaultSellPrice(ItemStack[] items, Player player, int amount) {
        GiveResult giveResult = getSellPrices(items, player, amount);
        if (giveResult == null) {
            return -1;
        }
        Map<AbstractSingleThing, BigDecimal> result = giveResult.getResultMap();
        if (result.size() != 1) {
            return -1;
        }
        AbstractSingleThing thing = result.keySet().iterator().next();
        if (thing.empty || thing.type != ThingType.HOOK_ECONOMY) {
            return -1;
        }
        if (thing.getSingleSection().getString("economy-plugin", "").equals("Vault")) {
            BigDecimal bigDecimal = result.get(thing);
            if (bigDecimal == null) {
                return -1;
            }
            return bigDecimal.doubleValue();
        }
        return -1;
    }

    @Nullable
    public static String getSellPricesDisplay(ItemStorage storage, Player player, int amount) {
        for (ObjectShop shop : ConfigManager.configManager.getShops()) {
            for (ObjectItem item : shop.getProductList()) {
                TakeResult takeResult = item.getReward().take(storage, player, 1, 1, false);
                if (takeResult != null && !takeResult.empty && takeResult.getResultBoolean()) {
                    GiveResult anotherGiveResult = item.getSellPrice().give(player, getBuyUseTimes(item, player), amount);
                    return ObjectPrices.getDisplayNameInLine(player, amount, anotherGiveResult.getResultMapForSellMultiplierDisplay(player), item.getReward().getMode(), true);
                }
            }
        }
        return null;
    }

    @Nullable
    public static String getSellPricesDisplay(ItemStack[] items, Player player, int amount) {
        return getSellPricesDisplay(ItemStorage.of(items), player, amount);
    }

    public static void takeThing(int times, int multi, Inventory inventory, Player player, Map<AbstractSingleThing, BigDecimal> result) {
        takeThing(times, multi, ItemStorage.of(inventory), player, result);
    }

    public static void takeThing(int times, int multi, ItemStorage storage, Player player, Map<AbstractSingleThing, BigDecimal> result) {
        for (AbstractSingleThing singleThing : result.keySet()) {
            double cost = result.get(singleThing).doubleValue();
            singleThing.playerHasEnough(storage, player, true, cost);
            singleThing.takeAction.runAllActions(new ObjectThingRun(player, times, multi, cost));
        }
    }

    public static boolean giveThing(int times, int multi, Player player, double multiplier, Map<AbstractSingleThing, BigDecimal> result) {
        boolean resultBoolean = true;
        for (AbstractSingleThing singleThing : result.keySet()) {
            BigDecimal newValue = MathUtil.applyConfiguredScale(
                    result.get(singleThing).multiply(BigDecimal.valueOf(multiplier)));
            result.put(singleThing, newValue);
        }
        Collection<GiveItemStack> giveItemStacks = new ArrayList<>();
        for (AbstractSingleThing singleThing: result.keySet()) {
            GiveItemStack giveItemStack = singleThing.playerCanGive(player, result.get(singleThing).doubleValue());
            giveItemStacks.add(giveItemStack);
            if (!giveItemStack.isCanGive()) {
                resultBoolean = false;
            }
        }
        if (!resultBoolean) {
            return false;
        }
        for (GiveItemStack giveItemStack : giveItemStacks) {
            giveItemStack.giveToPlayer(times, multi, player);
        }
        return true;
    }

    public static double getSellMultiplier(Player player) {
        return getSellMultiplier(player, null);
    }

    public static double getSellMultiplier(Player player, @Nullable ObjectItem item) {
        ConfigurationSection multiplierSection = getSellMultiplierSection(player, item);
        if (multiplierSection == null) {
            return 1D;
        }

        return getConditionalSellMultiplier(player, multiplierSection);
    }

    public static BigDecimal getSellMultiplier(Player player,
                                               @Nullable ObjectItem item,
                                               ItemStack itemStack,
                                               BigDecimal basePrice) {
        return getSellMultiplier(player, item, itemStack, basePrice, 1);
    }

    public static BigDecimal getSellMultiplier(Player player,
                                               @Nullable ObjectItem item,
                                               ItemStack itemStack,
                                               BigDecimal basePrice,
                                               int tradeAmount) {
        BigDecimal conditionalMultiplier = BigDecimal.valueOf(getSellMultiplier(player, item));
        if (item == null || !item.isPriceModifierEnabled()
                || itemStack == null || itemStack.getType().isAir()) {
            return conditionalMultiplier;
        }
        BigDecimal modifierMultiplier = PriceModifierManager.priceModifierManager.getSellPriceModifiers().getMultiplier(
                player, itemStack, basePrice.max(BigDecimal.ZERO).multiply(conditionalMultiplier), tradeAmount);
        return conditionalMultiplier.multiply(modifierMultiplier).max(BigDecimal.ZERO);
    }

    public static double getSellMultiplier(Player player,
                                           ObjectItem item,
                                           ItemStorage storage,
                                           int playerUseTimes,
                                           int tradeAmount,
                                           BigDecimal basePrice) {
        return getSellMultiplierDecimal(player, item, storage, playerUseTimes, tradeAmount, basePrice)
                .doubleValue();
    }

    public static BigDecimal getFinalSellMultiplier(Player player,
                                                    ObjectItem item,
                                                    ItemStorage storage,
                                                    int times,
                                                    int amount,
                                                    BigDecimal basePrice,
                                                    boolean ignoreSellMultiplier,
                                                    double multiplier) {
        BigDecimal finalMultiplier = BigDecimal.valueOf(multiplier);
        if (ignoreSellMultiplier) {
            return finalMultiplier;
        }
        return finalMultiplier.multiply(getSellMultiplierDecimal(
                player, item, storage, times, amount, basePrice));
    }

    public static BigDecimal getSellMultiplierDecimal(Player player,
                                                      ObjectItem item,
                                                      ItemStorage storage,
                                                      int playerUseTimes,
                                                      int tradeAmount,
                                                      BigDecimal basePrice) {
        BigDecimal conditionalMultiplier = BigDecimal.valueOf(getSellMultiplier(player, item));
        PriceModifierChain priceModifiers = PriceModifierManager.priceModifierManager.getSellPriceModifiers();
        if (!item.isPriceModifierEnabled()
                || storage == null || tradeAmount <= 0 || basePrice.compareTo(BigDecimal.ZERO) <= 0
                || priceModifiers.getModifiers().isEmpty()) {
            return conditionalMultiplier;
        }

        int remaining = tradeAmount;
        int processed = 0;
        List<SellModifierSlice> slices = new ArrayList<>();
        for (ItemStack itemStack : storage.getStorageContents()) {
            if (remaining <= 0) {
                break;
            }
            if (itemStack == null || itemStack.getType().isAir()) {
                continue;
            }

            int sliceUseTimes = (int) Math.min(Integer.MAX_VALUE,
                    playerUseTimes + (long) processed * item.getSellTimesIncrement());
            ItemStorage stackStorage = ItemStorage.of(new ItemStack[]{itemStack});
            MaxSellResult stackResult = item.getReward().getMaxSellAmount(
                    stackStorage, player, sliceUseTimes, remaining);
            int stackTradeAmount = Math.min(remaining, stackResult.getMaxAmount());
            if (stackTradeAmount <= 0) {
                continue;
            }

            GiveResult stackPrice = item.getRawSellPrice().give(
                    player, sliceUseTimes, stackTradeAmount);
            BigDecimal stackBasePrice = sumPrices(stackPrice.getResultMap()).max(BigDecimal.ZERO);
            slices.add(new SellModifierSlice(itemStack, stackTradeAmount, stackBasePrice));
            processed += stackTradeAmount;
            remaining -= stackTradeAmount;
        }

        if (remaining > 0) {
            int remainingUseTimes = (int) Math.min(Integer.MAX_VALUE,
                    playerUseTimes + (long) processed * item.getSellTimesIncrement());
            GiveResult remainingPrice = item.getRawSellPrice().give(
                    player, remainingUseTimes, remaining);
            slices.add(new SellModifierSlice(null, remaining,
                    sumPrices(remainingPrice.getResultMap()).max(BigDecimal.ZERO)));
        }
        if (slices.isEmpty()) {
            return conditionalMultiplier;
        }

        // Stack prices only determine how the transaction price is distributed. The supplied
        // basePrice remains authoritative because a pre-transaction event may have changed it.
        BigDecimal totalWeight = slices.stream()
                .map(SellModifierSlice::basePriceWeight)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        boolean useAmountAsWeight = totalWeight.compareTo(BigDecimal.ZERO) <= 0;
        if (useAmountAsWeight) {
            totalWeight = BigDecimal.valueOf(slices.stream()
                    .mapToInt(SellModifierSlice::tradeAmount)
                    .sum());
        }

        int calculationScale = Math.max(12, MathUtil.scale + 4);
        BigDecimal allocatedBasePrice = BigDecimal.ZERO;
        BigDecimal adjustedBasePrice = BigDecimal.ZERO;
        for (int i = 0; i < slices.size(); i++) {
            SellModifierSlice slice = slices.get(i);
            BigDecimal sliceBasePrice;
            if (i == slices.size() - 1) {
                sliceBasePrice = basePrice.subtract(allocatedBasePrice).max(BigDecimal.ZERO);
            } else {
                BigDecimal weight = useAmountAsWeight
                        ? BigDecimal.valueOf(slice.tradeAmount())
                        : slice.basePriceWeight();
                sliceBasePrice = basePrice.multiply(weight)
                        .divide(totalWeight, calculationScale, RoundingMode.DOWN);
                allocatedBasePrice = allocatedBasePrice.add(sliceBasePrice);
            }

            BigDecimal modifierMultiplier = BigDecimal.ONE;
            if (slice.itemStack() != null) {
                modifierMultiplier = priceModifiers.getMultiplier(
                        player,
                        slice.itemStack(),
                        sliceBasePrice.multiply(conditionalMultiplier),
                        slice.tradeAmount());
            }
            adjustedBasePrice = adjustedBasePrice.add(sliceBasePrice.multiply(modifierMultiplier));
        }

        return conditionalMultiplier.multiply(adjustedBasePrice)
                .divide(basePrice, calculationScale, RoundingMode.HALF_UP)
                .max(BigDecimal.ZERO);
    }

    @Nullable
    private static ConfigurationSection getSellMultiplierSection(Player player, @Nullable ObjectItem item) {
        if (player == null || UltimateShop.freeVersion) {
            return null;
        }

        ConfigurationSection multiplierSection = ConfigManager.configManager.getSection("sell.multiplier");
        if (multiplierSection == null || !multiplierSection.getBoolean("enabled")) {
            return null;
        }

        if (item != null) {
            if (multiplierSection.getStringList("black-shops").contains(item.getShop())) {
                return null;
            }
            if (multiplierSection.getBoolean("black-dynamic-price", true)
                    && item.getRawSellPrice().singlePrices.stream().anyMatch(price -> !price.isStatic())) {
                return null;
            }
        }

        return multiplierSection;
    }

    private static double getConditionalSellMultiplier(Player player, ConfigurationSection multiplierSection) {
        ConfigurationSection valueSection = multiplierSection.getConfigurationSection("value");
        if (valueSection == null) {
            return 1D;
        }

        double defaultValue = valueSection.getDouble("default", 1D);
        String mode = multiplierSection.getString("mode", "MAX");
        double result = defaultValue;

        for (String key : valueSection.getKeys(false)) {
            if ("default".equalsIgnoreCase(key)) {
                continue;
            }
            if (!isSellMultiplierActive(player, key)) {
                continue;
            }

            double value = valueSection.getDouble(key, 1D);
            if ("STACK".equalsIgnoreCase(mode)) {
                result = MathUtil.multiply(result, value);
                continue;
            }
            result = Math.max(result, value);
        }
        return result;
    }

    private static BigDecimal sumPrices(Map<AbstractSingleThing, BigDecimal> prices) {
        if (prices == null) {
            return BigDecimal.ZERO;
        }
        return prices.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private record SellModifierSlice(ItemStack itemStack,
                                     int tradeAmount,
                                     BigDecimal basePriceWeight) {
    }

    public static boolean isSellMultiplierActive(Player player, String key) {
        if (player == null || key == null || key.isEmpty() || UltimateShop.freeVersion) {
            return false;
        }
        if (!ConfigManager.configManager.getBoolean("sell.multiplier.enabled")) {
            return false;
        }
        ConfigurationSection conditionSection = ConfigManager.configManager.getSection("sell.multiplier.value-conditions." + key);
        if (conditionSection == null) {
            return false;
        }
        return new ObjectCondition(conditionSection).getAllBoolean(new ObjectThingRun(player));
    }

    public static Map<AbstractSingleThing, BigDecimal> sellAll(Player player, Inventory inventory, double multiplier) {
        return sellAll(player, ItemStorage.of(inventory), multiplier);
    }

    public static Map<AbstractSingleThing, BigDecimal> sellAll(Player player, ItemStorage storage, double multiplier) {
        if (storage.isEmpty()) {
            return new HashMap<>();
        }
        Map<AbstractSingleThing, BigDecimal> result = new HashMap<>();
        boolean hasActionExecuted = false;

        for (String shop : ConfigManager.configManager.shopConfigs.keySet()) {
            for (ObjectItem products :
                    ConfigManager.configManager
                            .getShop(shop)
                            .getProductListNotHidden(player)) {
                ProductTradeStatus status = SellProductMethod.startSell(storage, products, player, false,
                        false, true, hasActionExecuted, false, 1, multiplier);

                if (status.getStatus() == ProductTradeStatus.Status.DONE
                        && status.getGiveResult() != null) {
                    result.putAll(status.getGiveResult().getResultMap());
                }

                if (!products.getSellAction().isEmpty()) {
                    hasActionExecuted = true;
                }
            }
        }
        return result;
    }

    public static void sellAll(Player player,
                               Inventory inventory,
                               double multiplier,
                               Consumer<Map<AbstractSingleThing, BigDecimal>> callback) {
        Map<AbstractSingleThing, BigDecimal> result = new HashMap<>();
        sellAll(player, ItemStorage.of(inventory), null, multiplier,
                (product, status) -> result.putAll(status.getGiveResult().getResultMap()),
                () -> {
                    if (callback != null) {
                        callback.accept(result);
                    }
                });
    }

    public static void sellAll(Player player,
                               ItemStorage storage,
                               @Nullable List<String> ignoredItems,
                               double multiplier,
                               @Nullable BiConsumer<ObjectItem, ProductTradeStatus> onSold,
                               @Nullable Runnable onFinish) {
        if (storage.isEmpty() || player == null) {
            if (onFinish != null) {
                onFinish.run();
            }
            return;
        }
        List<ObjectItem> candidates = new ArrayList<>();
        for (String shop : ConfigManager.configManager.shopConfigs.keySet()) {
            for (ObjectItem product : ConfigManager.configManager.getShop(shop).getProductListNotHidden(player)) {
                if (ignoredItems == null || !ignoredItems.contains(shop + ";;" + product.getProduct())) {
                    candidates.add(product);
                }
            }
        }
        stepSellAll(player, storage, multiplier, candidates, 0, new boolean[]{false}, onSold, onFinish);
    }

    private static void stepSellAll(Player player,
                                    ItemStorage storage,
                                    double multiplier,
                                    List<ObjectItem> candidates,
                                    int startIndex,
                                    boolean[] hasActionExecuted,
                                    @Nullable BiConsumer<ObjectItem, ProductTradeStatus> onSold,
                                    @Nullable Runnable onFinish) {
        int index = startIndex;
        while (index < candidates.size()) {
            if (storage.isEmpty() || !player.isOnline()) {
                break;
            }
            ObjectItem product = candidates.get(index);
            int nextIndex = index + 1;
            boolean[] completedSync = new boolean[]{false};
            boolean[] asyncResumed = new boolean[]{false};
            SellProductMethod.startSell(
                    storage,
                    product,
                    player,
                    false,
                    false,
                    true,
                    hasActionExecuted[0],
                    false,
                    1,
                    multiplier,
                    status -> {
                        if (status.getStatus() == ProductTradeStatus.Status.DONE
                                && status.getGiveResult() != null
                                && onSold != null) {
                            onSold.accept(product, status);
                        }
                        if (!product.getSellAction().isEmpty()) {
                            hasActionExecuted[0] = true;
                        }
                        if (asyncResumed[0]) {
                            stepSellAll(player, storage, multiplier, candidates, nextIndex, hasActionExecuted, onSold, onFinish);
                        } else {
                            completedSync[0] = true;
                        }
                    });
            if (!completedSync[0]) {
                asyncResumed[0] = true;
                return;
            }
            index = nextIndex;
        }
        if (onFinish != null) {
            onFinish.run();
        }
    }

    public static void sellMainHandStack(Player player) {
        ItemStorage handStorage = createMainHandStorage(player);
        ObjectItem item = ShopHelper.getTargetItem(handStorage, player);
        if (item == null || item.getSellPrice().empty) {
            LanguageManager.languageManager.sendStringText(player, "error.result-empty");
            return;
        }
        SellProductMethod.startSell(handStorage, item, player, false, false, true, false, false, 1, 1, null);
    }

    public static ItemStorage createMainHandStorage(Player player) {
        return new ItemStorage() {
            @Override
            public ItemStack[] getStorageContents() {
                ItemStack handItem = player.getInventory().getItemInMainHand();
                if (handItem == null || handItem.getType().isAir()) {
                    return new ItemStack[1];
                }
                return new ItemStack[]{handItem.clone()};
            }

            @Override
            public void setStorageContents(ItemStack[] contents) {
                PlayerInventory inventory = player.getInventory();
                if (contents == null || contents.length == 0 || contents[0] == null || contents[0].getType().isAir()) {
                    inventory.setItemInMainHand(new ItemStack(Material.AIR));
                    return;
                }
                inventory.setItemInMainHand(contents[0].clone());
            }

            @Override
            public boolean isPlayerInventory() {
                return true;
            }
        };
    }

    @Nullable
    public static ObjectItem getUseTimesGroupLinkedProduct(String sharedGroup) {
        for (ObjectShop shop : ConfigManager.configManager.getShops()) {
            for (ObjectItem item : shop.getProductList()) {
                if (sharedGroup.equals(item.getSharedUseTimesKey())) {
                    return item;
                }
            }
        }
        return null;
    }

    @Nullable
    public static ObjectMenu getOpeningMenu(Player player) {
        return MenuStatusManager.menuStatusManager.getOpeningMenu(player);
    }

    public static ProductTradeStatus startBuy(Inventory inventory,
                                              ObjectItem item,
                                              Player player,
                                              boolean forceDisplayMessage,
                                              boolean notCost,
                                              int multi) {
        return BuyProductMethod.startBuy(ItemStorage.of(inventory), item, player, forceDisplayMessage, notCost, multi);
    }

    public static ProductTradeStatus startBuy(ItemStack[] contents,
                                              ObjectItem item,
                                              Player player,
                                              boolean forceDisplayMessage,
                                              boolean notCost,
                                              int multi) {
        return BuyProductMethod.startBuy(ItemStorage.of(contents), item, player, forceDisplayMessage, notCost, multi);
    }

    public static ProductTradeStatus startSell(Inventory inventory,
                                               ObjectItem item,
                                               Player player,
                                               boolean forceDisplayMessage,
                                               boolean notCost,
                                               boolean ableMaxSell,
                                               boolean sellAll,
                                               int multi,
                                               double multiplier) {
        return SellProductMethod.startSell(ItemStorage.of(inventory), item, player, forceDisplayMessage, notCost, ableMaxSell, sellAll, multi, multiplier);
    }

    public static ProductTradeStatus startSell(ItemStack[] contents,
                                               ObjectItem item,
                                               Player player,
                                               boolean forceDisplayMessage,
                                               boolean notCost,
                                               boolean ableMaxSell,
                                               boolean sellAll,
                                               int multi,
                                               double multiplier) {
        return SellProductMethod.startSell(ItemStorage.of(contents), item, player, forceDisplayMessage, notCost, ableMaxSell, sellAll, multi, multiplier);
    }
}
