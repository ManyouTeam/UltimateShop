# UltimateShop web editor

[中文说明](README.md) · [Chest layout](preview.png) · [Java Dialog](preview-dialog.png) · [Bedrock FormUI](preview-formui.png)

Open `dist/index.html`. If necessary, choose **English** from the globe menu. In the sample shop, set the diamond’s **Buy price** to 120. Choose **FormUI → Preview → Diamond → Select Amount**, enter 3, and submit. The buy total should be 360 coins. If you only have the source, [build the editor](#build-the-editor) first.

![Configuration folders, inventory, item palette and product settings](preview-en.png)

## Start with your own files

- Use **Import** to open UTF-8 YAML, a folder or a ZIP archive, or paste YAML. Import related shops, menu templates, shared prices and languages together. The first import replaces untouched samples by default. Review paths and conflicts before accepting.
- To explore the plugin’s own files, choose **Files → + → Load US defaults**. This replaces the workspace after confirmation. To add just one file, select its type in the same window.
- **Files** and **New config** show each category’s folder, such as `shops/` or `menus/common_menus/`. Expand folders to see loaded files. Select `config.yml` at the top to edit the global settings. The sample includes this file. If missing, use **+** on its row to create it.
- The editor follows browser languages in preference order and falls back to English. Choose a language in the globe menu to save an override in this browser. **Use browser language** restores automatic selection. Only untouched samples change language.
- The selector in **Preview** switches the player language independently. It lists bundled and imported `languages/` files. Item names and language placeholders follow that choice; custom names and lore retain their original text.

## Edit menus and trades

1. **Menu links**: expand `menus/common_menus/`, select a source menu and choose **Add child** to create a submenu or shop, or link an existing file. Links are button actions (`open_menu` or `shop_menu`). Use the pencil beside the destination file to change the parent, icon or slot, or remove a link. Renaming a file ID updates recognized literal references. Check commands and placeholders separately.
2. **Layout**: drag an item into an empty slot or drag products to swap positions. Paged shops fill `shop-items` in product order. On touch screens, use the move icon in the Product panel, then tap a destination. Search by name or material ID, or import saved items under `items/`.
3. **Product**: edit the name, quantity and prices in the sidebar. Select a heading to expand **Display item**, **Trade contents**, **Trade prices**, **Trade limits** or **Conditions & actions**. Find [Not set](preview-options.png) below **Configured** and filter by name, key or purpose. Click **+** on the right, or drag the left handle onto a configured row or the highlighted heading. Collapsing the form keeps the product selected.
   - **Display name**: click the color wheel to choose a preset, pick an RGB color or enter a value such as `#33CCFF`. Use **B / I / U / S** for bold, italic, underline and strikethrough. The MiniMessage switch selects tags or `&` codes for new formatting. Clearing the leading color preserves the text, placeholders and other styles.
   - **Trade rules and item properties**: for items used as products, prices or shared prices, edit amounts, conditions and actions under **Trade rules**. Use **Item properties · ItemFormat** for the material, name, lore, enchantments and components. Both tabs use the original YAML fields.
   - **Edit display lore**: select a line to edit its text and conditions. All conditions on a line must match. Use **Negate** to invert one condition, or **Source** to edit multiple lines. If the product has no `add-lore`, the editor reads the shop’s `general-configs.add-lore`, then `display-item.add-lore` in `config.yml`. It expands `{lang}` to the current language template. Applying a change overrides only this product. Choose **Restore default → Apply** to inherit again. Edit the item’s base lore in ItemFormat.
   - **Item tooltips**: the chest, sidebar and ItemFormat preview Java 1.21.11 enchantments, attributes, potion effects, dyes, trims and unbreakable status. **Advanced tooltips** also show vanilla IDs, dye values and durability for damaged items. Generated lines are never written to `lore`. Other plugins may add attributes at runtime.
   - [**Lore preview**](preview-tooltip.png): hover over a chest slot or check the sidebar to see the base lore and `add-lore` together. They are saved separately. `ALL` combines amounts with matching display templates. Offline, `ANY` assumes the first price qualifies. Set `placeholder.price.split-symbol-all` to `';;'` in `config.yml` and end an `add-lore` line with `{buy-price}` or `{sell-price}` to show one price per line. Permissions, balances and dynamic prices depend on the server.
   - **Trade prices**: [set buy and sell prices](preview-prices.png) independently. Select barter or click an item price in the sidebar to open ItemFormat, including lore, enchantments, attributes, components and external items. An inherited price becomes a local override only when you change it. Multi-currency plugins need a currency ID. GamePoints requires a separate integration.
   - **Trade counts**: use `start-apply`, `end-apply` or specific counts in `apply`. This release ignores the range when both bounds are set. Positive entries in `cost` do not override the original price.
   - **Trade limits**: select hours, minutes and seconds for intervals or times of day. Premium supports daily, weekly, monthly and custom [Quartz schedules](preview-reset.png).
4. **Settings**: continue editing the same entry and use the same undo history. Select **All** to see every field or the file name in the breadcrumb to return to the file root. Select a field to open the appropriate controls for item components, currencies, formulas, actions, conditions or reset schedules. For example, `CLASSIC_ALL` uses fixed unit prices for all applicable costs, while `ALL` calculates each unit separately for tiered pricing.
   In an empty condition group or action list, filter the types by name, key or description. Choose a type to configure its fields. For example, to restrict the buy price of an emerald, open **Emerald → Trade prices → Eligibility conditions** under **Buy price** and choose **Permission**.
5. **YAML**: edit the complete file, including custom fields. Use the code icon in the sidebar to edit just the selected product or button. You can import a file with syntax errors, locate the error in the source and fix it before exporting.

## Preview as a player

Use the central canvas to select and edit entries. Choose **Preview** to follow links, turn pages and inspect product details in Dialog or FormUI. Changing the preview mode does not enable it on the server.

| Mode | What to check |
| --- | --- |
| Chest | Nine-column inventory, stack sizes, tooltips and player inventory. Toggle the latter with the backpack icon. |
| [Dialog](preview-dialog.png) | Java button grids (`multi-action`), item rows (`item-action-list`) and Ore cards (`ore`). Choose the trade quantity with a slider. |
| [FormUI](preview-formui.png) | Bedrock icons, price lines, scrolling buttons and the quantity input. |

In **Dialog** or **FormUI**, select **UI settings** to edit `dialog` or `bedrock`. For an inherited configuration, **Copy to this shop** creates a local override. **Edit template** changes the settings shared by all shops that use it. On the server, check `menu.dialog.enabled` or `menu.bedrock.enabled` in `config.yml`, any `menu.force-ui` override, and client support.

Search uses the current project. Favorites last for the open preview only. The editor does not execute trades, commands or player permission checks. Verify dynamic prices, placeholders, custom items, fonts and resource packs in game.

## Save and export

- The browser stores drafts locally. Export a backup before changing device, browser or URL. Use a trusted device for files containing credentials.
- **Export** downloads the current YAML or packs selected files into a ZIP with relative paths. When the project contains your own files, the default selection skips unrelated, untouched samples. Import up to 256 YAML files totaling 8 MB, with an 8 MB limit per ZIP. Archives contain YAML only.
- Back up the server configuration. Check the paths and extract the ZIP into `plugins/UltimateShop/`. Individual shops go under `shops/` and regular menus under `menus/common_menus/`. With the appropriate permissions, run `/shop reload` and then `/shop menu <file-id>`.
- `Ctrl+Z` undoes, `Ctrl+Shift+Z` redoes, `Ctrl+D` duplicates an entry, `Delete` removes it and `Ctrl+S` opens Export. With a slot focused, arrow keys change the selection and `Shift` + arrows move the entry.

## Add a language

Create a file in `src/locales/` named with a BCP 47 tag, for example `fr-FR.json`, then rebuild:

```json
{
  "name": "Français",
  "messages": {
    "导入": "Importer",
    "添加{0}": "Ajouter {0}"
  }
}
```

`name` appears in the language menu. Use the Chinese keys from the [English catalog](src/locales/en.ts), preserving every `{0}`, `{1}` and similar parameter. Missing translations fall back to English. Edit YAML in `languages/` to change text sent by the server.

## Build the editor

From the repository root, use Node.js 24 and pnpm 11:

```sh
cd web-editor
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm preview
```

The first build downloads Minecraft client resources and [mcmeta item components](https://github.com/misode/mcmeta/tree/1.21.11-summary/item_components) and caches them in `.cache/`. Scripts generate the field catalog and default project from this checkout’s Java registries and YAML resources. No Minecraft server is needed. Use `pnpm dev` for development and `pnpm format` to format the source files.

`pnpm preview` serves the build at [localhost:4173](http://localhost:4173/) by default. The single `dist/index.html` file works offline or on a private static host. There is no backend. Keep server configuration files outside the web root. See the [repository license](../LICENSE) and [asset credits](src/assets/README.md).
