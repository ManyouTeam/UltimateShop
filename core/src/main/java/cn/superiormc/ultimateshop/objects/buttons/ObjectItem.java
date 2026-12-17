package cn.superiormc.ultimateshop.objects.buttons;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.gui.arc.ArcMenuBridge;
import cn.superiormc.ultimateshop.gui.inv.BuyMoreGUI;
import cn.superiormc.ultimateshop.gui.inv.CommonGUI;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.ErrorManager;
import cn.superiormc.ultimateshop.methods.Product.BuyProductMethod;
import cn.superiormc.ultimateshop.methods.Product.SellProductMethod;
import cn.superiormc.ultimateshop.methods.ProductTradeStatus;
import cn.superiormc.ultimateshop.objects.ObjectSharedUseTimes;
import cn.superiormc.ultimateshop.objects.ObjectShop;
import cn.superiormc.ultimateshop.objects.ObjectThingRun;
import cn.superiormc.ultimateshop.objects.buttons.subobjects.ObjectDisplayItem;
import cn.superiormc.ultimateshop.objects.buttons.subobjects.ObjectDisplayItemStack;
import cn.superiormc.ultimateshop.objects.buttons.subobjects.ObjectItemConfig;
import cn.superiormc.ultimateshop.objects.caches.UseTimesStorageKey;
import cn.superiormc.ultimateshop.objects.items.ObjectAction;
import cn.superiormc.ultimateshop.objects.items.ObjectCondition;
import cn.superiormc.ultimateshop.objects.items.ObjectLimit;
import cn.superiormc.ultimateshop.objects.items.prices.ObjectPrices;
import cn.superiormc.ultimateshop.objects.items.prices.PriceMode;
import cn.superiormc.ultimateshop.objects.items.products.ObjectProducts;
import cn.superiormc.ultimateshop.objects.menus.MenuSender;
import cn.superiormc.ultimateshop.objects.menus.ObjectMoreMenu;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.ItemUtil;
import cn.superiormc.ultimateshop.utils.TextUtil;

import org.bukkit.Material;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.entity.Player;
import org.bukkit.event.inventory.ClickType;
import org.bukkit.inventory.ItemStack;

import java.util.List;

public class ObjectItem extends AbstractButton {

    private final ObjectShop shop;

    private ObjectDisplayItem displayItem;

    private ObjectPrices buyPrice;

    private ObjectPrices sellPrice;

    private ObjectProducts reward;

    private ObjectAction buyAction;

    private ObjectAction sellAction;

    private ObjectAction failAction;

    private ObjectCondition buyCondition;

    private ObjectCondition sellCondition;

    private ObjectCondition displayCondition;

    private ObjectLimit buyLimit;

    private ObjectLimit sellLimit;

    private ObjectMoreMenu buyMoreMenu;

    private String sharedUseTimesKey;

    private ObjectSharedUseTimes sharedUseTimes;

    private boolean buyMore;

    private boolean hideMessage;

    private boolean allowFavourite;

    private final ObjectItemConfig itemConfig;

    private final int defaultBuyAmount;

    private final int defaultSellAmount;

    private final int buyTimesIncrement;

    private final int sellTimesIncrement;

    public final boolean empty;

    private final boolean enableSellAll;

    private final boolean priceModifierEnabled;

    private final ObjectPrices unavailableSellPrice = new ObjectPrices();

