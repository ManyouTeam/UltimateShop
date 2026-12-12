package cn.superiormc.ultimateshop.paper.adapts.v1_21_5;

import cn.superiormc.ultimateshop.paper.adapts.ComponentCodec;
import cn.superiormc.ultimateshop.paper.adapts.PaperComponentAdapter;
import cn.superiormc.ultimateshop.utils.CommonUtil;
import io.papermc.paper.datacomponent.DataComponentTypes;
import net.kyori.adventure.key.Key;
import org.bukkit.NamespacedKey;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;

public class BreakSoundCodec implements ComponentCodec {

    @Override
    public String getIdentifier() {
        return "break-sound";
    }

    @Override
    public void apply(ItemStack item, Player player, ConfigurationSection section, String... args) {
        String breakSoundKey = section.getString("break-sound");
        if (breakSoundKey == null) {
            return;
        }

        NamespacedKey soundKey = CommonUtil.parseNamespacedKey(breakSoundKey);
        if (CommonUtil.getYearVersion(26, 4, 0)) {
            PaperComponentAdapter.setBreakSound(item, soundKey);
        } else {
            item.setData(DataComponentTypes.BREAK_SOUND, soundKey);
        }
    }

    @Override
    public void write(ItemStack item, ConfigurationSection section) {
        if (!item.isDataOverridden(DataComponentTypes.BREAK_SOUND)) {
            return;
        }

        String soundKey;
        if (CommonUtil.getYearVersion(26, 4, 0)) {
            soundKey = PaperComponentAdapter.getBreakSoundKey(item);
        } else {
            Key key = item.getData(DataComponentTypes.BREAK_SOUND);
            soundKey = key == null ? null : key.asString();
        }
        if (soundKey != null) {
            section.set("break-sound", soundKey);
        }
    }

}
