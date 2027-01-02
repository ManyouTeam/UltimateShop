package cn.superiormc.ultimateshop.listeners;

import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.LanguageManager;
import cn.superiormc.ultimateshop.methods.Dupe;
import io.papermc.paper.event.player.PlayerInventorySlotChangeEvent;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.inventory.InventoryType;
import org.bukkit.inventory.InventoryView;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.PlayerInventory;

public class DupeListener implements Listener {

    @EventHandler
    public void onCheckChange(PlayerInventorySlotChangeEvent event) {
        ItemStack item = event.getNewItemStack();
        if (!Dupe.isGuiDisplayItem(item) || !ConfigManager.configManager.getBoolean("menu.anti-dupe-checker")) {
            return;
        }

        if (!matchesPlayerSlot(event, item)) {
            return;
        }
        Player player = event.getPlayer();
        player.getInventory().setItem(event.getSlot(), null);
        LanguageManager.languageManager.sendStringText(player, "dupe-removed");
    }

    private static boolean matchesPlayerSlot(PlayerInventorySlotChangeEvent event, ItemStack item) {
        Player player = event.getPlayer();
        if (!player.isOnline()) {
            return false;
        }
        PlayerInventory inventory = player.getInventory();
        InventoryView view = player.getOpenInventory();
        int rawSlot = event.getRawSlot();
        int slot = event.getSlot();
        int topSize = view.getTopInventory().getSize();
        boolean personal = view.getType() == InventoryType.CRAFTING || view.getType() == InventoryType.CREATIVE;
        int playerSlots = personal ? 41 : 36;
        // Only the converted slot identifies the item, even when identical equipment is worn.
        return inventory.equals(view.getBottomInventory())
                && rawSlot >= topSize && rawSlot < topSize + playerSlots
                && slot >= 0 && slot < playerSlots && item.equals(inventory.getItem(slot));
    }
}
