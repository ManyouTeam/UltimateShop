package cn.superiormc.ultimateshop.gui.inv;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.api.ShopHelper;
import cn.superiormc.ultimateshop.gui.InvGUI;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.LanguageManager;
import cn.superiormc.ultimateshop.managers.MenuStatusManager;
import cn.superiormc.ultimateshop.objects.items.AbstractSingleThing;
import cn.superiormc.ultimateshop.objects.items.ItemStorage;
import cn.superiormc.ultimateshop.objects.items.ThingMode;
import cn.superiormc.ultimateshop.objects.items.prices.ObjectPrices;
import cn.superiormc.ultimateshop.utils.MathUtil;
import org.bukkit.entity.Player;
import org.bukkit.event.inventory.ClickType;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.ItemStack;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

public class SellAllGUI extends InvGUI {

    private SellAllGUI(Player owner) {
        super(owner);
    }

    @Override
    public void constructGUI() {
        title = ConfigManager.configManager.getStringWithLang(player, "menu.sell-all.title");
        if (Objects.isNull(inv)) {
            inv = UltimateShop.methodUtil.createNewInv(player, ConfigManager.configManager.getInt
                            ("menu.sell-all.size", 54), title, this);
        }
    }

    @Override
    public boolean clickEventHandle(Inventory inventory, ClickType type, int slot) {
        return ConfigManager.configManager.getIntList("menu.sell-all.black-slots").contains(slot);
    }

    @Override
    public boolean closeEventHandle(Inventory inventory) {
        if (runTask != null) {
            runTask.cancel();
        }
        if (player == null) {
            return true;
        }
        ItemStorage storage = ItemStorage.of(inv.getStorageContents());
        inv.clear();
        MenuStatusManager.menuStatusManager.holdSale(player, storage);
        List<String> ignored = ConfigManager.configManager.getStringList(player, "sell.sell-all.ignore-items");
        Map<AbstractSingleThing, BigDecimal> result = new HashMap<>();
        int[] soldAmount = new int[]{0};
        BigDecimal[] totals = new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO};
        Player target = player;
        ShopHelper.sellAll(target, storage, ignored, 1, (product, status) -> {
            result.putAll(status.getGiveResult().getResultMap());
            BigDecimal transactionTotal = status.getGiveResult().getResultMap().values().stream()
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            totals[1] = totals[1].add(transactionTotal);
            totals[0] = totals[0].add(status.getGiveResult().getOriginalTotal());
            soldAmount[0] = soldAmount[0] + status.getAmount() * product.getDisplayItemObject().getAmountPlaceholder(target);
        }, () -> {
            if (!result.isEmpty() && target.isOnline()) {
                BigDecimal finalMultiplier = totals[0].compareTo(BigDecimal.ZERO) <= 0
                        ? BigDecimal.ONE
                        : totals[1].divide(totals[0], 12, RoundingMode.HALF_UP);
                LanguageManager.languageManager.sendStringText(target, "start-sell-all", "amount", String.valueOf(soldAmount[0]),
                        "multiplier", MathUtil.toDisplayString(finalMultiplier),
                        "reward", ObjectPrices.getDisplayNameInLine(target, 1,
                                result, ThingMode.ALL, true
                        ));
            }
            MenuStatusManager.menuStatusManager.returnSale(target, storage);
        });
        return super.closeEventHandle(inventory);
    }

    @Override
    public boolean dragEventHandle(Map<Integer, ItemStack> newItems) {
        player.updateInventory();
        for (int i : newItems.keySet()) {
            if (ConfigManager.configManager.getIntList("menu.sell-all.black-slots").contains(i)) {
                return true;
            }
        }
        return false;
    }

    @Override
    public boolean getChangeable() {
        return true;
    }

    public static void openGUI(Player player) {
        SellAllGUI gui = new SellAllGUI(player);
        gui.openGUI(true);
    }
}
