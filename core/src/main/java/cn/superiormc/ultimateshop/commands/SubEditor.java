package cn.superiormc.ultimateshop.commands;

import cn.superiormc.ultimateshop.UltimateShop;
import cn.superiormc.ultimateshop.editor.EditorLang;
import cn.superiormc.ultimateshop.editor.EditorManager;
import cn.superiormc.ultimateshop.editor.EditorScope;
import cn.superiormc.ultimateshop.editor.EditorTarget;
import cn.superiormc.ultimateshop.managers.ConfigManager;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.List;

public class SubEditor extends AbstractCommand {

    private static final String WEB_EDITOR_URL = "https://manyouteam.github.io/UltimateShop/";

    public SubEditor() {
        this.id = "editor";
        this.requiredPermission = "ultimateshop." + id;
        this.onlyInGame = true;
        this.requiredArgLength = new Integer[]{1, 3};
    }

    @Override
    public void executeCommandInGame(String[] args, Player player) {
        if (UltimateShop.freeVersion) {
            EditorLang.send(player, "editor.message.premium-only",
                    "&7The in-game editor requires UltimateShop Premium.");
            sendWebEditorLink(player);
            return;
        }
        if (!ConfigManager.configManager.getBoolean("editor.enabled")) {
            EditorLang.send(player, "editor.message.disabled",
                    "&cTo enable the in-game editor, set &feditor.enabled &cto true in &fconfig.yml &cand run &f/shop reload&c.");
            sendWebEditorLink(player);
            return;
        }
        if (args.length == 1) {
            EditorLang.send(player, "editor.message.backup-required",
                    "&7Back up the plugin configuration before every use of the editor.");
            sendWebEditorLink(player);
            EditorManager.editorManager.openRoot(player);
            return;
        }

        EditorScope scope = EditorScope.ofName(args[1]);
        if (scope == null) {
            EditorLang.send(player, "editor.message.command-usage",
                    "&cUse /shop editor <category> <id>. Press Tab to list categories.");
            return;
        }

        EditorTarget target = EditorTarget.load(scope, args[2]);
        if (target == null) {
            EditorLang.send(player, "editor.message.target-missing", "&cCould not find {scope}: {id}",
                    "scope", EditorLang.scope(player, scope).toLowerCase(),
                    "id", args[2]);
            return;
        }

        EditorManager.editorManager.openTarget(player, target, "", 0);
    }

    private void sendWebEditorLink(Player player) {
        boolean paper = UltimateShop.methodUtil.methodID().equals("paper");
        EditorLang.send(player, "editor.message.web-editor",
                "&7Edit your configuration in a browser for free: &b&n{link}Open Web Editor ↗{/link}",
                "link", paper ? "<click:open_url:'" + WEB_EDITOR_URL + "'>" : "",
                "/link", paper ? "</click>" : " &r&b" + WEB_EDITOR_URL);
    }

    @Override
    public List<String> getTabResult(String[] args, Player player) {
        List<String> result = new ArrayList<>();
        if (UltimateShop.freeVersion) {
            return result;
        }
        if (args.length == 2) {
            for (EditorScope scope : EditorScope.values()) {
                result.add(scope.getCommandName());
            }
            return result;
        }
        if (args.length == 3) {
            EditorScope scope = EditorScope.ofName(args[1]);
            if (scope != null) {
                result.addAll(scope.listIds());
            }
        }
        return result;
    }
}
