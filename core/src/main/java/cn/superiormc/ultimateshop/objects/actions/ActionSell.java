package cn.superiormc.ultimateshop.objects.actions;

import cn.superiormc.ultimateshop.api.ShopHelper;
import cn.superiormc.ultimateshop.methods.Product.SellProductMethod;
import cn.superiormc.ultimateshop.objects.ObjectThingRun;
import org.bukkit.entity.Player;

public class ActionSell extends AbstractRunAction {

    public ActionSell() {
        super("sell");
        setRequiredArgs("shop", "item");
    }

    @Override
    protected void onDoAction(ObjectSingleAction singleAction, ObjectThingRun thingRun) {
        Player player = thingRun.getPlayer();
        double amount = thingRun.getAmount();
        SellProductMethod.startSell(ShopHelper.getItemFromID(singleAction.getString("shop", player, amount),
                        singleAction.getString("item", player, amount)),
                player,
                true,
                false,
                singleAction.getBoolean("sell-all", false),
                singleAction.getTradeAmount(thingRun, false),
                singleAction::setLastTradeStatus);
    }
}