    public ObjectItem(ObjectShop shop, ConfigurationSection originalConfig) {
        super(originalConfig);
        this.shop = shop;
        this.type = ButtonType.SHOP;
        this.itemConfig = new ObjectItemConfig(this, originalConfig);
        this.defaultBuyAmount = parseDefaultTradeAmount(itemConfig.getString("default-buy-amount"),
            1, originalConfig.getCurrentPath() + ".default-buy-amount");
        this.defaultSellAmount = parseDefaultTradeAmount(itemConfig.getString("default-sell-amount"),
            1, originalConfig.getCurrentPath() + ".default-sell-amount");
        this.buyTimesIncrement = readTradeTimesIncrement("buy-times-increment");
        this.sellTimesIncrement = readTradeTimesIncrement("sell-times-increment");
        this.enableSellAll = itemConfig.getBoolean("sell-all", true);
        this.priceModifierEnabled = itemConfig.getBoolean("price-modifier", false);
        initSharedUseTimes();
        initReward();
        initBuyPrice();
        initSellPrice();
        initBuyAction();
        initSellAction();
        initFailAction();
        initBuyCondition();
        initSellCondition();
        initDisplayCondition();
        initBuyLimit();
        initSellLimit();
        initFixedStatus();
        if (getBuyMore()) {
            initBuyMoreMenu();
        }
        initDisplayItem();
        this.empty = reward.empty && buyPrice.empty && sellPrice.empty;
    }

    private void initSharedUseTimes() {
        String sharedGroup = itemConfig.getString("shared-use-times");
        if (sharedGroup == null) {
            sharedGroup = itemConfig.getString("use-times-group");
        }
        if (sharedGroup == null) {
            return;
        }
        sharedUseTimesKey = sharedGroup.trim();
        sharedUseTimes = ConfigManager.configManager.getSharedUseTimes(sharedGroup);
    }

    private void initDisplayItem() {
        displayItem = new ObjectDisplayItem(itemConfig.getConfigurationSection("display-item"),
            itemConfig.getConfigurationSection(ConfigManager.configManager.getString("conditions.display-item-key")),
            this);
    }

    private void initReward() {
        if (itemConfig.getConfigurationSection("products") == null) {
            reward = new ObjectProducts();
            return;
        }
        reward = new ObjectProducts(itemConfig.getConfigurationSection("products"),
            itemConfig.getString("product-mode", "ANY"),
            this);
    }

    private void initBuyPrice() {
        if (itemConfig.getConfigurationSection("buy-prices") == null) {
            if (itemConfig.getConfigurationSection("prices") == null) {
                buyPrice = new ObjectPrices();
            } else {
                buyPrice = new ObjectPrices(itemConfig.getConfigurationSection("prices"),
                    itemConfig.getString("price-mode", "ANY"),
                    this,
                    PriceMode.BUY);
            }
            return;
        }
        buyPrice = new ObjectPrices(itemConfig.getConfigurationSection("buy-prices"),
            itemConfig.getString("price-mode", "ANY"),
            this,
            PriceMode.BUY);
    }

    private void initSellPrice() {
        if (itemConfig.getConfigurationSection("sell-prices") == null) {
            if (itemConfig.getConfigurationSection("prices") == null) {
                sellPrice = new ObjectPrices();
            } else {
                sellPrice = new ObjectPrices(itemConfig.getConfigurationSection("prices"),
                    itemConfig.getString("price-mode", "ANY"),
                    this,
                    PriceMode.SELL);
            }
            return;
        }
        sellPrice = new ObjectPrices(itemConfig.getConfigurationSection("sell-prices"),
            itemConfig.getString("price-mode", "ANY"),
            this,
            PriceMode.SELL);
    }

    private void initBuyAction() {
        buyAction = new ObjectAction(itemConfig.getActionOrConditionSection("buy-actions"), this);
    }

    private void initSellAction() {
        sellAction = new ObjectAction(itemConfig.getActionOrConditionSection("sell-actions"), this);
    }

    private void initFailAction() {
        failAction = new ObjectAction(itemConfig.getActionOrConditionSection("fail-actions"), this);
    }

    private void initBuyLimit() {
        if (getLocalOrSharedUseTimesSection("limits") == null) {
            if (getLocalOrSharedUseTimesSection("buy-limits") == null) {
                buyLimit = new ObjectLimit();
            } else {
                buyLimit = new ObjectLimit(getLocalOrSharedUseTimesSection("buy-limits"),
                    getLocalOrSharedUseTimesSection("buy-limits-conditions"),
                    this);
            }
            return;
        }
        buyLimit = new ObjectLimit(getLocalOrSharedUseTimesSection("limits"),
            getLocalOrSharedUseTimesSection("limits-conditions"),
            this);
    }

