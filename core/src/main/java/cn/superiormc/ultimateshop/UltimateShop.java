package cn.superiormc.ultimateshop;

import cn.superiormc.ultimateshop.database.DatabaseExecutor;
import cn.superiormc.ultimateshop.gui.arc.ArcMenuBridge;
import cn.superiormc.ultimateshop.managers.AbstractManager;
import cn.superiormc.ultimateshop.managers.ActionManager;
import cn.superiormc.ultimateshop.managers.BungeeCordManager;
import cn.superiormc.ultimateshop.managers.CacheManager;
import cn.superiormc.ultimateshop.managers.CommandManager;
import cn.superiormc.ultimateshop.managers.ConditionManager;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import cn.superiormc.ultimateshop.managers.DatabaseManager;
import cn.superiormc.ultimateshop.managers.DialogPackManager;
import cn.superiormc.ultimateshop.managers.DynamicCommandManager;
import cn.superiormc.ultimateshop.managers.ErrorManager;
import cn.superiormc.ultimateshop.managers.HookManager;
import cn.superiormc.ultimateshop.managers.InitManager;
import cn.superiormc.ultimateshop.managers.ItemManager;
import cn.superiormc.ultimateshop.managers.LanguageManager;
import cn.superiormc.ultimateshop.managers.LicenseManager;
import cn.superiormc.ultimateshop.managers.ListenerManager;
import cn.superiormc.ultimateshop.managers.MenuStatusManager;
import cn.superiormc.ultimateshop.managers.MinecraftResourceManager;
import cn.superiormc.ultimateshop.managers.PriceModifierManager;
import cn.superiormc.ultimateshop.managers.RedisSyncManager;
import cn.superiormc.ultimateshop.managers.SellChestManager;
import cn.superiormc.ultimateshop.managers.TaskManager;
import cn.superiormc.ultimateshop.managers.TransactionLoggerManager;
import cn.superiormc.ultimateshop.objects.caches.RandomPlaceholderResetTaskPool;
import cn.superiormc.ultimateshop.objects.caches.ResetTaskPool;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import cn.superiormc.ultimateshop.utils.PacketInventoryUtil;
import cn.superiormc.ultimateshop.utils.SpecialMethodUtil;
import cn.superiormc.ultimateshop.utils.TextUtil;

import org.bstats.bukkit.Metrics;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.plugin.java.JavaPlugin;

public final class UltimateShop extends JavaPlugin {

    public static UltimateShop instance;

    private Metrics metrics;

    public static final boolean freeVersion = true;

    public static SpecialMethodUtil methodUtil;

    public static boolean isFolia = false;

    public static boolean useGeyser = false;

    public static boolean usePacketEvents = false;

    public static int yearVersion;

    public static int majorVersion;

    public static int minorVersion;

