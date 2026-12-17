package cn.superiormc.ultimateshop.methods;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.database.DatabaseExecutor;
import cn.superiormc.ultimateshop.listeners.SellStickListener;
import cn.superiormc.ultimateshop.managers.AbstractManager;
import cn.superiormc.ultimateshop.managers.BungeeCordManager;
import cn.superiormc.ultimateshop.managers.CacheManager;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.DialogPackManager;
import cn.superiormc.ultimateshop.managers.ItemManager;
import cn.superiormc.ultimateshop.managers.LanguageManager;
import cn.superiormc.ultimateshop.managers.PriceModifierManager;
import cn.superiormc.ultimateshop.managers.RedisSyncManager;
import cn.superiormc.ultimateshop.managers.SellChestManager;
import cn.superiormc.ultimateshop.managers.TaskManager;
import cn.superiormc.ultimateshop.managers.TransactionLoggerManager;
import cn.superiormc.ultimateshop.objects.menus.ObjectMenu;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

public class ReloadPlugin {

    public static void reload(CommandSender sender) {
        LanguageManager.languageManager.sendStringText(sender, "plugin.reloading");
        UltimateShop.instance.reloadConfig();
        AbstractManager.reloadManagers();
        DatabaseExecutor.quiesce();
        try {
            DatabaseExecutor.await();
            for (Player player : Bukkit.getOnlinePlayers()) {
                if (!UltimateShop.freeVersion) {
                    SellStickListener.playerList.remove(player);
                }
                CacheManager.cacheManager.saveObjectCacheOnDisable(player, false);
            }
            if (CacheManager.cacheManager.serverCache != null) {
                CacheManager.cacheManager.serverCache.shutCacheOnDisable(false);
            }
            CacheManager.cacheManager.shutdown();
            ObjectMenu.commonMenus.clear();
            ObjectMenu.notCommonMenuNames.clear();
            new ConfigManager();
            PriceModifierManager.priceModifierManager.loadPriceModifiers();
            new TransactionLoggerManager();
            new ItemManager();
            new LanguageManager();
        } finally {
            DatabaseExecutor.resume();
        }
        new CacheManager();
        new TaskManager();
        if (RedisSyncManager.redisSyncManager != null) {
            RedisSyncManager.redisSyncManager.disable();
        }
        if (BungeeCordManager.bungeeCordManager != null) {
            BungeeCordManager.bungeeCordManager.disable();
        }
        if (BungeeCordManager.enableThis()) {
            new BungeeCordManager();
        }
        if (RedisSyncManager.enableThis()) {
            new RedisSyncManager();
        }
        if (SellChestManager.sellChestManager != null) {
            SellChestManager.sellChestManager.restoreHologramsAfterReload();
        }
        AbstractManager.initializeManagers();
        if (DialogPackManager.dialogPackManager != null) {
            DialogPackManager.dialogPackManager.regenerate(null, null);
        }
        LanguageManager.languageManager.sendStringText(sender, "plugin.reloaded");
    }
}