    private void initSellLimit() {
        if (getLocalOrSharedUseTimesSection("limits") == null) {
            if (getLocalOrSharedUseTimesSection("sell-limits") == null) {
                sellLimit = new ObjectLimit();
            } else {
                sellLimit = new ObjectLimit(getLocalOrSharedUseTimesSection("sell-limits"),
                    getLocalOrSharedUseTimesSection("sell-limits-conditions"),
                    this);
            }
            return;
        }
        sellLimit = buyLimit;
    }

    private void initFixedStatus() {
        buyMore = itemConfig.getBoolean("buy-more", shop.getShopConfig().getBoolean("settings.buy-more", true));
        hideMessage = itemConfig.getBoolean("hide-message", shop.getShopConfig().getBoolean("settings.hide-message", true));
        if (itemConfig.containsInItem("allow-favourite")) {
            allowFavourite = itemConfig.getBoolean("allow-favourite", true);
            return;
        }
        if (itemConfig.containsInItem("allow-favorite")) {
            allowFavourite = itemConfig.getBoolean("allow-favorite", true);
            return;
        }
        allowFavourite = shop.isAllowFavourite();
    }

    private void initBuyMoreMenu() {
        ConfigurationSection buyMoreSection = itemConfig.getConfigurationSection("buy-more-menu");
        if (buyMoreSection == null) {
            if (buyPrice.empty) {
                if (!sellPrice.empty) {
                    buyMoreMenu = new ObjectMoreMenu(ConfigManager.configManager.getSection("menu.buy-more-menu.only-sell"), this);
                } else {
                    buyMore = false;
                }
            } else if (sellPrice.empty) {
                buyMoreMenu = new ObjectMoreMenu(ConfigManager.configManager.getSection("menu.buy-more-menu.only-buy"), this);
            } else {
                buyMoreMenu = new ObjectMoreMenu(ConfigManager.configManager.getSection("menu.buy-more-menu.default"), this);
            }
        } else {
            buyMoreMenu = new ObjectMoreMenu(buyMoreSection, this);
        }
    }

    private void initBuyCondition() {
        ConfigurationSection section = itemConfig.getActionOrConditionSection("conditions");
        if (section == null) {
            section = itemConfig.getActionOrConditionSection("buy-conditions");
        }
        buyCondition = new ObjectCondition(section, this);
    }

    private void initSellCondition() {
        ConfigurationSection section = itemConfig.getActionOrConditionSection("conditions");
        if (section == null) {
            section = itemConfig.getActionOrConditionSection("sell-conditions");
        }
        sellCondition = new ObjectCondition(section, this);
    }

    private void initDisplayCondition() {
        ConfigurationSection section = itemConfig.getActionOrConditionSection("display-conditions");
        displayCondition = new ObjectCondition(section, this);
    }

    public boolean isEnableSellAll() {
        return enableSellAll;
    }

    public boolean isPriceModifierEnabled() {
        return priceModifierEnabled;
    }

    public boolean openPriceModifierMenu(Player player) {
        if (!priceModifierEnabled || !ConfigManager.configManager.getBoolean(
            "sell.price-modifier.item-sell-menu.enabled")) {
            return false;
        }
        String itemSellMenu = ConfigManager.configManager.getString(
            "sell.price-modifier.item-sell-menu.menu", "");
        if (itemSellMenu.isEmpty()) {
            return false;
        }
        CommonGUI.openGUI(player, itemSellMenu, false, true);
        return true;
    }

    private boolean shouldOpenPriceModifierMenu(String clickAction) {
        if ("sell".equals(clickAction) || "sell-all".equals(clickAction)) {
            return true;
        }
        return "buy-or-sell".equals(clickAction) && buyPrice.empty && !sellPrice.empty;
    }

    public String getDisplayName(Player player) {
        return getDisplayName(player, true);
    }

