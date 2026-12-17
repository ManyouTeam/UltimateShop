package cn.superiormc.ultimateshop.objects.actions;

import cn.superiormc.ultimateshop.api.ShopHelper;
import cn.superiormc.ultimateshop.methods.Product.BuyProductMethod;
import cn.superiormc.ultimateshop.objects.ObjectThingRun;
import cn.superiormc.ultimateshop.objects.buttons.ObjectItem;
import org.bukkit.entity.Player;

public class ActionBuy extends AbstractRunAction {

    public ActionBuy() {
        super("buy");
        setRequiredArgs("shop", "item");
    }

    @Override
    protected void onDoAction(ObjectSingleAction singleAction, ObjectThingRun thingRun) {
        Player player = thingRun.getPlayer();
        double amount = thingRun.getAmount();
        ObjectItem item = ShopHelper.getItemFromID(singleAction.getString("shop", player, amount),
                singleAction.getString("item", player, amount));
        BuyProductMethod.startBuy(item,
                player,
                true,
                false,
                singleAction.getTradeAmount(thingRun, true),
                singleAction::setLastTradeStatus);
    }
}
