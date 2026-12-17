package cn.superiormc.ultimateshop.utils;

import cn.superiormc.ultimateshop.gui.GUIStatus;
import cn.superiormc.ultimateshop.managers.BungeeCordManager;
import cn.superiormc.ultimateshop.managers.MenuStatusManager;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

public class CommandUtil {

    private static final Map<UUID, SchedulerUtil> guiUpdateTask = new ConcurrentHashMap<>();

    private static final AtomicBoolean priceRefreshQueued = new AtomicBoolean();

    public static void refreshPrices() {
        if (!priceRefreshQueued.compareAndSet(false, true)) {
            return;
        }
        SchedulerUtil.runTaskLater(() -> {
            priceRefreshQueued.set(false);
            if (BungeeCordManager.bungeeCordManager == null) {
                return;
            }
            for (Player player : Bukkit.getOnlinePlayers()) {
                GUIStatus status = MenuStatusManager.menuStatusManager.getGUIStatus(player);
                if (status == null || status.getGUI() == null || status.getStatus() == GUIStatus.Status.ALREADY_IN_COOLDOWN) {
                    continue;
                }
                SchedulerUtil.runSync(player, () -> {
                    if (player.isOnline() && status == MenuStatusManager.menuStatusManager.getGUIStatus(player)) {
                        status.getGUI().updateGUI();
                    }
                });
            }
        }, 2L);
    }

    public static void updateGUI(Player player) {
        if (player == null) {
            Bukkit.getOnlinePlayers().forEach(CommandUtil::updateGUI);
            return;
        }

        GUIStatus guiStatus = MenuStatusManager.menuStatusManager.getGUIStatus(player);
        if (guiStatus == null || guiStatus.getGUI() == null) {
            return;
        }

        UUID playerUUID = player.getUniqueId();
        SchedulerUtil task = guiUpdateTask.remove(playerUUID);
        if (task != null) {
            task.cancel();
        }
        guiUpdateTask.put(playerUUID,
                SchedulerUtil.runTaskLater(() -> {
                    GUIStatus currentStatus = MenuStatusManager.menuStatusManager.getGUIStatus(player);
                    if (currentStatus != null && currentStatus.getGUI() != null) {
                        currentStatus.getGUI().updateGUI();
                    }
                    guiUpdateTask.remove(playerUUID);
                }, 20L));
    }

    public static void cancelGUIUpdate(Player player) {
        SchedulerUtil task = guiUpdateTask.remove(player.getUniqueId());
        if (task != null) {
            task.cancel();
        }
    }
}