    public String getDisplayName(Player player, boolean useSprite) {
        if (itemConfig.getString("display-name") == null) {
            if (useSprite && !UltimateShop.freeVersion && ConfigManager.configManager.getBoolean("display-item.auto-use-sprite-item-name") && !CommonUtil.isBedrockPlayer(player)) {
                String sprite = displayItem.getDisplayItem(player).getSprite();
                if (sprite != null) {
                    return sprite;
                }
            }
            return ItemUtil.getItemName(displayItem.getDisplayItem(player).getItemStack());
        }
        return TextUtil.withPAPI(itemConfig.getString("display-name"), player);
    }

    public ObjectPrices getBuyPrice() {
        if (buyPrice == null) {
            return new ObjectPrices();
        }
        return buyPrice;
    }

    public ObjectPrices getSellPrice() {
        if (priceModifierEnabled) {
            return unavailableSellPrice;
        }
        return getRawSellPrice();
    }

    public ObjectPrices getRawSellPrice() {
        if (sellPrice == null) {
            return new ObjectPrices();
        }
        return sellPrice;
    }

    public ObjectPrices getDisplaySellPrice() {
        return getRawSellPrice();
    }

    public boolean usesSharedPrice(String id) {
        return getBuyPrice().usesSharedPrice(id) || getDisplaySellPrice().usesSharedPrice(id);
    }

    public ObjectProducts getReward() {
        if (reward == null) {
            return new ObjectProducts();
        }
        return reward;
    }

    public ObjectAction getBuyAction() {
        return buyAction;
    }

    public ObjectAction getSellAction() {
        return sellAction;
    }

    public ObjectAction getFailAction() {
        return failAction;
    }

    private int readTradeTimesIncrement(String key) {
        String configured = itemConfig.getString(key);
        if (configured == null) {
            return 1;
        }
        try {
            int increment = Integer.parseInt(configured);
            if (increment > 0) {
                return increment;
            }
        } catch (NumberFormatException ignored) {
            // Invalid values are reported below.
        }
        ErrorManager.errorManager.sendErrorMessage("§cError: " + itemConfig.getSection().getCurrentPath()
                + "." + key + " must be a positive integer.");
        return 1;
    }

    public int getBuyTimesIncrement() {
        return buyTimesIncrement;
    }

    public int getSellTimesIncrement() {
        return sellTimesIncrement;
    }

    public int getPlayerBuyLimit(Player player) {
        ObjectLimit tempVal1 = buyLimit;
        if (buyLimit == null) {
            return -1;
        }
        return tempVal1.getPlayerLimits(player);
    }

    public int getPlayerSellLimit(Player player) {
        ObjectLimit tempVal1 = sellLimit;
        if (sellLimit == null) {
            return -1;
        }
        return tempVal1.getPlayerLimits(player);
    }

    public int getServerBuyLimit(Player player) {
        ObjectLimit tempVal1 = buyLimit;
        if (buyLimit == null) {
            return -1;
        }
        return tempVal1.getServerLimits(player);
    }

    public int getServerSellLimit(Player player) {
        ObjectLimit tempVal1 = sellLimit;
        if (sellLimit == null) {
            return -1;
        }
        return tempVal1.getServerLimits(player);
    }

    public ConfigurationSection getItemConfig() {
        return itemConfig.getSection();
    }

    public String getProduct() {
        return itemConfig.getSection().getName();
    }

    public String getShop() {
        return shop.getShopName();
    }

    public ObjectShop getShopObject() {
        return shop;
    }