    @Override
    public void onEnable() {
        instance = this;
        DatabaseExecutor.start();
        try {
            String[] versionParts = Bukkit.getBukkitVersion().split("-")[0].split("\\.");
            yearVersion = versionParts.length > 0 && versionParts[0].matches("\\d+") ? Integer.parseInt(versionParts[0]) : 1;
            majorVersion = versionParts.length > 1 && versionParts[1].matches("\\d+") ? Integer.parseInt(versionParts[1]) : 0;
            minorVersion = versionParts.length > 2 && versionParts[2].matches("\\d+") ? Integer.parseInt(versionParts[2]) : 0;
        } catch (Throwable throwable) {
            Bukkit.getConsoleSender().sendMessage(TextUtil.pluginPrefix() + " §cError: Can not get your Minecraft version! Default set to 1.0.0.");
        }
        if (CommonUtil.getClass("com.destroystokyo.paper.PaperConfig") && CommonUtil.getMinorVersion(18, 2)) {
            try {
                Class<?> paperClass = Class.forName("cn.superiormc.ultimateshop.paper.PaperMethodUtil");
                methodUtil = (SpecialMethodUtil) paperClass.getDeclaredConstructor().newInstance();
                TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fPaper is found, entering Paper plugin mode...");
            } catch (Throwable throwable) {
                Bukkit.getConsoleSender().sendMessage(TextUtil.pluginPrefix() + " §cError: The plugin seems break, please download it again from site.");
                Bukkit.getPluginManager().disablePlugin(this);
            }
        } else {
            try {
                Class<?> spigotClass = Class.forName("cn.superiormc.ultimateshop.spigot.SpigotMethodUtil");
                methodUtil = (SpecialMethodUtil) spigotClass.getDeclaredConstructor().newInstance();
                TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fSpigot is found, entering Spigot plugin mode...");
            } catch (Throwable throwable) {
                Bukkit.getConsoleSender().sendMessage(TextUtil.pluginPrefix() + " §cError: The plugin seems break, please download it again from site.");
                Bukkit.getPluginManager().disablePlugin(this);
            }
        }
        if (CommonUtil.getClass("io.papermc.paper.threadedregions.RegionizedServer")) {
            TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fFolia is found, enabled Folia compatibility feature!");
            TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §6Warning: Folia support is not fully test, major bugs maybe found! " +
                    "Please do not use in production environment!");
            isFolia = true;
        }
        new ErrorManager();
        new InitManager();
        new ActionManager();
        new ConditionManager();
        new DynamicCommandManager();
        new ConfigManager();
        new PriceModifierManager();
        new MinecraftResourceManager();
        new HookManager();
        new ItemManager();
        new LanguageManager();
        new DatabaseManager();
        new TransactionLoggerManager();
        new CacheManager();
        new CommandManager();
        new MenuStatusManager();
        new ArcMenuBridge();
        if (!UltimateShop.freeVersion && !UltimateShop.isFolia) {
            new SellChestManager();
        }
        new ListenerManager();
        new TaskManager();
        if (BungeeCordManager.enableThis()) {
            new BungeeCordManager();
        }
        if (RedisSyncManager.enableThis()) {
            new RedisSyncManager();
        }
        if (ConfigManager.configManager.getBoolean("menu.title-update.enabled") && UltimateShop.methodUtil.methodID().equals("paper") &&
                CommonUtil.checkPluginLoad("packetevents") && !UltimateShop.freeVersion) {
            usePacketEvents = true;
            new PacketInventoryUtil();
            TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fDynamic title enabled. Hooking into packetevents...");
        }
        new LicenseManager();
        new DialogPackManager();
        AbstractManager.initializeManagers();
        metrics = new Metrics(UltimateShop.instance, 20783);
        TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fYour server version is: " + yearVersion + "." + majorVersion + "." + minorVersion + "!");
        TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fPlugin is loaded. Author: PQguanfang.");
    }

    @Override
    public void onDisable() {
        AbstractManager.disableManagers();
        DatabaseExecutor.quiesce();
        TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fWaiting for all pending database task finished, this may freeze your server if your database is lost connection.");
        DatabaseExecutor.await();
        if (CacheManager.cacheManager.serverCache != null) {
            CacheManager.cacheManager.serverCache.shutCacheOnDisable(true);
        }
        for (Player player : Bukkit.getOnlinePlayers()) {
            CacheManager.cacheManager.saveObjectCacheOnDisable(player, true);
        }
        DatabaseManager.databaseManager.database.onClose();
        CacheManager.cacheManager.shutdown();
        RandomPlaceholderResetTaskPool.shutdown();
        ResetTaskPool.shutdown();
        DatabaseExecutor.shutdown();
        if (HookManager.hookManager.papi != null) {
            HookManager.hookManager.papi.unregister();
            HookManager.hookManager.papi = null;
        }
        if (RedisSyncManager.redisSyncManager != null) {
            RedisSyncManager.redisSyncManager.disable();
        }
        if (BungeeCordManager.bungeeCordManager != null) {
            BungeeCordManager.bungeeCordManager.disable();
        }
        if (metrics != null) {
            metrics.shutdown();
            metrics = null;
        }
        TextUtil.sendMessage(null, TextUtil.pluginPrefix() + " §fPlugin is disabled. Author: PQguanfang.");
    }
}