    private ConfigurationSection getLocalOrSharedUseTimesSection(String path) {
        ConfigurationSection tempVal1 = itemConfig.getConfigurationSection(path);
        if (tempVal1 != null) {
            return tempVal1;
        }
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesSection(path);
        }
        return null;
    }

    public UseTimesStorageKey getUseTimesStorageKey() {
        if (sharedUseTimesKey != null) {
            return new UseTimesStorageKey(UseTimesStorageKey.SHARED_SHOP_ID, sharedUseTimesKey);
        }
        return new UseTimesStorageKey(getShop(), getProduct());
    }

    public String getSharedUseTimesKey() {
        return sharedUseTimesKey;
    }

    public String getUseTimesStorageShop() {
        return getUseTimesStorageKey().shop();
    }

    public String getUseTimesStorageProduct() {
        return getUseTimesStorageKey().product();
    }

    @Override
    public boolean canDisplay(MenuSender menuSender) {
        if (menuSender == null || menuSender.getPlayer() == null) {
            return true;
        }
        return displayCondition == null || displayCondition.getAllBoolean(new ObjectThingRun(menuSender.getPlayer()));
    }

    @Override
    public void clickEvent(ClickType type, Player player) {
        clickEvent(type, player, defaultBuyAmount, defaultSellAmount);
    }

    public int getDefaultBuyAmount() {
        return defaultBuyAmount;
    }

    public int getDefaultSellAmount() {
        return defaultSellAmount;
    }

    public static int parseDefaultTradeAmount(String value, int fallback, String path) {
        if (value == null) {
            return fallback;
        }
        try {
            if (value.matches("[0-9]+")) {
                int amount = Integer.parseInt(value);
                if (amount > 0 && amount < 10000) {
                    return amount;
                }
            }
        } catch (NumberFormatException ignored) {
            // Out-of-range values use the same fallback as other invalid values.
        }
        ErrorManager.errorManager.sendErrorMessage("§cError: Invalid default trade amount at " + path +
            ": " + value + ". Expected an integer from 1 to 9999; using 1.");
        return 1;
    }

    public void clickEvent(ClickType type, Player player, int buyAmount, int sellAmount) {
        clickEvent(type, player, buyAmount, sellAmount, this);
    }

    public void clickEvent(ClickType type, Player player, int buyAmount, int sellAmount, AbstractButton source) {
        executeClickAction(ConfigManager.configManager.getClickAction(type, source, player),
            type, player, buyAmount, sellAmount);
    }

    public void executeClickAction(String actionId, ClickType type, Player player,
        int buyAmount, int sellAmount) {
        if (empty) {
            return;
        }
        boolean b = ConfigManager.configManager.getBoolean("placeholder.click.enabled");

        if (shouldOpenPriceModifierMenu(actionId) && openPriceModifierMenu(player)) {
            return;
        }
        switch (actionId) {
            case "buy":
                if (!buyPrice.empty) {
                    BuyProductMethod.startBuy(this, player, !b, false, buyAmount, result -> {
                        if (result.getStatus() != ProductTradeStatus.Status.DONE) {
                            failAction.runAllActions(new ObjectThingRun(player, type, result.getStatus()));
                        }
                    });
                }
                return;
            case "sell":
                if (!sellPrice.empty) {
                    SellProductMethod.startSell(this, player, !b, false, sellAmount, result -> {
                        if (result.getStatus() != ProductTradeStatus.Status.DONE) {
                            failAction.runAllActions(new ObjectThingRun(player, type, result.getStatus()));
                        }
                    });
                }
                return;
            case "buy-or-sell":
                if (buyPrice.empty && !sellPrice.empty) {
                    SellProductMethod.startSell(this, player, !b, false, sellAmount, result -> {
                        if (result.getStatus() != ProductTradeStatus.Status.DONE) {
                            failAction.runAllActions(new ObjectThingRun(player, type, result.getStatus()));
                        }
                    });
                } else if (!buyPrice.empty) {
                    BuyProductMethod.startBuy(this, player, !b, false, buyAmount, result -> {
                        if (result.getStatus() != ProductTradeStatus.Status.DONE) {
                            failAction.runAllActions(new ObjectThingRun(player, type, result.getStatus()));
                        }
                    });
                }
                return;
            case "sell-all":
                if (!sellPrice.empty && isEnableSellAll()) {
                    SellProductMethod.startSell(this, player, !b, false, true, 1, result -> {
                        if (result.getStatus() != ProductTradeStatus.Status.DONE) {
                            failAction.runAllActions(new ObjectThingRun(player, type, result.getStatus()));
                        }
                    });
                }
                return;
            case "select-amount" :
            if (getBuyMore()) {
                if (ArcMenuBridge.arcMenuBridge.openInfo(player, this)) {
                    return;
                }
                BuyMoreGUI.openGUI(player, this);
            }
            return;
        }
        if (!UltimateShop.freeVersion) {
            ObjectAction action = new ObjectAction(
                ConfigManager.configManager.getSection("menu.click-event-actions." + actionId),
                this);
            action.runAllActions(new ObjectThingRun(player, type, buyAmount, sellAmount), result -> {
                if (result.getStatus() != ProductTradeStatus.Status.DONE) {
                    failAction.runAllActions(new ObjectThingRun(player, type, result.getStatus()));
                }
            });
        }
        super.clickEvent(type, player);
    }

    @Override
    public ObjectDisplayItemStack getDisplayItem(Player player, int multi) {
        if (displayItem == null) {
            return ObjectDisplayItemStack.getAir();
        }
        return displayItem.getDisplayItem(player, multi);
    }

    public ItemStack getDisplayItem(Player player) {
        if (displayItem == null) {
            return new ItemStack(Material.AIR);
        }
        return displayItem.getDisplayItem(player).getItemStack();
    }

    public ObjectDisplayItem getDisplayItemObject() {
        return displayItem;
    }

    public boolean getBuyCondition(Player player, int multi) {
        if (buyCondition == null) {
            return true;
        }
        return buyCondition.getAllBoolean(new ObjectThingRun(player, multi));
    }

    public boolean getSellCondition(Player player, int multi) {
        if (sellCondition == null) {
            return true;
        }
        return sellCondition.getAllBoolean(new ObjectThingRun(player, multi));
    }

    public boolean getBuyMore() {
        return buyMore;
    }

    public ObjectMoreMenu getBuyMoreMenu() {
        return buyMoreMenu;
    }

    public List<String> getAddLore(Player player) {
        List<String> resultString = itemConfig.getStringList("add-lore");
        if (resultString.isEmpty()) {
            return ConfigManager.configManager.getStringList(player, "display-item.add-lore");
        } else {
            return resultString;
        }
    }

    public String getBuyTimesResetMode() {
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesStringOrDefault("buy-times-reset-mode",
                "buy-limits-reset-mode",
                ConfigManager.configManager.getString("use-times.default-reset-mode", "NEVER"));
        }
        if (itemConfig.getString("buy-limits-reset-mode") != null) {
            return itemConfig.getString("buy-limits-reset-mode");
        } else if (itemConfig.getString("buy-times-reset-mode") != null) {
            return itemConfig.getString("buy-times-reset-mode");
        }
        return ConfigManager.configManager.getString("use-times.default-reset-mode", "NEVER");
    }

    public String getBuyTimesResetTime() {
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesStringOrDefault("buy-times-reset-time",
                "buy-limits-reset-time",
                ConfigManager.configManager.getString("use-times.default-reset-time", "00:00:00"));
        }
        if (itemConfig.getString("buy-limits-reset-time") != null) {
            return itemConfig.getString("buy-limits-reset-time");
        } else if (itemConfig.getString("buy-times-reset-time") != null) {
            return itemConfig.getString("buy-times-reset-time");
        }
        return ConfigManager.configManager.getString("use-times.default-reset-time", "00:00:00");
    }

    public String getBuyTimesResetFormat() {
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesStringOrDefault("buy-times-reset-time-format",
                ConfigManager.configManager.getString("use-times.default-reset-time-format", "yyyy-MM-dd HH:mm:ss"));
        }
        if (itemConfig.getString("buy-times-reset-time-format") != null) {
            return itemConfig.getString("buy-times-reset-time-format");
        }
        return ConfigManager.configManager.getString("use-times.default-reset-time-format", "yyyy-MM-dd HH:mm:ss");
    }

    public int getBuyTimesResetValue(Player player) {
        if (UltimateShop.freeVersion) {
            return 0;
        }
        if (sharedUseTimes != null) {
            int value = sharedUseTimes.getSharedUseTimesIntWithPAPI(player, "buy-times-reset-value");
            if (value > 0) {
                return value;
            }
            return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-reset-value", "0");
        }
        int value = itemConfig.getIntWithPAPI(player, "buy-times-reset-value", "-1");
        if (value > 0) {
            return value;
        }
        return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-reset-value", "0");
    }

    public int getBuyTimesMaxValue(Player player) {
        if (UltimateShop.freeVersion) {
            return -1;
        }
        if (sharedUseTimes != null) {
            int value = sharedUseTimes.getSharedUseTimesIntWithPAPI(player, "buy-times-max-value");
            if (value > 0) {
                return value;
            }
            return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-max-value", "-1");
        }
        int value = itemConfig.getIntWithPAPI(player, "buy-times-max-value", "-1");
        if (value > 0) {
            return value;
        }
        return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-max-value", "-1");
    }

    public String getSellTimesResetMode() {
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesStringOrDefault("sell-times-reset-mode",
                "sell-limits-reset-mode",
                ConfigManager.configManager.getString("use-times.default-reset-mode", "NEVER"));
        }
        if (itemConfig.getString("sell-limits-reset-mode") != null) {
            return itemConfig.getString("sell-limits-reset-mode");
        } else if (itemConfig.getString("sell-times-reset-mode") != null) {
            return itemConfig.getString("sell-times-reset-mode");
        }
        return ConfigManager.configManager.getString("use-times.default-reset-mode", "NEVER");
    }

    public String getSellTimesResetTime() {
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesStringOrDefault("sell-times-reset-time",
                "sell-limits-reset-time",
                ConfigManager.configManager.getString("use-times.default-reset-time", "00:00:00"));
        }
        if (itemConfig.getString("sell-limits-reset-time") != null) {
            return itemConfig.getString("sell-limits-reset-time");
        } else if (itemConfig.getString("sell-times-reset-time") != null) {
            return itemConfig.getString("sell-times-reset-time");
        }
        return ConfigManager.configManager.getString("use-times.default-reset-time", "00:00:00");
    }

    public String getSellTimesResetFormat() {
        if (sharedUseTimes != null) {
            return sharedUseTimes.getSharedUseTimesStringOrDefault("sell-times-reset-time-format",
                ConfigManager.configManager.getString("use-times.default-reset-time-format", "yyyy-MM-dd HH:mm:ss"));
        }
        if (itemConfig.getString("sell-times-reset-time-format") != null) {
            return itemConfig.getString("sell-times-reset-time-format");
        }
        return ConfigManager.configManager.getString("use-times.default-reset-time-format", "yyyy-MM-dd HH:mm:ss");
    }

    public int getSellTimesResetValue(Player player) {
        if (UltimateShop.freeVersion) {
            return 0;
        }
        if (sharedUseTimes != null) {
            int value = sharedUseTimes.getSharedUseTimesIntWithPAPI(player, "sell-times-reset-value");
            if (value > 0) {
                return value;
            }
            return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-reset-value", "0");
        }
        int value = itemConfig.getIntWithPAPI(player, "sell-times-reset-value", "-1");
        if (value > 0) {
            return value;
        }
        return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-reset-value", "0");
    }

    public int getSellTimesMaxValue(Player player) {
        if (UltimateShop.freeVersion) {
            return -1;
        }
        if (sharedUseTimes != null) {
            int value = sharedUseTimes.getSharedUseTimesIntWithPAPI(player, "sell-times-max-value");
            if (value > 0) {
                return value;
            }
            return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-max-value", "-1");
        }
        int value = itemConfig.getIntWithPAPI(player, "sell-times-max-value", "-1");
        if (value > 0) {
            return value;
        }
        return ConfigManager.configManager.getIntWithPAPI(player, "use-times.default-max-value", "-1");
    }

    public boolean getHideMessage() {
        return hideMessage;
    }

    public boolean isAllowFavourite() {
        return allowFavourite;
    }

    @Override
    public String toString() {
        return "Shop: " + shop.getShopName() + " Product: " + itemConfig.getSection().getName();
    }
}
