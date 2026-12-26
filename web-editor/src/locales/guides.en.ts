// Field guidance, including the item component notes sourced from the wiki.
export default {
  '分别控制商品在箱子菜单、Java 版对话框、基岩版表单和图形界面中的可见性。未设置的界面默认显示商品。':
    'Choose where this product appears: chest menus, Java dialogs, Bedrock forms or graphical menus. Unspecified interfaces show it by default.',
  '隐藏当前商品的默认交易提示。自定义动作发送的消息仍会显示。':
    'Hide the default trade message for this product. Messages sent by custom actions still appear.',
  '为基岩版玩家单独设置商品图标和点击操作。':
    'Set a separate icon and tap action for Bedrock players.',
  '设置多项费用或奖励的组合方式，以及批量交易的计价方式。':
    'Choose how costs and rewards combine and how bulk trades are priced.',
  '设置每份商品包含的内容，以及批量交易是否逐份选择商品。':
    'Choose which entries make up one unit and whether to select them again for each unit in a bulk trade.',
  '设置商品在菜单中的图标、名称与描述。实际交易的物品由「商品内容」决定。':
    'Set the icon, name and description shown in the menu. Product contents determine what the player actually trades.',
  '设置每份商品包含的物品或货币。购买时，玩家获得这些内容；出售时，玩家需提交相应数量。':
    'Items or currencies in one unit. The player receives them when buying and provides them when selling.',
  '玩家购买每份商品所需支付的货币、经验或物品。多项费用按「价格模式」结算。':
    'Currency, experience or items paid per unit. The price mode determines how multiple costs combine.',
  '玩家出售每份商品后获得的货币、经验或物品。多项奖励按「价格模式」结算。':
    'Currency, experience or items received per unit. The price mode determines how multiple rewards combine.',
  '购买和出售共用的价格。单独设置的购买价格或出售价格优先。':
    'Use the same prices for purchases and sales. Separate buy and sell prices take priority.',
  '允许玩家在交易前选择购买或出售的份数。': 'Let the player choose how many units to buy or sell.',
  '为当前商品指定数量选择菜单及单次交易的份数上限。':
    'Choose a quantity menu and a maximum number of units per trade for this product.',
  '用于交易提示和商品名称占位符。菜单中的物品名称可在「展示物品」中单独设置。':
    'Name used in trade messages and product placeholders. Set a different menu label under Display item.',
  '向展示物品追加说明行，可插入 {buy-price}、{sell-price} 等占位符。':
    'Append lines to the display item’s lore. Use placeholders such as {buy-price} and {sell-price}.',
  '购买和出售共用的条件。设置后优先于单独的购买条件和出售条件。':
    'Apply the same requirements to purchases and sales. These override separate buy and sell requirements.',
  '玩家需满足以下条件才能购买商品。{amount} 表示本次购买份数。':
    'The player must meet these conditions to buy. {amount} is the number of units in this purchase.',
  '玩家需满足以下条件才能出售商品。{amount} 表示本次出售份数。':
    'The player must meet these conditions to sell. {amount} is the number of units in this sale.',
  '交易失败后执行。可按失败原因分别配置余额不足、权限不足等提示。':
    'Run these actions when a trade fails. Use the failure reason to distinguish insufficient funds from missing permissions.',
  '为当前商品指定点击操作，例如左键选择份数、右键出售。同一操作可绑定多个按键。':
    'Bind actions to controls, such as left-click to choose a quantity and right-click to sell. Multiple controls can trigger one action.',
  '玩家每购买一份商品，购买次数增加的数值。取正整数，默认值为 1，不影响每份数量。':
    'Increase the purchase count by this positive integer per unit bought. The default is 1. The contents of each unit stay the same.',
  '玩家每出售一份商品，出售次数增加的数值。取正整数，默认值为 1，不影响每份数量。':
    'Increase the sale count by this positive integer per unit sold. The default is 1. The contents of each unit stay the same.',
  '引用主商品，可分别设置单件购买和整组购买按钮。跨商店引用使用 ShopID;;ProductID。':
    'Link to a product in the same shop or another shop. For example, provide separate buttons to buy one item or an entire stack.',
  '开启后按实际交付物品的耐久、描述或 NBT 等修正售价，规则来自全局出售设置。':
    'Adjust the sale price based on the submitted item’s durability, lore or NBT. Rules come from the global sale settings.',
  '使用同一共享组 ID 的商品共用交易次数和冷却时间，可用于设置跨商品限额。':
    'Products with the same ID share trade counts and cooldowns. Use this for a limit across multiple products.',
  '限制每个周期内的购买次数。可分别设置个人上限、全服上限和特定玩家组的上限。':
    'Set purchase limits per reset period for each player, the whole server or specific groups.',
  '限制每个周期内的出售次数。可分别设置个人上限、全服上限和特定玩家组的上限。':
    'Set sale limits per reset period for each player, the whole server or specific groups.',
  '条件组 ID 必须与展示物品的外观 ID 相同。无符合条件的外观时，使用默认外观（default）。':
    'Match each condition group ID to a display variant ID. If no variant qualifies, the default variant is used.',
  '仅向满足条件的玩家显示商品。交易权限由购买条件和出售条件控制。':
    'Only show this product to eligible players. Buy and sell conditions still control trade access.',
  '允许玩家收藏当前商品。此功能需要付费版。':
    'Let players add the product to favourites. Requires Premium.',
  '设置商店名称、菜单模板及店内商品的默认交易规则。':
    'Set the shop name, menu template and default trading rules for all products in this shop.',
  '为本商店的所有商品设置默认值。单个商品可覆盖点击方式、价格模式或交易限额。':
    'Set defaults for all products in the shop. Individual products can override controls, price modes and limits.',
  '按 ID 管理商店中的商品。固定布局按 ID 放置商品，分页布局按配置顺序排列商品。':
    'Manage products by ID. Fixed layouts place them by ID; paginated layouts use their configuration order.',
  '设置分类入口、导航按钮和装饰。按钮 ID 需出现在菜单布局中，或在图形界面中指定位置。':
    'Set up category links, navigation buttons and decorations. Reference their IDs in the layout or assign a UI position.',
  '显示在菜单顶部的文字，可使用颜色和占位符。商店模板常用 {shop-name}。':
    'Text at the top of the menu. Supports colours and placeholders such as {shop-name} in shop templates.',
  '箱子菜单的槽位总数，每行 9 个槽位，最多 6 行。调整容量时同步更新布局。':
    'Chest capacity in slots: nine per row, up to six rows. Resizing also updates the layout.',
  '每行包含 9 个槽位，按按钮或商品 ID 指定内容。多字符 ID 需用反引号包围。':
    'Each row has nine slots. Use product or button IDs and enclose multi-character IDs in backticks.',
  '根据展示条件切换槽位内容。多个候选 ID 以 || 分隔，例如 vip||normal。':
    'Select a slot’s contents by display conditions. Separate alternatives with ||, for example vip||normal.',
  '为菜单注册快捷命令。命令名称不含开头的 /，不得与已有命令重名。':
    'Register a shortcut command without a leading slash. Use a name that does not conflict with existing commands.',
  '预留商品槽位。重复使用同一标记时，按商品顺序填充，配合翻页按钮可分页显示。':
    'Reserve marked slots for products. A repeated marker fills in order and supports pagination.',
  '指定菜单类型，例如搜索、收藏或物品出售。可配置的字段随类型变化。':
    'Choose the menu’s function, such as search, favourites or item sales. The available settings follow the menu type.',
  '标记输入槽位。布局中使用同一个 ID 预留位置。':
    'Reserve an input slot by placing this ID in the layout.',
  '列出允许放入物品的槽位标识，必须与布局中的标记对应。':
    'IDs of the slots that accept items. Use the same markers in the layout.',
  '指定显示结果的槽位标记，须与布局中的标记一致。':
    'The menu fills these marked slots with results.',
  '搜索或收藏结果使用的槽位标记，布局中可多次使用。':
    'Mark slots for search results or favourites. The same marker may appear more than once.',
  '设置搜索按钮的外观和用途，例如输入名称、执行搜索或清空。':
    'Set the appearance and action of each search button, such as entering a name, searching or clearing filters.',
  '根据当前是否已有输入，切换同一位置的按钮外观。':
    'Change a button’s appearance depending on whether the player has supplied input.',
  '收藏槽位为空时显示的占位物品。': 'Placeholder item shown in an unused favourite slot.',
  '未找到匹配商品时显示的物品。': 'Item displayed when no products match.',
  '数量选择界面中用于预览交易物品的槽位标识。':
    'Slots that preview the selected item in the quantity menu.',
  '指定布局中用于确认出售的槽位标记。':
    'Place this ID in the layout to mark the sale confirmation slot.',
  '设置出售确认按钮的外观。玩家点击后提交已放入的物品。':
    'Set the appearance of the button that submits the items for sale.',
  '分别设置收藏夹在浏览模式和编辑模式下的按钮外观。':
    'Choose how the favourites button looks in browsing and editing modes.',
  'Java 版对话框的标题、样式和按钮。最终是否可用取决于全局开关和客户端支持。':
    'Set the Java dialog’s title, layout and buttons. Requires global dialog support and a compatible client.',
  '基岩版玩家使用的表单、图标和点击行为。需要付费版。':
    'Configure Bedrock forms, icons and tap actions. Requires Premium.',
  '设置是否通过 ArcMenu 展示，以及该菜单的说明文字。':
    'Enable ArcMenu for this menu and set its description.',
  '使用共享样式，或在本菜单中覆盖画布、内容区域、主题和按钮排列。':
    'Use a shared style or override the canvas, regions, theme and button layout for this menu.',
  '菜单打开时依次执行的动作。启用 open-once 后，对应动作仅在首次打开时执行。':
    'Run actions in order when the menu opens. Enable open-once to run an action only on the first opening.',
  '菜单关闭时按顺序执行的动作。': 'Run these actions in order when the menu closes.',
  '玩家打开菜单前必须满足的条件，例如拥有指定权限。':
    'Requirements for opening the menu, such as a permission node.',
  '分别控制按钮在箱子菜单、Java 版对话框、基岩版表单和图形界面中的可见性。':
    'Set button visibility separately for chest menus, Java dialogs, Bedrock forms and graphical menus.',
  '单独控制此条目在 Java 对话框中的展示。': 'Override this entry’s appearance in Java dialogs.',
  '覆盖基岩版表单中的点击行为和图标。': 'Override the tap action and icon in Bedrock forms.',
  '设置按钮或工具的材质、名称、描述和附魔效果。':
    'Set the material, name, lore and enchantments of the button or tool.',
  '未进入收藏编辑模式时显示的物品。': 'Item shown while browsing favourites.',
  '正在调整收藏顺序时显示的物品。': 'Item shown while reordering favourites.',
  '搜索词或输入物品为空时使用的按钮。': 'Button shown when there is no search term or input item.',
  '已有搜索词或物品时使用的按钮。': 'Button shown after a search term or item has been entered.',
  '在首页隐藏上一页按钮。': 'Hide the previous page button on the first page.',
  '在末页隐藏下一页按钮。': 'Hide the next page button on the last page.',
  '设置出售工具的可用次数。': 'Number of times the selling tool can be used.',
  '按指定倍率计算出售收入。例如倍率为 1.2 时，出售收入增加 20%。':
    'Multiply sale proceeds by this value. For example, 1.2 increases earnings by 20%.',
  '以方块为单位调整全息文字相对出售箱的高度。':
    'Vertical offset of the hologram above the sell chest, in blocks.',
  '每行单独显示，支持 {id}、{usage}、{multiplier} 和 {price}。':
    'One line per entry. Supports {id}, {usage}, {multiplier} and {price}.',
  '触发后依次执行的动作，例如发送消息、播放声音或打开菜单。':
    'Run actions in order when triggered, such as sending a message, playing a sound or opening a menu.',
  '使用此功能前须满足全部条件。可嵌套「任一条件」和「条件取反」。':
    'All conditions must pass. Nest Any or Not to combine or invert conditions.',
  '开启后每位玩家独立抽取；关闭后全服共用同一结果。':
    'Draw a separate result for each player. If disabled, all players share the result.',
  '开启后按原清单顺序输出抽中的结果，不改变抽取权重。':
    'Return selected entries in their original order without changing their weights.',
  '每轮从候选池中抽取的条目数量。': 'Number of entries drawn from the pool in each round.',
  '可直接列出候选值，或改用带权重和条件的具名条目。':
    'List possible values directly, or name each entry to assign a weight and conditions.',
  '抽取时的相对权重。其他条件相同时，权重为 2 的元素被抽中的概率是权重为 1 的元素的两倍。':
    'Relative weight in a draw. With equal eligibility, an entry of weight 2 is twice as likely as one of weight 1.',
  '首次使用或周期重置后返回的值。数值型变量请填写数字。':
    'Initial value on first use or after a reset. A numeric variable requires a number.',
  '开启后每名玩家单独保存该变量；关闭后全服共享。':
    'Store a separate value for each player. If disabled, all players share one value.',
  '在菜单或提示信息中展示给玩家的名称，支持颜色。':
    'Name shown in menus or messages. Supports colour formatting.',
  '只为允许购买的商品提供此操作。': 'Offer this action only on products that can be purchased.',
  '只为允许出售的商品提供此操作。': 'Offer this action only on products that can be sold.',
  '设置按钮的外观、所属区域以及在网格或自由布局中的位置。':
    'Set button appearance, layout area and position in a grid or free layout.',
  '玩家满足展示条件时，菜单中显示该按钮。':
    'Show the button only when all display conditions pass.',
  '整组条件未满足时执行的动作。此功能需要付费版。':
    'Run only when the condition group fails. Requires Premium.',
  '自定义重置时间的解析模板，例如 yyyy-MM-dd HH:mm:ss。':
    'Pattern used to parse a custom reset time, such as yyyy-MM-dd HH:mm:ss.',
  '为每个候选值设置同名条件组。无符合条件的值时使用 default。':
    'Create a condition group with the same ID as each candidate. If none qualifies, use default.',
  '保留已累计的次数，直到管理员手动修改。重置时间不生效。':
    'Keep the accumulated count until an administrator changes it. Reset times are ignored.',
  '从交易发生时开始计时。例如 02:00:00 表示两小时后重置。':
    'Count down from a trade. For example, 02:00:00 resets the counter two hours later.',
  '在指定时刻重置，例如 20:00:00。多个时刻以 ;; 分隔。':
    'Reset at specific times, such as 20:00:00. Separate multiple times with ;;.',
  '与指定的随机占位符同步刷新。重置时间需填写随机占位符 ID。此功能需要付费版。':
    'Reset when the specified random placeholder refreshes. Enter its ID as the reset time. Requires Premium.',
  '使用返回完整日期时间的占位符，需与重置时间格式对应。需要付费版。':
    'Use a placeholder that returns a full date and time matching the reset pattern. Requires Premium.',
  '首次查看商品或计数重置后，按指定时长确定下次重置时间。修改配置不影响已记录的时间。':
    'On first view or after a reset, save the next reset time based on the interval. Changing the configuration does not alter a saved time.',
  '首次查看商品或计数重置后，记录下一个指定时刻。每位玩家独立计时。':
    'On first view or after a reset, record the next scheduled time for each player.',
  '首次查看时按日期占位符确定并保存刷新时间。需要付费版。':
    'On first view, save the reset time returned by the date placeholder. Requires Premium.',
  '按耐久、物品描述、NBT 或 MythicChanger 规则读取修正值。':
    'Read the adjustment from durability, lore, NBT or MythicChanger rules.',
  '关闭后不应用此项修正，已配置的规则仍会保留。':
    'Skip this adjustment without removing its rules.',
  '设置耐久损耗对售价的影响。系数为 0.5 时，每损失 1% 耐久，售价降低 0.5%。':
    'Reduce the price according to durability lost. At 0.5, every 1% of lost durability reduces the price by 0.5%.',
  '限制修正后的最低倍率。例如设为 0.1 时，售价至少为原价的 10%。':
    'Set the lowest multiplier after adjustment. At 0.1, the final price is at least 10% of the original price.',
  '限制折损后的最低实际售价，可与最低倍率一起使用。':
    'Minimum sale price after depreciation. Can be combined with a minimum multiplier.',
  '从描述行中提取价格的正则表达式。用捕获组标出数值部分。':
    'Regular expression that extracts a price from lore. Put the numeric part in a capture group.',
  '指定提取数值所用的正则捕获组编号，从 1 开始。':
    'Capture group containing the number. Groups start at 1.',
  '匹配前先移除颜色代码。': 'Remove colour codes before matching.',
  '开启后英文大小写必须与匹配表达式一致。': 'Make the match case-sensitive.',
  '物品的 NBT 键名，支持用点号访问嵌套字段。':
    'NBT key on the item. Use dots to address nested fields.',
  '选择 NBT 数据类型。AUTO 由插件自动识别。':
    'Choose the NBT data type. AUTO detects it automatically.',
  '忽略低于此下限的数值。': 'Ignore values below this minimum.',
  '忽略高于此上限的数值。': 'Ignore values above this maximum.',
  '数值文本长度超过上限时，不参与计算。': 'Ignore numeric strings longer than this limit.',
  'SET 直接用提取值定价；MULTIPLY 将当前价格乘以提取值。':
    'SET uses the extracted value as the price. MULTIPLY applies it as a multiplier.',
  'STACK 按配置顺序叠加，MAX 或 MIN 只采用符合条件的最大值或最小值。':
    'STACK combines matching adjustments in order. MAX and MIN use only the highest or lowest qualifying value.',
  '按顺序设置物品匹配规则及相应的加成或倍率。':
    'Define item matching rules and the bonus or multiplier for each, in order.',
  '修正值支持公式。例如选择 ADD 并设为 0.1 时，原倍率由 1 提高至 1.1。':
    'Adjustments can use expressions. For example, ADD with 0.1 increases a multiplier of 1 to 1.1.',
  '指定适用此修正规则的物品。服务器需安装 MythicChanger。':
    'Choose which items the rule affects. Requires MythicChanger on the server.',
  '在统一画布内布置标题、导航栏、商品区域和翻页按钮。坐标原点在左上角。':
    'Arrange the title, navigation, product area and page controls on one canvas. The origin is the top-left corner.',
  '引用 ui 目录中的共享样式；当前菜单中的同名设置优先。':
    'Reference a shared style from the ui folder. Matching settings in this menu take priority.',
  '设置背景、文字、商品卡片以及购买和出售按钮的配色。八位颜色值的前两位表示不透明度。':
    'Choose colours for the background, text, product cards and trade buttons. The first two digits of an eight-digit colour set its opacity.',
  '设置取消按钮、附加操作和数量输入框等控件的文字，支持 {lang:路径}。':
    'Text for controls such as Cancel, More actions and quantity input. Supports {lang:path}.',
  '为 Ore 和 ArcMenu 分别配置渲染方式，布局设置可共用。':
    'Configure Ore and ArcMenu separately while sharing the layout.',
  '整个界面的基准宽高。各区域的位置和尺寸应落在画布内。':
    'Base width and height for the whole interface. Keep each region within the canvas.',
  '为标题、说明和栏目名分别设置文本、位置和字号。':
    'Set the text, position and font size of titles, descriptions and section headings.',
  '分配导航和商品所在的区域。每个区域可以是网格、堆叠或自由定位。':
    'Assign navigation and product regions. Each can use a grid, stack or free layout.',
  '为需要翻页的网格显示上一页、页码和下一页。':
    'Show the previous button, page number and next button for paginated grids.',
  '设置上一页按钮的坐标和尺寸。': 'Position and size of the previous page button.',
  '设置下一页按钮的坐标和尺寸。': 'Position and size of the next page button.',
  '决定页码文字的位置和占用范围。': 'Set the position and bounds of the page number.',
  '指定归属区域与位置。网格用行列，堆叠用顺序，自由区域用 x 和 y。':
    'Assign a region and a position. Grids use row and column, stacks use order, and free layouts use x and y.',
  '选择布局中定义的区域 ID，例如 content、sidebar 或 footer。':
    'ID of a region defined by the layout, such as content, sidebar or footer.',
  '网格列号从 0 开始，必须小于区域的总列数。':
    'Grid columns start at 0. The index must be less than the column count.',
  '网格行号从 0 开始，超出本页行数会进入后续页面。':
    'Grid rows start at 0. Rows beyond the current page appear on subsequent pages.',
  '区域内条目的排列优先顺序。': 'Order of entries within the region.',
  '控制商品卡片内的图标、名称、价格与操作按钮尺寸。':
    'Set the sizes of the icon, name, prices and action buttons on each product card.',
  '卡片中物品图标的边长。': 'Side length of the square item icon on the card.',
  '内容与容器边缘之间的留白。': 'Space between the contents and the container edge.',
  '商品名称的文字缩放倍率，1 为原始大小。':
    'Product name scale. A value of 1 keeps the original size.',
  '价格文字缩放倍率。': 'Scale of the price text.',
  '商品卡片中操作按钮的高度。': 'Height of the action buttons on the product card.',
  '调整卡片内按钮的边距和间隔。': 'Adjust the margins and spacing of buttons on the card.',
  '按钮与卡片左右边缘之间的距离。':
    'Space between the buttons and the left and right edges of the card.',
  '按钮底部与卡片底边之间的距离。': 'Space between the buttons and the bottom edge of the card.',
  '允许显示的物品描述最大行数。': 'Maximum number of item lore lines to show.',
  '卡片上预留给简短介绍的行数。': 'Number of lines reserved for the short card description.',
  '操作按钮中的文字缩放倍率。': 'Scale of text inside action buttons.',
  '控制卡片是否显示价格以及使用的文本格式。':
    'Choose whether to display prices and how to format them.',
  '分别设置双向交易、仅限购买和仅限出售时显示的价格文本。':
    'Set separate price labels for products that can be bought and sold, only bought or only sold.',
  '商品同时支持购买和出售时使用的价格格式。':
    'Price template for a product that can be both bought and sold.',
  '商品仅能购买时使用的格式。': 'Price template for a product that can only be bought.',
  '商品仅能出售时使用的格式。': 'Price template for a product that can only be sold.',
  '分别指定商品卡片和「更多操作」菜单中显示的操作。':
    'Choose which actions appear on the card and which appear in More actions.',
  '按顺序列出主要操作 ID，例如 buy 和 sell。':
    'List primary action IDs in order, such as buy and sell.',
  '设为 auto 时自动安排未放入主按钮的其他操作。':
    'Use auto to include all actions not already assigned to primary buttons.',
  '覆盖界面上显示的操作名，不改变实际绑定。':
    'Override button labels without changing the bound actions.',
  '取消按钮的显示文本。': 'Label for the Cancel button.',
  '无更多操作时的提示。': 'Message shown when there are no additional actions.',
  '要求玩家选择数量时的提示。': 'Prompt shown when the player needs to choose a quantity.',
  '为商品和普通按钮分别指定 Ore 模板。':
    'Assign different Ore templates to products and regular buttons.',
  '覆盖 Ore 商品卡片使用的模板。': 'Override the template used by Ore product cards.',
  '覆盖普通操作按钮的外观。': 'Override the appearance of regular action buttons.',
  'Ore 对话框的渲染器设置。': 'Rendering settings for Ore dialogs.',
  'ArcMenu 客户端的缩放、刷新和悬浮提示。':
    'Scale, refresh timing and tooltip settings for the ArcMenu client.',
  '整个界面的缩放倍率。1 为原始大小。':
    'Scale of the entire interface. A value of 1 keeps the original size.',
  '两次更新之间的游戏刻数。正常情况下，20 游戏刻约为 1 秒。':
    'Game ticks between updates. At normal speed, 20 ticks take about one second.',
  '玩家右键商品时执行的操作。': 'Action triggered when the player right-clicks a product.',
  '面板显示时是否播放过渡动画以及持续时间。':
    'Enable the opening transition and choose its duration.',
  '过渡动画所用的时间，单位为游戏刻。': 'Duration of the transition in game ticks.',
  '鼠标指向物品时显示的提示框样式。':
    'Style of the tooltip shown when the pointer hovers over an item.',
  '装饰线的粗细。': 'Thickness of decorative lines.',
  '四角装饰线的粗细。': 'Thickness of the corner decoration lines.',
  '四角短边的长度。': 'Length of each short corner segment.',
  '装饰线与外边界之间的距离。': 'Distance from the decorative lines to the outer edge.',
  '在区域之间绘制分隔线。': 'Draw dividers between regions.',
  '文字缩放倍率，1 为原始字号。': 'Text scale. A value of 1 keeps the original font size.',
  '相邻元素之间预留的距离。': 'Space between adjacent elements.',
  '横向占用的画布单位。': 'Width in canvas units.',
  '纵向占用的画布单位。': 'Height in canvas units.',
  '相对于左侧边界的横向距离。': 'Horizontal distance from the left edge.',
  '相对于上方边界的纵向距离。': 'Vertical distance from the top edge.',
  '控制当前区域是否可见。隐藏后仍保留已配置的外观参数。':
    'Show or hide this section without losing its appearance settings.',
  '字符在界面中占用的宽度，用于计算文字对齐位置。':
    'Width reserved for this character when aligning text.',
  '设置计数的重置规则。重置时间的格式随模式变化。':
    'Choose when the counter resets. The required time format depends on the mode.',
  '根据重置模式填写时长、时刻、日期表达式或占位符 ID。':
    'Enter a duration, time of day, date expression or placeholder ID as required by the reset mode.',
  '重置后的起始计数，默认 0。可填写占位符。':
    'Initial count after a reset. Defaults to 0 and accepts placeholders.',
  '可累计的最大次数。−1 表示不限。全局设置可指定仅限制累计总量。':
    'Maximum count. Use −1 for no limit. Global settings can restrict only the cumulative total.',
  '所有玩家共用的交易上限。−1 表示不限。': 'All players share this limit. Use −1 for no limit.',
  '未满足其他条件组的玩家使用此上限。−1 表示不限。':
    'Limit for players who do not match any other group. Use −1 for no limit.',
  '为满足同名条件组的玩家设置独立上限。':
    'Separate limit for players who match the condition group with this ID.',
  'ADD 将指定值加到当前倍率上；MULTIPLY 将当前倍率乘以指定值。':
    'ADD increases the multiplier by this value. MULTIPLY multiplies it by this value.',
  '指定当前商店使用的菜单模板。「商店专用布局」可覆盖模板中的部分设置。':
    'Select the menu template for this shop. Shop layout overrides can replace individual settings.',
  '快捷命令的名称，不含开头的 /，例如 market。':
    'Shortcut command without the leading slash, for example market.',
  '为操作绑定一种或多种点击方式。移除对应标签可解除绑定。':
    'Bind one or more controls to the action. Remove a tag to unbind a control.',
  '按行列填充，超出网格后自动分页。行、列编号从 0 开始。':
    'Fill rows and columns, then start a new page when the grid is full. Row and column indices start at 0.',
  '按顺序横向或纵向排列，不自动分页。':
    'Arrange entries horizontally or vertically in order, without automatic pagination.',
  '每个条目均需指定相对于所属区域的 x 和 y 坐标。':
    'Each entry needs x and y coordinates relative to its region.',
  '为此操作显示的按钮名称，不改变实际行为。': 'Set the button label without changing the action.',
  '按顺序采用第一个匹配的值。没有符合条件的值时，使用默认值（default）。':
    'Use the first eligible value in order, or default if none qualifies.',
  '按 ID 设置候选值。无符合条件的值时使用 default。':
    'Assign an ID to each candidate. If none qualifies, use default.',
  '同名条件组决定每个候选值是否可用。':
    'A condition group with the same ID determines whether each value is eligible.',
  '没有满足条件的选项时使用此值。': 'Fallback when no candidate meets the conditions.',
  '满足同名条件组时，此值才可选用。':
    'Use this value only if the condition group with the same ID passes.',
  'default 保存普通文字。number 保存数值，可用动作增加或扣减。':
    'default stores text. number stores a numeric value that actions can increase or decrease.',
  '其他外观条件均未满足时使用的默认外观。': 'Default appearance when no other variant qualifies.',
  '满足同名外观条件时展示。': 'Show this variant when the condition group with the same ID passes.',
  '玩家点击按钮时检查条件。满足条件时执行按钮动作，否则执行失败动作。':
    'Check conditions when the player clicks. Run the button actions if they pass and the failure actions otherwise.',
  动态金额: 'Dynamic amount',
  '根据全服购买和出售次数计算金额，可设置公式及上下限。价格模式应选择 ANY 或 ALL。':
    'Calculate a price from server purchase and sale counts. Edit the formula and bounds. Use price mode ANY or ALL.',
  引用共享价格: 'Shared price',
  '从 shared_prices 目录读取价格。仅需填写要覆盖的字段。':
    'Read a price from shared_prices. Set only the fields that should override it.',
  占位符与动作: 'Placeholder and actions',
  '用占位符检查余额，并通过动作处理非标准货币的增减。':
    'Read a balance from a placeholder and use actions to credit or deduct a custom currency.',
  '固定单价 · 全部': 'Fixed price · All',
  '购买时，玩家需支付所有符合条件的费用；出售时，玩家获得所有符合条件的奖励。批量交易按固定单价结算。':
    'Buyers pay every eligible cost. Sellers receive every eligible reward. The unit price stays fixed throughout a bulk trade.',
  '固定单价 · 按序选一': 'Fixed price · First',
  '购买时，按顺序扣除玩家可支付的第一项费用；出售时，发放符合条件的第一项奖励。批量交易按固定单价结算。':
    'Buyers pay the first cost they can afford. Sellers receive the first eligible reward. The unit price stays fixed throughout a bulk trade.',
  '逐份计价 · 全部': 'Per unit · All',
  '购买时，玩家需支付所有符合条件的费用；出售时，玩家获得所有符合条件的奖励。每份单独计价，适用于阶梯价格。':
    'Buyers pay every eligible cost. Sellers receive every eligible reward. Each unit is priced separately, which supports tiered prices.',
  '逐份计价 · 按序选一': 'Per unit · First',
  '每份单独计价。购买时，按顺序扣除玩家可支付的第一项费用；出售时，发放符合条件的第一项奖励。':
    'Price each unit separately. Buyers pay the first cost they can afford. Sellers receive the first eligible reward.',
  '固定组合 · 全部': 'Fixed set · All',
  '购买时，玩家获得整套商品；出售时，玩家需提交整套商品。同一次交易的每份商品内容相同。':
    'Buyers receive the full set. Sellers must provide the full set. Every unit in the same trade has identical contents.',
  '固定组合 · 一种': 'Fixed set · One',
  '购买时，随机发放一种符合条件的商品；出售时，按顺序收取玩家持有数量充足的第一种商品。同一次交易仅选择一次。':
    'Buyers receive a random eligible entry. Sellers provide the first entry they have enough of. The selection is made once per trade.',
  '逐份判断 · 全部': 'Per unit · All',
  '每份单独判断。购买时，玩家获得所有符合条件的商品；出售时，玩家需提交所有符合条件的商品。':
    'Evaluate each unit separately. Buyers receive all eligible entries. Sellers must provide all eligible entries.',
  '逐份判断 · 一种': 'Per unit · One',
  '每份单独判断。购买时，随机发放一种符合条件的商品；出售时，按顺序收取玩家持有数量充足的第一种商品。':
    'Evaluate each unit separately. Buyers receive a random eligible entry. Sellers provide the first entry they have enough of.',
  自定义: 'Custom',
  '请核对服务器是否支持此模式。': 'Check that your server supports this mode.',
  '在控制台输出额外诊断信息。排查完问题后建议关闭。':
    'Log extra diagnostics to the console. Disable after troubleshooting.',
  '控制游戏内编辑器的使用权限，不影响网页编辑器。':
    'Control the in-game editor. These settings do not affect access to the web editor.',
  '开启付费版游戏内编辑器。使用前备份插件配置，更改后重载插件。':
    'Enable the Premium in-game editor. Back up your configuration before editing and reload the plugin afterwards.',
  '选择服务器默认语言、玩家语言偏好和文本解析方式。':
    'Set the default language, player language preference and text parser.',
  '指定 languages 目录中的语言文件名，不含 .yml 扩展名，例如 zh_CN。':
    'File name in languages without the .yml extension, for example en_US.',
  '优先使用与玩家客户端语言匹配的翻译，未匹配时使用默认语言。':
    'Prefer the player’s client language. If unavailable, use the default language.',
  '使用 MiniMessage 标签设置颜色和样式，例如 <gold>金色文字</gold>。':
    'Parse colours and styles using MiniMessage tags, for example <gold>Gold text</gold>.',
  '指定将手持物品保存为 ItemFormat 的方式。COMPONENT 需要付费版和 Paper 1.21.6 及以上版本，不影响已有组件的读取。':
    'Choose how a held item is saved as ItemFormat. COMPONENT requires Premium and Paper 1.21.6+ and does not affect existing components.',
  'DEFAULT 使用插件内置的物品接口，ITEMBRIDGE 使用 ItemBridge。切换前请核对第三方物品 ID 格式。':
    'DEFAULT uses built-in integrations. ITEMBRIDGE uses ItemBridge. Check the external item ID format before switching.',
  '开启后即使商店隐藏交易消息，也会通知玩家交易失败。':
    'Show trade failures even if the shop hides transaction messages.',
  '设置玩家加入服务器后的数据加载延迟及重置任务的处理频率。每游戏刻处理的条目数会影响服务器负载。':
    'Schedule player data loading and resets. The number of entries processed each tick affects server load.',
  '玩家加入服务器后加载缓存前的等待时间，单位为游戏刻。跨服切换时，可延长等待时间以便原服务器完成保存。':
    'Game ticks before loading a player’s cache after joining. Increase this if the previous server needs more time to save.',
  '将接近的刷新时刻合并，并限制每刻的任务量。':
    'Group resets due at similar times and limit the work per tick.',
  '合并相邻重置任务时允许的最大延迟，单位为秒。0 表示不合并，上限为 3600。':
    'Maximum delay in seconds for grouping resets. Use 0 to disable grouping. The maximum is 3600.',
  '每个游戏刻最多处理的重置条目数，上限 10000。过小可能延后刷新。':
    'Maximum entries to reset per game tick, up to 10,000. A low value may delay resets.',
  '指定玩家出售物品时的匹配规则和收益计算方式。':
    'Choose how to match items offered for sale and calculate the payout.',
  'Bukkit 要求物品一致；ItemFormat 可忽略指定属性，例如允许出售耐久不同的工具。':
    'Bukkit requires matching items. ItemFormat can ignore selected differences, such as tool durability.',
  '仅在出售匹配方式为 ItemFormat 时生效。':
    'Only applies when ItemFormat is used for sale matching.',
  '开启后，玩家物品多出的属性也须在商店配置中存在，例如额外的附魔。':
    'Require extra properties on a player’s item, such as enchantments, to also exist in the shop configuration.',
  '指定匹配时忽略的属性。例如 damage 表示忽略耐久损耗，enchants.sharpness 表示仅忽略锋利等级。':
    'Ignore differences in the listed properties. Use damage to ignore durability or enchants.sharpness to ignore only the Sharpness level.',
  '执行全部出售时，减少逐件商品发送的交易提示。':
    'Reduce individual trade messages during Sell All.',
  '指定全部出售时跳过的商品，防止误售。':
    'Exclude products from Sell All to prevent accidental sales.',
  '每行填写一个商店 ID 和商品 ID，以 ;; 分隔，例如 hideshop;;A。商品 ID 不等同于材质 ID。':
    'Enter one ShopID;;ProductID per line, such as hideshop;;A. Use the product ID, not a material ID.',
  '设置出售棒的触发方式和冷却时间。外观、使用次数和收益倍率由 sell_sticks 目录中的配置决定。':
    'Set activation controls and cooldown for sell sticks. Configure appearance, uses and multipliers in sell_sticks.',
  '指定用左键、右键或两者点击容器时触发出售。':
    'Choose whether left-clicking, right-clicking or either action on a container triggers a sale.',
  '连续两次使用之间的最短间隔，单位为游戏刻。小于 5 的值按 5 处理。':
    'Minimum game ticks between uses. Values below 5 are treated as 5.',
  '控制自动出售箱的扫描频率、消息和全息显示。需要付费版。':
    'Configure automatic sell chest scans, messages and holograms. Requires Premium.',
  '输出自动出售箱的处理日志，用于排查容器未出售等问题。':
    'Log sell chest processing to help diagnose missed sales.',
  '相邻两批出售箱的处理间隔，单位为游戏刻。正常情况下，600 游戏刻约为 30 秒。':
    'Game ticks between batches of chests. At normal speed, 600 ticks take about 30 seconds.',
  '每批处理的出售箱数量。减小批量可分散集中出售造成的服务器负载。':
    'Chests processed per batch. A smaller batch spreads the work across more ticks.',
  '自动出售完成后向玩家发送结算消息。': 'Send the player a summary after an automatic sale.',
  '本次出售未产生收入时，替代价格显示的文字。':
    'Text displayed instead of a price when a sale earns nothing.',
  '在出售箱上方显示剩余次数、上次收入等文字。':
    'Show remaining uses, previous earnings and other information above a sell chest.',
  '选择服务器已安装的全息显示插件。': 'Select a hologram plugin installed on the server.',
  '限制一次最多出售的数量。−1 表示不额外限制。':
    'Maximum quantity per sale. Use −1 for no additional limit.',
  '执行全部出售时，计算可出售份数的尝试次数。次数越多，动态数量计算的开销越大。':
    'Number of attempts to calculate the sellable quantity during Sell All. Mainly affects the cost of dynamic quantity calculations.',
  '控制出售流程是否处理潜影盒中的物品。': 'Include items inside shulker boxes when selling.',
  '根据玩家条件调整出售收入，例如为 VIP 玩家设置 1.1 倍收益。此功能需要付费版。':
    'Adjust proceeds based on player conditions, such as a 1.1 multiplier for VIPs. Requires Premium.',
  '显示倍率生效前的原始价格，方便玩家比较。':
    'Show the original price before applying multipliers.',
  'MAX 仅采用最高倍率；STACK 将符合条件的倍率相乘，例如 0.9 × 1.1 = 0.99。':
    'MAX uses the highest matching multiplier. STACK multiplies all matching values, for example 0.9 × 1.1 = 0.99.',
  'default 为默认倍率，其他 ID 对应同名条件组。1 表示原价，1.2 表示加价 20%。':
    'default is the base multiplier. Other IDs refer to condition groups. A value of 1 keeps the price; 1.2 adds 20%.',
  '条件组 ID 与倍率 ID 相同。仅符合该组条件的玩家可使用此倍率。':
    'Use the multiplier ID as the condition group ID to determine who qualifies.',
  '根据玩家实际交付的物品逐项修正出售价格。对应商品须启用 price-modifier。':
    'Apply each price adjustment to the submitted item. Enable price-modifier on the product.',
  '对启用价格修正的商品，使用此菜单接收物品并计算实际出售价格。':
    'Use this deposit menu to price the items submitted for products with price adjustments.',
  '根据耐久损耗降低出售价格。出售匹配规则须允许物品的损伤值不同。':
    'Reduce the price for lost durability. The matching rules must allow different damage values.',
  '用正则表达式从物品描述中提取数值，作为售价或倍率。':
    'Extract a number from item lore using a regular expression and use it as a price or multiplier.',
  '通过 NBTAPI 读取物品数据中的数值作为售价或倍率。':
    'Use NBTAPI to read a numeric value from item data as the price or multiplier.',
  '根据 MythicChanger 的物品匹配规则调整倍率。':
    'Adjust the multiplier using MythicChanger item matching rules.',
  '控制发放物品时的堆叠方式和背包空间检查。':
    'Control item stacking and inventory capacity checks when granting items.',
  'BUKKIT 使用服务器的物品发放逻辑。SMART 按原版堆叠上限发放，并支持空间检查。':
    'BUKKIT uses server item handling. SMART respects vanilla stack sizes and supports inventory checks.',
  '使用 SMART 时，在发放物品前检查背包剩余空间。':
    'With SMART, check for enough inventory space before delivering items.',
  '设置全局界面和交互规则。单个商店可覆盖对应的菜单和按钮配置。':
    'Global interface and control settings. Individual shops can override menu and button settings.',
  '强制所有支持的菜单使用指定界面，覆盖单个菜单的开关。界面不可用时改用箱子菜单。':
    'Force a single interface for supported menus, overriding individual switches. If unavailable, fall back to a chest menu.',
  'inventory 表示箱子菜单，form 表示基岩版表单。其他模式需要对应的客户端或服务端支持。':
    'inventory opens a chest menu. form opens a Bedrock form. Other modes require compatible client or server support.',
  '填写 ui 目录中的样式 ID。留空则保留菜单所选样式。':
    'Style ID from the ui folder. Leave blank to keep the style selected by the menu.',
  '指定可复用的默认界面样式，文件存放在 ui 目录。':
    'Select the default shared interface style from the ui folder.',
  '配置 Java 版对话框中的物品、输入框、详情和操作按钮。':
    'Configure items, inputs, product details and action buttons in Java dialogs.',
  '购买或出售后保持商品详情对话框打开。': 'Keep the product dialog open after a purchase or sale.',
  '按材质为文字标签添加物品图标。': 'Add a material icon to text labels.',
  'Ore 或物品操作列表已显示图标时，隐藏重复的文字图标。':
    'Hide duplicate inline icons when Ore or the item action list already shows the item.',
  '使用 {namespace}、{atlas} 和 {path} 生成物品图标标签。':
    'Combine {namespace}, {atlas} and {path} to build the item sprite tag.',
  '配置 Ore 对话框资源包和物品数量显示。':
    'Set the Ore resource pack format and item quantity display.',
  '为 Ore 商品显示物品图标和数量。': 'Show item icons and quantities on Ore product cards.',
  '物品数量为 1 时不在图标上叠加数字。': 'Hide the number on the icon when the quantity is 1.',
  '0 表示按当前 Minecraft 版本选择资源包格式。适配其他客户端版本时可指定格式编号。':
    'Use 0 to select the pack format for the server’s Minecraft version. Override it only for a different client version.',
  '为基岩版玩家使用表单界面，需要付费版及相应的玩家识别方式。':
    'Use forms for Bedrock players. Requires Premium and a supported player detection method.',
  '玩家点击商品时直接执行指定动作，不打开详情表单。删除此项可恢复详情表单。':
    'Run this action when the player taps a product, bypassing the details form. Remove it to restore the form.',
  '尝试在基岩版玩家成功交易后重新打开商店。':
    'Try to reopen the shop after a successful Bedrock trade.',
  'FLOODGATE 通过 Floodgate 检测玩家；UUID 根据玩家标识判断。':
    'FLOODGATE uses Floodgate to detect Bedrock players. UUID uses their player identifier.',
  '按资源路径自动给基岩版菜单按钮添加图标。':
    'Add Bedrock button icons automatically using texture paths.',
  '生成图标地址的模板。{version} 为游戏版本，{path} 为材质纹理路径。':
    'Icon URL template. {version} is the game version and {path} is the material’s texture path.',
  '根据商品支持的交易方向显示附加价格行。留空时不显示。':
    'Show a second line for prices based on the available trade directions. Leave blank to hide it.',
  '控制 ArcMenu 界面的全局可用性，具体布局在菜单或 ui 样式文件中设置。':
    'Enable ArcMenu globally. Layouts are configured in menus or shared styles under ui.',
  '对物品栏交互执行额外检查，减少异常操作导致物品重复的风险。':
    'Run additional inventory interaction checks to reduce the risk of item duplication.',
  '配置玩家输入流程使用的关键词。': 'Configure the keywords used when prompting players for input.',
  '设置箱子菜单的连续点击和重新打开间隔，单位为游戏刻。':
    'Limit repeated clicks or reopening of chest menus, in game ticks.',
  '两次点击之间的最短间隔。−1 表示不限制。正常情况下，20 游戏刻约为 1 秒。':
    'Minimum ticks between clicks. Use −1 to disable. At normal speed, 20 ticks take about one second.',
  '重新打开菜单前需要等待的游戏刻数。−1 表示不限制。':
    'Game ticks to wait before reopening a menu. Use −1 for no limit.',
  '忽略玩家在菜单边界以外的点击。': 'Ignore clicks outside the menu.',
  '刷新标题中的动态数据，需要付费版和 PacketEvents。':
    'Refresh dynamic values in the title. Requires Premium and PacketEvents.',
  '刷新界面中的按钮、展示物品和描述占位符。':
    'Refresh buttons, display items and placeholders in lore.',
  '设置全部出售界面的容量、标题和不可放入物品的位置。':
    'Configure the Sell All menu’s capacity, title and blocked slots.',
  '禁止放入待出售物品的槽位编号，每行一个。':
    'Slots that cannot accept items for sale. Enter one slot number per line.',
  '指定搜索菜单和清空搜索词的方式。': 'Choose the search menu and how players clear a search term.',
  '指定玩家收藏功能可以打开的菜单。': 'Choose which menus can be opened by the favourites feature.',
  '分别为双向交易、仅限购买和仅限出售的商品设置数量选择菜单及交易份数上限。':
    'Assign quantity menus and limits separately for two-way, buy-only and sell-only products.',
  '玩家执行无参数的商店命令时默认打开的菜单。':
    'Default menu opened when the shop command has no arguments.',
  '指定入口菜单的普通菜单 ID，例如 main。': 'ID of the common menu to open, such as main.',
  '为商品操作绑定鼠标或键盘按键。单个商品可覆盖默认绑定。':
    'Bind product actions to mouse buttons or keys. Individual products can override the bindings.',
  '定义自定义点击动作，例如整组购买。需在「点击绑定」中设置触发按键。':
    'Define custom actions such as buying a stack. Assign controls to them under Click bindings.',
  '限制隐藏商品是否可通过界面以外的途径交易。':
    'Control whether hidden products can be traded outside the menu.',
  '要求商品在菜单中可见后才允许相应交易。':
    'Require the product to be visible in the menu before trading.',
  '交易前同时检查商店菜单的打开条件，防止绕过菜单限制。':
    'Check the shop menu’s opening conditions before a trade to prevent bypassing restrictions.',
  '商品未单独配置交易次数时使用的重置规则、初始值和上限。':
    'Default reset rules, initial count and limits for products without their own trade count settings.',
  '首次记录购买和出售次数时使用重置值，替代默认的 0。':
    'Start new purchase and sale counters at the reset value instead of zero.',
  '最大值仅限制累计总量占位符，不作为每个周期的交易上限。':
    'Apply the maximum only to lifetime total placeholders, not to the limit per reset period.',
  '将需要刷新的条目加入重置队列，到期后自动刷新。':
    'Schedule automatic resets for entries when they expire.',
  '控制公式、函数，以及交易金额的计算精度。':
    'Configure formulas, functions and calculation precision for trade amounts.',
  '允许在支持的金额和数量字段中计算表达式。':
    'Allow expressions in supported amount and quantity fields.',
  '允许在算式中调用 US 支持的数学函数。':
    'Allow the mathematical functions supported by UltimateShop.',
  '数学结果保留的小数位数。倍率计算也会受影响。':
    'Number of decimal places retained in calculations, including multipliers.',
  '按指定的小数位数对价格和商品数量四舍五入。此设置会影响实际交易结果。':
    'Round prices and product quantities to this precision. This changes the actual trade, not just the displayed text.',
  '调整玩家看到的数字格式；交易计算精度在 math 中设置。':
    'Change how numbers appear to players. Set calculation precision under math.',
  '用 DecimalFormat 模板控制整数和小数的显示。':
    'Use DecimalFormat patterns for integers and decimals.',
  '0 表示必须显示，# 表示可选位。例如 #,##0.00 固定显示两位小数。':
    '0 is a required digit; # is optional. For example, #,##0.00 always shows two decimal places.',
  '设置整数的分组方式。例如使用 #,##0 时，12345 显示为 12,345。':
    'Set integer grouping. For example, #,##0 displays 12345 as 12,345.',
  '去掉小数末尾多余的零，例如 1.50 显示为 1.5。':
    'Remove trailing zeros from decimals, such as 1.50 → 1.5.',
  '记录购买和出售明细，可写入文件或数据库。此功能需要付费版。':
    'Record purchases and sales in a file or database. Requires Premium.',
  'file 写入日志文件；database 需要同时启用数据库。':
    'file writes to log files. database requires a database connection to be enabled.',
  '先在内存中缓存交易记录，达到批量上限或指定时间间隔后写入。':
    'Buffer trades in memory. Write them at a set interval or when the batch is full.',
  '两次写入之间的游戏刻数。正常情况下，200 游戏刻约为 10 秒。':
    'Game ticks between writes. At normal speed, 200 ticks take about 10 seconds.',
  '待写入的记录数达到此上限时，立即写入。':
    'Write the batch early when this many records are queued.',
  '文件模式下的日志文件名。留空则仅打印到控制台。':
    'Log file name in file mode. Leave blank for console output only.',
  '每笔交易记录的文本格式，支持 {player}、{item-name}、{amount} 和 {price} 等占位符。':
    'Template for each transaction. Supports {player}, {item-name}, {amount}, {price} and other placeholders.',
  '日志中 {time} 的显示格式，例如 yyyy-MM-dd HH:mm:ss。':
    'Format of {time} in logs, for example yyyy-MM-dd HH:mm:ss.',
  '统一设置菜单中的物品名称、数量以及额外描述。':
    'Default item names, quantities and additional lore shown in menus.',
  '按玩家语言显示物品名称，需要 Paper 1.17.1+。':
    'Show item names in the player’s language. Requires Paper 1.17.1 or later.',
  '在 Java 版物品名称旁显示物品图标。需要 Paper 1.21.9 及以上版本。':
    'Add item sprites to names for Java players. Requires Paper 1.21.9 or later.',
  '数量占位符显示物品总数。例如每份含 10 件物品，购买 64 份时显示 640。':
    'Show total item counts in quantity placeholders. For example, 64 units of 10 items display as 640.',
  '未设置展示物品时，使用首个商品条目的物品作为菜单图标。':
    'When no display item is set, use the first product entry as the menu icon.',
  '为商品附加统一描述。以 @ 和小写字母开头的行带有显示条件。':
    'Append common lore to products. Lines starting with @ and a lowercase letter have display conditions.',
  '设置价格、状态、刷新时间和点击提示等占位符的显示方式。':
    'Format placeholders for prices, status, refresh times and click hints.',
  '统一设置价格折扣、涨跌标记和金额格式。':
    'Apply discounts, price indicators and amount formatting across prices.',
  '为动态价格上涨、下降和持平设置不同提示。':
    'Use different indicators for price increases, decreases and unchanged prices.',
  '控制是否允许在交易数量中解析数据占位符。': 'Allow data placeholders in trade quantities.',
  '设置由 Cron 表达式计算出的日期格式。': 'Date format for times calculated from Cron expressions.',
  '设置下次刷新时刻和永不刷新的显示文本。':
    'Choose how to display the next refresh and cases without a refresh.',
  '分别设置剩余时间含天数和不含天数时的显示格式。':
    'Set separate countdown formats with and without days.',
  '调整多项价格的连接符、换行、物品图标和缺省提示。':
    'Set separators, line breaks, item icons and fallback text for prices.',
  '根据玩家能否交易显示不同的点击提示。大量商品同时刷新时会增加开销。':
    'Show click hints based on trade eligibility. Frequent updates across many products can increase server load.',
  '出售棒剩余次数等占位符的显示文本。': 'Text for sell stick placeholders such as remaining uses.',
  '出售箱剩余次数等占位符的显示文本。': 'Text for sell chest placeholders such as remaining uses.',
  '设置动态价格状态标记的可用范围。': 'Choose where dynamic price indicators are available.',
  '配置服务器数据库连接。导出的配置会保留连接信息，请妥善保管。':
    'Database connection for the server. Exports retain connection details; store them securely.',
  '目标数据库的 JDBC 连接地址，需要包含主机、端口和数据库名。':
    'JDBC connection URL including the host, port and database name.',
  '传递给数据库驱动的连接参数，可按需添加驱动支持的其他键。':
    'Options passed to the database driver. Additional driver-supported keys are allowed.',
  '在多个子服之间共享交易数据。此功能需要付费版和共享存储。':
    'Share trade data across servers. Requires Premium and shared storage.',
  '只在一个主服务器上开启，以免多台服务器重复写入全局占位符。':
    'Enable on a single primary server to prevent duplicate writes to global placeholders.',
  '交付商品前，在共享数据库中预留全服额度。数据库不可用时拒绝受限交易。':
    'Reserve server-wide capacity in shared SQL storage before delivery. Limited trades are rejected if the database is unavailable.',
  '通过 Redis 发布跨服变更通知。共享次数仍由 SQL 保存。':
    'Publish change notifications through Redis. Shared trade counts remain in SQL.',
  'Redis 连接地址，可能包含登录信息。未指定时使用单独设置的主机和端口。':
    'Redis connection URI. It may include credentials. When omitted, the separate host and port settings are used.',
  'Redis 主机名或 IP 地址。': 'Redis host name or IP address.',
  'Redis 监听端口，默认 6379。': 'Redis listening port. Defaults to 6379.',
  '客户端连接的 Redis 逻辑数据库编号。': 'Logical Redis database number for this connection.',
  '使用加密连接，需要 Redis 端支持。':
    'Use an encrypted connection. The Redis server must support it.',
  'Redis 操作超时时间，单位为毫秒。': 'Timeout for Redis operations, in milliseconds.',
  '接收同步通知的频道。同一同步组中的服务器须使用相同的频道。':
    'Channel for synchronisation messages. Servers in one group must use the same channel.',
  '区分通知来源。留空时自动生成唯一 ID。':
    'Identifies the server that sent a notification. Leave blank to generate a unique ID.',
  '允许服务器自动下载所需的 Jedis 依赖。':
    'Allow the server to download the required Jedis dependency automatically.',
  '指定商品外层条件组的字段名。已有配置中的条件键须与此设置一致。':
    'Rename the outer condition group fields. Update the corresponding keys in existing configurations.',
  '设置插件的时间偏移量，用于校准计划刷新时刻。':
    'Offset the plugin clock to align scheduled refreshes with server time.',
  '定期保存服务器中的插件数据。网页编辑器的草稿单独保存在本地。':
    'Save the running plugin’s data at regular intervals. Web editor drafts are stored separately.',
  '服务器自动保存数据的间隔，单位为游戏刻。正常情况下，6000 游戏刻约为 5 分钟。':
    'Game ticks between saves. At normal speed, 6000 ticks take about five minutes.',
  '隐藏自动保存提示，不影响定时保存。': 'Hide automatic save messages without disabling saves.',
  '加载时跳过对指定插件的检查。仅在确认兼容的情况下填写插件名。':
    'Skip checks for the listed plugins during loading. Only list plugins known to be compatible.',
  '数据库登录用户名。': 'Database user name.',
  'Redis 验证使用的用户名。': 'User name for Redis authentication.',
  '服务器连接密码。导出时写入原配置，分享文件前请先移除。':
    'Server connection password. Exports contain the original value. Remove it before sharing the file.',
  '每秒解析一次占位符。商品较多时可改为仅在点击后更新。':
    'Resolve placeholders once per second. For large shops, consider refreshing only after a click.',
  '玩家点击按钮后立即刷新相关占位符。':
    'Refresh the affected placeholders immediately after a button click.',
  '刷新标题后重新发送界面物品数据，供需要重新同步的客户端使用。':
    'Resend menu item data after updating the title for clients that need to resynchronise.',
  '玩家输入指定关键词时中止输入，并执行取消动作。':
    'Typing this keyword cancels the current input and runs the cancellation actions.',
  '玩家输入此关键词时清空已有搜索词。': 'Typing this keyword clears the current search.',
  '当前商品不能交易时不弹出数量选择界面。':
    'Skip the quantity menu when the product cannot be traded.',
  '展示商品数量时遵守物品的最大堆叠限制。':
    'Respect the item’s maximum stack size when displaying quantities.',
  '数量选择菜单中允许选择的最大交易份数。':
    'Maximum number of units selectable in this quantity menu.',
  '控制对话框中是否显示商品图标。': 'Display the product’s item icon in the dialog.',
  '动态价格不应用此项调整。': 'Exclude dynamic prices from this adjustment.',
  '清单中的商店不受本项调整影响，每行填写一个商店 ID。':
    'Exclude listed shops from this adjustment. Enter one shop ID per line.',
  '按购买和出售分别应用条件占位符，适用于商店统一折扣。':
    'Apply conditional placeholders to buy and sell prices separately, for example to offer shop-wide discounts.',
  '根据动态价格与基准价的比较插入涨跌标记。公式的第一个数应为基准价。':
    'Compare the dynamic price with the base price and insert a trend indicator. The first number in the formula must be the base price.',
  '用指定表达式替换价格显示中的 {amount}，不改变实际扣款。':
    'Replace {amount} in displayed prices with the expression result without changing the charge.',
  '使用指定文本模板或格式化占位符显示 {amount}。':
    'Use a text template or formatting placeholder to display {amount}.',
  '购买时采用的条件占位符 ID。': 'ID of the conditional placeholder used for purchases.',
  '出售时采用的条件占位符 ID。': 'ID of the conditional placeholder used for sales.',
  '允许在数量公式中使用数据占位符。没有动态数值时可关闭以减少计算。':
    'Allow data placeholders in quantity formulas. Disable if all quantities are fixed to reduce processing.',
  '允许在普通文本位置使用状态占位符。': 'Allow status placeholders in ordinary text.',
  '在可选价格之间插入的分隔符，例如“或”。': 'Separator for alternative prices, such as “or”.',
  '在必须同时支付的价格之间插入的分隔符，例如“+”。':
    'Separator for costs that must all be paid, such as “+”.',
  '将多行价格合并为一行时，用于替换换行符的文本。':
    'Text replacing line breaks when combining multiple price lines.',
  '在单行价格显示中需要过滤的文字。': 'Text to remove from single-line prices.',
  '以物品作为价格时，显示对应的物品图标。': 'Show the item sprite when the price is an item.',
  '价格信息无法解析时显示的备用文字。': 'Fallback text when a price cannot be resolved.',
  '无法识别价格类型时显示的文字。': 'Text shown for an unknown price type.',
  '商品没有配置对应价格时显示的文字。':
    'Text shown when a product has no price for this trade direction.',
  '使用次数不限时显示的文字。': 'Text shown for unlimited uses.',
  '剩余时间至少一天时使用的格式。': 'Countdown format when at least one day remains.',
  '不足一天时使用的倒计时格式。': 'Countdown format when less than one day remains.',
  '没有计划刷新时显示的文字。': 'Text shown when no refresh is scheduled.',
  '高于基准价时显示。': 'Shown when the price exceeds the base price.',
  '低于基准价时显示。': 'Shown when the price is below the base price.',
  '与基准价相同时显示。': 'Shown when the price equals the base price.',
  '输入框中显示的提示文字。': 'Prompt displayed in the input field.',
  '设置当前界面中各操作按钮的文字。': 'Custom labels for action buttons in this interface.',
  '收藏编辑界面的说明文字以及排序、移除和返回按钮。':
    'Description and labels for reordering, removing and returning while editing favourites.',
  '商品详情界面的标题、展示物品和操作按钮。': 'Title, item and action buttons in product details.',
  '搜索界面使用的输入提示和执行按钮。': 'Input prompt and action button for search.',
  '玩家输入搜索文本时使用的关键词。': 'Keyword for the search input.',
  '设置数量选择弹窗的物品、标题与输入框。': 'Item, title and input field for the quantity dialog.',
  '购买和出售选择界面的标题与数量提示。': 'Title and quantity prompt for the trade form.',
  '没有自定义按钮名称时显示的文字。': 'Text shown when no custom button label is set.',
  '打开详情时使用的显示文本。': 'Text used to open product details.',
  '界面的槽位总数，每行 9 个槽位。': 'Total number of menu slots. Each row has nine slots.',
  '显示在玩家界面顶部的文字。': 'Text at the top of the player’s screen.',
  '只允许购买时使用的设置。': 'Settings for products that can only be bought.',
  '只允许出售时使用的设置。': 'Settings for products that can only be sold.',
  '同时支持购买和出售时使用的设置。': 'Settings for products that can be bought and sold.',
  '在服务器时间上增加或减去的小时数。': 'Hours to add to or subtract from server time.',
  '在服务器时间上增加或减去的分钟数。': 'Minutes to add to or subtract from server time.',
  '在服务器时间上增加或减去的秒数。': 'Seconds to add to or subtract from server time.',
  '指定外层条件组使用的键名。组内 ID 须与对应条目一致。':
    'Key for the outer condition group. Each group ID must match the entry it controls.',
  '选择此功能要打开的菜单文件 ID，省略 .yml 后缀。':
    'Menu file ID to open, without the .yml extension.',
  '日期与时间的显示模板。{lang} 使用当前语言文件中的默认值。':
    'Date and time pattern. Use {lang} for the current language file’s default.',
  '选择原版材质或 items 目录中保存的物品 ID。使用第三方物品时以插件来源为准。':
    'Choose a vanilla material or a saved item ID from items. For third-party items, the specified plugin supplies the item.',
  '每组物品的数量，支持占位符和算式。展示数量不影响实际交易份数。':
    'Items per stack. Supports placeholders and expressions. Changing the display quantity does not change the trade quantity.',
  '计算完成后允许的最小数量，避免动态值过低。':
    'Minimum quantity allowed after evaluating a dynamic value.',
  '计算完成后允许的最大数量，避免动态值过高。':
    'Maximum quantity allowed after evaluating a dynamic value.',
  '指定提供物品的插件和对应的物品 ID。手动设置的属性会覆盖原物品的外观。':
    'Choose the plugin that supplies the item and specify its ID. Manually set properties override the original appearance.',
  '仅在物品提供插件区分类型或分类时填写。':
    'Only needed if the item plugin distinguishes types or categories.',
  '需要付费版和 Paper 1.21.5 及以上版本。组件在普通属性之后应用，同名属性以组件为准。':
    'Requires Premium and Paper 1.21.5 or later. Components are applied after regular properties and take priority on conflicts.',
  '在对话框的物品名称前显示图标。填写完整标签，例如 <sprite:"minecraft:items":item/diamond>。':
    'Show an icon before the item name in dialogs. Enter the full tag, e.g. <sprite:"minecraft:items":item/diamond>.',
  '物品的自定义名称，支持颜色和占位符。':
    'Custom name shown on the item. Supports colours and placeholders.',
  '设置物品显示名。需要使用现代物品名称组件时填写 item-name。':
    'Set the display name. For the modern base name component, use item-name.',
  '物品的基础名称，与铁砧可改变的自定义名称分开设置。':
    'Base name of the item, separate from the custom name that an anvil can change.',
  '设置物品提示框中的描述文字。价格、库存和操作提示可分行显示。':
    'Edit the item’s lore one line at a time. Prices, stock and control hints can use separate lines.',
  '每个槽位可堆叠 1 至 99 件物品。设有最大耐久值的物品须设为 1。':
    'Maximum items per slot, from 1 to 99. Set to 1 for items with maximum durability.',
  '定义食用后恢复的饥饿值、饱和度和满饥饿时能否食用。':
    'Set hunger and saturation restored, and whether the item can be eaten when full.',
  '按方块设置采掘速度、正确掉落和每次挖掘消耗的耐久。':
    'Set mining speed, drop eligibility and durability cost per block.',
  '填写已注册的唱片曲目标识，使该物品能在唱片机中播放。':
    'A registered jukebox song ID that makes the item playable in a jukebox.',
  '在物品提示中显示对应的唱片曲目。': 'Show the corresponding jukebox track in the tooltip.',
  '阻止掉落的物品被火烧毁。新版可使用伤害免疫标签。':
    'Prevent dropped items from burning. Newer versions also support damage resistance tags.',
  '隐藏整个物品提示框。仅需隐藏部分属性时，可设置物品标记。':
    'Hide the entire tooltip. To hide selected properties instead, use item flags.',
  '阻止正常使用导致的耐久消耗。': 'Prevent normal use from reducing durability.',
  '影响默认物品名称的稀有度颜色，不改变掉落概率。':
    'Change the default name colour for the item’s rarity. Drop chances are unaffected.',
  '只隐藏选定的提示信息，不移除对应数据。例如 HIDE_ENCHANTS 可隐藏附魔文字。':
    'Hide selected tooltip details without removing data. For example, HIDE_ENCHANTS hides enchantment text.',
  '为物品添加生效的附魔。每个键是附魔 ID，值是附魔等级。':
    'Apply active enchantments. Each key is an enchantment ID and its value is the level.',
  '附魔书中保存的附魔，不会直接给当前物品提供相应效果。':
    'Enchantments stored on a book. They do not give their effects to the book itself.',
  '控制附魔光效。即使没有附魔也可以显示光效。':
    'Control the enchantment glint, even on items without enchantments.',
  '供资源包匹配物品外观的模型数据。需要对应资源包才能看到变化。':
    'Model data used to choose the item’s appearance. Requires a matching resource pack.',
  '改变物品装备后的属性，例如主手攻击力、护甲值或移动速度。':
    'Change attributes while equipped, such as main-hand damage, armour or movement speed.',
  '物品已消耗的耐久值，0 表示全新物品。':
    'Durability already consumed, not durability remaining. Zero means new.',
  '可用的耐久总量，须为正整数。请同时将最大堆叠设为 1。':
    'Total durability as a positive integer. Set the maximum stack size to 1.',
  '旗帜花纹按行叠加，每行写作“图案: 颜色”，例如 BORDER: BLACK。':
    'Layer banner patterns in order. Use one pattern: colour pair per line, for example BORDER: BLACK.',
  '基础药水类型。旧版本还支持指定延长持续时间和增强效果的选项。':
    'Base potion type. Older versions also accept flags for extended and enhanced effects.',
  '每行一种效果，通常包含效果 ID、持续刻数、增幅和粒子等开关。':
    'One effect per line, usually including its ID, duration in ticks, amplifier and particle settings.',
  '设置可染色物品的颜色。请按物品类型使用颜色名、RGB 或十六进制值。':
    'Set a dyeable item’s colour using a colour name, RGB or a hexadecimal value as appropriate.',
  '分别指定盔甲纹饰的材料和图案，两者都需要服务端支持。':
    'Set the armour trim material and pattern. Both must be supported by the server.',
  '设置热带鱼桶中鱼的花纹颜色。': 'Pattern colour of the fish in a tropical fish bucket.',
  '指定热带鱼桶中鱼的图案类型。': 'Pattern type of the fish in a tropical fish bucket.',
  '玩家头颅的纹理数据。自定义纹理需在设置 PLAYER_HEAD 材质后另行指定。':
    'Texture data for a player head. Selecting PLAYER_HEAD alone does not supply a custom texture.',
  '烟花的飞行强度，影响升空高度。': 'Firework flight power, which affects launch height.',
  '设置爆炸形状、轨迹、闪烁与起始和渐变颜色。':
    'Set the explosion shape, trail, flicker, initial colours and fade colours.',
  '按槽位分别配置物品的材质、数量和组件。':
    'Configure the material, quantity and components of the item in each slot.',
  '使用完整的物品格式配置内含物品。': 'Set an embedded item using the complete item format.',
  '设置刷怪笼生成的原版实体类型。': 'Vanilla entity type produced by the spawner.',
  '两轮生成的最短间隔，单位为游戏刻。': 'Minimum game ticks between spawn attempts.',
  '两轮生成的最长间隔，单位为游戏刻。': 'Maximum game ticks between spawn attempts.',
  '附近实体数量达到上限时暂停生成。': 'Pause spawning when nearby entities reach this count.',
  '玩家进入指定范围后激活刷怪笼。': 'Activate the spawner when a player enters this radius.',
  '控制实体相对刷怪笼的生成范围。': 'Set the spawn radius around the spawner.',
  '设置山羊角等乐器使用的已注册音色 ID。':
    'Registered instrument ID for a goat horn or another instrument.',
  '铁砧使用的先前工作惩罚值，会影响再次加工的花费。':
    'Prior work penalty used by anvils. It affects the cost of subsequent operations.',
  '设置附魔能力值，影响附魔台生成的附魔。':
    'Enchantability affects the enchantments offered by an enchanting table.',
  '允许装备后滑翔。通常配合可装备在胸部的物品使用。':
    'Allow gliding while equipped, typically in the chest slot.',
  '填写资源包中的物品模型键，例如 minecraft:diamond_sword。':
    'Item model key in the resource pack, for example minecraft:diamond_sword.',
  '使用自定义提示框背景和边框，需要资源包提供同名样式。':
    'Custom tooltip background and border. Requires a style with the same ID in the resource pack.',
  '设置使用后的冷却秒数，可让具有相同分组的物品共享冷却。':
    'Cooldown in seconds after use. Items in the same group can share the cooldown.',
  '决定装备部位、穿戴音效、适用实体和是否可以交换装备。':
    'Set the equipment slot, equip sound, eligible entities and whether equipment can be swapped.',
  '使用伤害类型标签阻止某类伤害，例如 minecraft:is_fire，不写前导 #。':
    'Ignore damage in a damage type tag, for example minecraft:is_fire. Omit the leading #.',
  '使用 MythicChanger 设置交付规则，例如允许玩家提交钻石或绿宝石。购买时仍按商品配置发放物品。':
    'Use MythicChanger to match submitted items, for example accepting either diamonds or emeralds. Purchases still grant the configured item.',
  '读取玩家现有数值与目标数量比较。实际扣减或增加需配置对应动作。':
    'Compare the player’s current value with the required amount. Configure actions separately to add or deduct the amount.',
  '通过服务器已安装的经济插件扣除或发放货币。例如 Vault 用于接入服务器的主要经济系统。':
    'Use an installed economy plugin to debit or credit currency. For example, Vault connects to the server’s main economy.',
  '未指定经济插件时，exp 表示经验值，levels 表示经验等级。使用多货币插件时填写对应的货币 ID。':
    'Without a plugin, exp uses experience points and levels uses experience levels. For a multi-currency plugin, supply the currency ID.',
  '价格显示模板。{amount} 是数值，{display} 是物品名，{status} 是动态涨跌标记。':
    'Price display template. {amount} is the amount, {display} the item name and {status} the price trend.',
  '选择 shared_prices 中的价格模板。当前条目自定义的字段会覆盖模板中的同名字段。':
    'Choose a template in shared_prices. Local fields override matching fields in the template.',
  '此价格开始生效的交易次数，包含指定次数。逐份结算需使用 ANY 或 ALL。':
    'First trade count at which this price applies, inclusive. Use ANY or ALL to evaluate each unit separately.',
  '本价格最后一次生效的交易次数。与开始次数配合可设置阶梯价。':
    'Last trade count at which this price applies. Combine with the starting count to create price tiers.',
  '指定此价格生效的交易次数，例如仅在第 1、5、10 次交易时打折。固定单价模式不逐份判断。':
    'Apply only on listed counts, such as trades 1, 5 and 10. Classic modes do not evaluate each unit separately.',
  '仅在满足条件时选用此条目。此阶段的 {amount} 固定为 1。':
    'Skip this entry if its conditions fail. At this stage {amount} is always 1.',
  '旧版适用条件，仅决定条目是否参与交易。新增配置建议使用 apply-conditions。':
    'Legacy eligibility conditions. For new configurations, use apply-conditions.',
  '选用条目后，若未满足必要条件，交易失败。此时 {amount} 表示当前条目计算得到的实际数量。':
    'Once selected, this entry must meet these conditions or the trade fails. {amount} is the actual calculated quantity.',
  '向玩家发放物品或货币时执行。仅选中的条目会触发对应动作。':
    'Run when the player receives this item or currency. Only selected entries trigger these actions.',
  '从玩家处扣除物品或货币时执行。可配置自定义货币的扣款命令。':
    'Run when collecting this entry from the player. Use these actions for custom currency deductions.',
  '关闭后仅执行发放动作，不再发放配置的物品。':
    'If disabled, run the grant actions without also giving the configured item.',
  '关闭后仅检查玩家持有的数量，不实际扣除。适用于凭证无需消耗的交易。':
    'If disabled, check the required quantity without taking it. Use this for reusable proof of access.',
  '每次可出售的最大交易份数。−1 表示不额外限制。':
    'Maximum units per sale. Use −1 for no additional limit.',
  '浮点数、布尔值、文本和颜色分别使用独立列表，排列顺序须与资源包读取的索引一致。':
    'Floats, flags, strings and colours use separate lists. Match their order to the resource pack’s indices.',
  '使用后返还的物品，例如饮用药水后返还的玻璃瓶。需填写完整的物品配置。':
    'Item returned after use, such as a glass bottle after drinking. Specify the complete item.',
  '配置硫立方体中携带的物品，可继续添加物品组件。':
    'Set the item held by a sulfur cube, including its components.',
  '配置生存与创造模式下的攻击距离。触及距离为 0–64，碰撞箱边距为 0–1。':
    'Set attack reach in Survival and Creative. Reach ranges from 0 to 64; hitbox margin ranges from 0 to 1.',
  '调整格挡延迟、冷却倍率、格挡音效和能绕过格挡的伤害标签。':
    'Set block delay, cooldown scale, block sound and damage tags that bypass blocking.',
  '使用十六进制颜色（如 #55AAFF）或 RGB 数值（如 85,170,255）设置皮革颜色。':
    'Dye leather using a colour such as #55AAFF or an RGB triplet such as 85,170,255.',
  '填写要在提示框中隐藏的组件 ID，例如 minecraft:enchantments。不会移除数据。':
    'List component IDs to hide from the tooltip, such as minecraft:enchantments. Data is preserved.',
  '设置不祥之瓶的效果增幅，取 0–4。': 'Ominous bottle effect amplifier, from 0 to 4.',
  '选择基础药水、颜色与额外效果。效果时长以游戏刻为单位。':
    'Set the base potion, colour and additional effects. Durations are in game ticks.',
  '设置告示牌正面的四行文字、染色与发光效果。':
    'Set four lines of text, dye and glow for the front of the sign.',
  '设置告示牌背面的四行文字、染色与发光效果。':
    'Set four lines of text, dye and glow for the back of the sign.',
  '控制使用物品时能否疾跑、触发振动，以及移动速度的倍率。':
    'Control sprinting, vibrations and movement speed while using the item.',
  '设置挥动动作和持续时间。Paper 26.3+ 可以分别覆盖攻击与交互动效。':
    'Choose the swing animation and its duration. Paper 26.3+ supports separate attack and interaction overrides.',
  '食用后恢复的饥饿值，2 点相当于一个完整的食物图标。':
    'Hunger points restored. Two points equal one full food icon.',
  '随食物恢复的饱和度，会影响玩家下一次开始消耗饥饿值的时间。':
    'Saturation restored, which affects how soon hunger starts decreasing again.',
  '即使饥饿值已经满也可以食用。': 'Allow the item to be eaten at full hunger.',
  '食用物品所需的时间，单位为秒，支持小数。':
    'Seconds required to finish eating. Decimal values are allowed.',
  '食用后返还给玩家的物品。': 'Item returned to the player after eating.',
  '完成一次使用操作所需的持续时间，单位为秒。':
    'Seconds the player must hold the use control to finish using the item.',
  '每挖掘一个方块消耗的耐久值。': 'Durability consumed per block mined.',
  '未被规则覆盖的方块所用的基础挖掘速度。': 'Base mining speed for blocks not covered by a rule.',
  '控制玩家在创造模式下持有该工具时是否可以破坏方块。':
    'Allow players holding this tool to break blocks in Creative.',
  '每条填写一个或多个方块 ID、挖掘速度和是否正确掉落，用英文逗号分隔。':
    'Separate block IDs, mining speed and drop eligibility with commas. A rule can include multiple block IDs.',
  '资源包按列表下标读取的数值，支持小数。':
    'Numbers addressed by index in the resource pack. Decimal values are allowed.',
  '资源包按列表下标读取的开关值。': 'Boolean flags addressed by index in the resource pack.',
  '资源包按列表下标读取的文本值。': 'Text values addressed by index in the resource pack.',
  '分别设置对应部位的颜色。排列顺序决定资源包读取颜色时使用的索引。':
    'Set the colours for each part. Their order determines the indices used by the resource pack.',
  '允许用剪刀卸下，需 Paper 1.21.6+。':
    'Allow removal with shears. Requires Paper 1.21.6 or later.',
  '用剪刀卸下装备时播放的声音键。': 'Sound key played when equipment is removed with shears.',
  '穿戴物品时播放的声音键。': 'Sound key played when this item is equipped.',
  '装备模型的资源标识，需客户端有对应资源。':
    'Equipment model resource ID. The client needs the matching resource.',
  '允许玩家直接使用物品替换当前装备。': 'Allow direct use to replace an equipped item.',
  '允许发射器将本物品装备到实体上。': 'Allow a dispenser to equip an entity with this item.',
  '穿戴者受到伤害时扣减装备耐久。': 'Reduce equipment durability when the wearer takes damage.',
  '与目标实体交互时，尝试为其穿戴该装备。': 'Attempt to equip the target entity on interaction.',
  '列出允许穿戴的实体注册表 ID，例如 minecraft:player。':
    'Registry IDs of entities allowed to equip the item, for example minecraft:player.',
  '限制可装备本物品的实体类型。': 'Restrict which entity types can equip this item.',
  '穿戴后显示的装备模型。': 'Equipment model shown when worn.',
  '佩戴时覆盖在玩家视野上的纹理。': 'Texture overlaid on the player’s view while worn.',
  '每次使用后等待的秒数，支持小数。': 'Seconds to wait after each use. Decimals are allowed.',
  '使用相同命名空间键的物品共用冷却。': 'Items with the same namespaced key share a cooldown.',
  '每次攻击消耗的武器耐久值。': 'Weapon durability consumed per attack.',
  '击中时使目标格挡失效的秒数。': 'Seconds the target cannot block after a hit.',
  '从开始使用到实际可以格挡之间的延迟，单位为秒。':
    'Delay in seconds before blocking begins after the player starts using the item.',
  '格挡被打断后，冷却时间所应用的倍率。':
    'Multiplier applied to the blocking cooldown after a guard break.',
  '格挡命中时播放的声音键。': 'Sound key played when a hit is blocked.',
  '能穿透格挡的伤害类型标签。': 'Damage type tag that bypasses blocking.',
  '最小有效攻击距离，范围 0–64。': 'Minimum effective attack reach, from 0 to 64.',
  '最大有效攻击距离，范围 0–64。': 'Maximum effective attack reach, from 0 to 64.',
  '创造模式最小攻击距离，范围 0–64。': 'Minimum Creative attack reach, from 0 to 64.',
  '创造模式最大攻击距离，范围 0–64。': 'Maximum Creative attack reach, from 0 to 64.',
  '判定命中时额外扩大的边距，范围 0–1。': 'Extra hitbox margin, from 0 to 1.',
  '生物使用物品时的触及距离倍率，范围为 0 至 2。':
    'Reach multiplier when a mob uses the item, from 0 to 2.',
  '对同一目标再次触发接触效果前等待的游戏刻数。':
    'Game ticks before contact can affect the same target again.',
  '攻击开始到生效的延迟，单位为游戏刻。':
    'Delay between the start of an attack and its effect, in game ticks.',
  '使用时沿面朝方向的位移量。':
    'Distance the player moves in the direction they face when using the item.',
  '作用在攻击伤害上的倍率，1 保持原伤害。':
    'Attack damage multiplier. A value of 1 leaves damage unchanged.',
  '击中目标时播放的声音键。': 'Sound key played when the target is hit.',
  '决定本次接触是否造成伤害。': 'Conditions for dealing damage on contact.',
  '决定本次接触是否击退目标。': 'Conditions for knocking the target back on contact.',
  '设置接触时使目标脱离坐骑的条件。': 'Conditions for dismounting the target on contact.',
  '此条件可生效的最长时间，单位为游戏刻。': 'Maximum duration of this condition in game ticks.',
  '触发条件要求的最低移动速度。': 'Minimum movement speed needed to trigger the effect.',
  '触发条件要求的最低相对速度。': 'Minimum relative speed needed to trigger the effect.',
  '命中时击退目标。': 'Knock the target back on hit.',
  '命中时使目标脱离坐骑。': 'Dismount the target on hit.',
  '允许在使用物品期间疾跑。': 'Allow sprinting while using the item.',
  '使用物品时是否产生可被检测的交互振动。':
    'Emit a detectable vibration when interacting with the item.',
  '使用期间的移动速度倍率，0 停止移动，1 保持原速。':
    'Movement speed multiplier during use. Zero prevents movement; 1 keeps normal speed.',
  '烟花爆炸后产生闪烁效果。': 'Make the firework twinkle after exploding.',
  '在烟花粒子后方显示拖尾。': 'Add a trail to firework particles.',
  '分别设置爆炸的起始色和消散时的颜色。':
    'Set separate initial and fade colours for the explosion.',
  '烟花爆炸时的初始颜色列表。': 'List of initial firework explosion colours.',
  '烟花消散时渐变到的颜色列表。': 'Colours the firework fades to before disappearing.',
  '设置基础药水类型，如 SWIFTNESS。附加效果在 effects 中单独配置。':
    'Base potion type, for example SWIFTNESS. Configure additional effects under effects.',
  '配置使用时触发的效果，按列表或编号逐条设置。':
    'Set effects triggered on use, either as a list or as numbered entries.',
  '触发概率用 0–1 表示，0.5 表示 50%。': 'Probability from 0 to 1. A value of 0.5 means 50%.',
  '播放的声音注册表键，例如 minecraft:entity.generic.eat。':
    'Registry key of the sound to play, for example minecraft:entity.generic.eat.',
  '持续使用物品时玩家看到的动作。': 'Animation shown while using the item.',
  '使告示牌文字发光。': 'Make sign text glow.',
  '修改指定实体类型对持有者的可见性系数，范围 0–10。':
    'Visibility multiplier for the holder as seen by the specified entities, from 0 to 10.',
  '决定该属性如何显示在物品提示中，需 Paper 1.21.6+。':
    'How this attribute appears in the item tooltip. Requires Paper 1.21.6 or later.',
  '穿戴物品时占用的装备槽位。': 'Slot occupied by the equipped item.',
  '动画或效果持续时间，按游戏刻填写。': 'Duration of the animation or effect in game ticks.',
  '要修改的属性，例如攻击伤害或最大生命值。':
    'Attribute to modify, such as attack damage or maximum health.',
  '属性修饰符的唯一标识，建议使用「命名空间:名称」格式。':
    'Unique ID for the modifier. Use namespace:name.',
  '增加或减少的值，负数会降低该属性。具体单位由运算方式决定。':
    'Amount to add or subtract. Negative values reduce the attribute. The operation determines the unit.',
  'ADD_NUMBER 加固定值；ADD_SCALAR 按基础值增加；MULTIPLY_SCALAR_1 乘以 1 加上修饰值。':
    'ADD_NUMBER adds a fixed amount. ADD_SCALAR scales the base value. MULTIPLY_SCALAR_1 multiplies by 1 plus the modifier.',
  '仅在对应装备槽中启用此属性。组件版使用小写槽位组，如 mainhand。':
    'Only apply in the selected slot. Components use lowercase slot groups such as mainhand.',
  '允许提交任一列出的材质，例如钻石或绿宝石。':
    'Accept any listed material, for example diamonds or emeralds.',
  '启用时要求物品具有自定义名称；关闭时要求物品无自定义名称。':
    'If enabled, require a custom name. If disabled, require the item to have no custom name.',
  '在送交的物品描述中查找指定文字。': 'Look for the specified text in the submitted item’s lore.',
  '盔甲纹饰使用的材料 ID。': 'Material ID for the armour trim.',
  '纹饰图案 ID，如 minecraft:sentry。': 'Trim pattern ID, such as minecraft:sentry.',
  '烟花的飞行时间，范围 0–255。': 'Firework flight duration, from 0 to 255.',
  '指定使用的动作类型，如 NONE。': 'Animation type, such as NONE.',
  '指定当前条目所使用的样式。': 'Choose the variant used for this entry.',
  '每份商品的物品数量。购买时发放，出售时收取。支持使用公式计算。':
    'Number of items in each unit. The player receives them when buying and submits them when selling. Formulas are supported.',
  '每份交易的金额或物品数量。可使用 ƒx 试算阶梯价格，例如 55 + {buy-times-player} * 0.5。':
    'Currency or items per unit. Use ƒx to try a tiered price, such as 55 + {buy-times-player} * 0.5.',
  '按 ItemBridge 对该提供器的要求填写物品 ID，命名空间与 ID 通常用冒号分隔。':
    'Use the item ID format required by the ItemBridge provider. A colon usually separates the namespace and ID.',
  'MMOItems 使用「类型;;物品 ID」格式，例如 AXE;;TEST_AXE。':
    'For MMOItems use TYPE;;ITEM_ID, for example AXE;;TEST_AXE.',
  'EcoArmor 使用「套装 ID;;装备部位」格式，例如 SET;;BOOTS。':
    'For EcoArmor use SET_ID;;SLOT, for example SET;;BOOTS.',
  '内置 CraftEngine 接口使用「命名空间;;物品 ID」格式，以两个半角分号分隔。':
    'The built-in CraftEngine integration expects namespace;;item_id, separated by two semicolons.',
  '使用「命名空间:物品 ID」格式，例如 mypack:ruby。':
    'Use namespace:item_id, for example mypack:ruby.',
  '填写提供插件中实际注册的物品 ID，保留原有大小写。':
    'Use the exact case-sensitive ID registered by the item plugin.',
  '向触发动作的玩家发送消息，支持颜色和交易占位符。':
    'Send a message to the player who triggered the action. Supports colours and trade placeholders.',
  '在屏幕中央显示标题和副标题，可分别设置淡入、停留和淡出时间。':
    'Show a title and subtitle in the centre of the screen with separate fade-in, stay and fade-out durations.',
  '在玩家快捷栏上方显示短消息，适合余额或购买提示。':
    'Show a short message above the hotbar, such as a balance or purchase notice.',
  '在玩家附近生成粒子。偏移量决定粒子在三个方向上的分布范围。':
    'Spawn particles near the player. Offsets set the spread along each axis.',
  '仅向触发动作的玩家播放声音。批量交易时可启用「批量交易仅执行一次」。':
    'Play a sound only for the player who triggered the action. Enable Once per bulk trade to avoid repetitions.',
  '向全服玩家广播消息，例如公布稀有商品的成交信息。':
    'Broadcast a message to all players, for example when a rare product is sold.',
  '为玩家施加药水效果。持续时间按游戏刻计算，效果增幅从 0 开始。':
    'Apply a potion effect to the player. Duration is in game ticks and the amplifier starts at 0.',
  '由服务器控制台执行命令。使用 {player} 指定玩家，命令不含开头的 /。':
    'Run a command from the server console. Use {player} for the player name. Omit the leading slash.',
  '以管理员权限执行玩家命令。请仅使用可信的固定命令，避免拼接未经校验的输入。':
    'Run a player command with operator privileges. Use trusted, fixed commands only; never include unchecked input.',
  '以玩家自身权限执行命令，命令不含开头的 /。':
    'Run the command with the player’s own permissions. Omit the leading slash.',
  '关闭玩家当前打开的界面。': 'Close the current interface.',
  '沿玩家的打开记录返回上一级。没有记录时才尝试指定的备用菜单或商店。':
    'Return to the previous menu in the player’s history. Use the specified fallback menu or shop only when the history is empty.',
  '将玩家传送至目标世界的指定坐标。未指定朝向时保留玩家当前视角。':
    'Teleport the player to coordinates in the given world. Omit rotation to keep the current view.',
  '在指定世界和坐标生成原版实体。位置可以使用玩家坐标占位符。':
    'Spawn a vanilla entity in the specified world at the given coordinates. Player coordinate placeholders are supported.',
  '调用 MythicMobs 生成对应内部 ID 和等级的生物。':
    'Spawn a MythicMobs creature using its internal ID and level.',
  '按菜单 ID 打开普通菜单，用于连接分类和下级菜单。进入商店请使用「打开商店」。':
    'Open a menu by ID to link categories and submenus. Use Open shop for shops.',
  '按 shops 目录中的文件 ID 打开商店。此处使用商店 ID，不使用菜单模板 ID。':
    'Open a shop using its file ID in shops, not the layout template ID.',
  '为玩家打开全部出售界面。布局大小和排除槽位在全局菜单设置中配置。':
    'Open Sell All. Set the capacity and excluded slots in the global menu settings.',
  '允许玩家选择交易份数。可使用当前商品，或指定商店 ID 和商品 ID。':
    'Let the player choose how many units to trade. Use the current product or specify a shop and product ID.',
  '调用商品的购买流程，按指定份数结算价格并交付商品。':
    'Run the purchase process, charge for the specified units and deliver the product.',
  '按商品规则收取玩家物品并支付奖励。启用全部出售时按可售数量结算。':
    'Take items and pay rewards under the product’s sale rules. Sell All uses the available quantity.',
  '按指定概率决定是否执行整组子动作。此功能需要付费版。':
    'Roll the specified chance once for the entire group of actions. Requires Premium.',
  '等待指定游戏刻后执行子动作。届时玩家必须仍然在线。需要付费版。':
    'Run child actions after a delay in game ticks. The player must still be online. Requires Premium.',
  '随机选取指定数量的子动作执行，例如从三种奖励中抽取一种。此功能需要付费版。':
    'Choose a specified number of child actions at random, such as one of three rewards. Requires Premium.',
  '全部条件均满足时执行子动作。此功能需要付费版。':
    'Run child actions only if all conditions pass. Requires Premium.',
  '将玩家连接至代理中已注册的子服务器。需配置跨服代理。':
    'Connect the player to a server registered with the proxy. Requires a server proxy.',
  '重新计算当前菜单标题中的占位符，适合更新余额或倒计时。':
    'Resolve title placeholders again to update values such as balances and countdowns.',
  '重新渲染当前菜单，让价格、库存和展示条件反映最新状态。':
    'Redraw the current menu to reflect the latest prices, stock and display conditions.',
  '请求玩家输入文本，分别设置提交和取消时执行的动作。提交后可通过 {arg} 读取输入内容。此功能需要付费版。':
    'Prompt for text and run separate actions on submission or cancellation. Use {arg} for submitted text. Requires Premium.',
  '将商品加入收藏夹；若已收藏，则取消收藏。此功能需要付费版。':
    'Add the product to favourites or remove it if already saved. Requires Premium.',
  '将商品加入指定收藏菜单。需要付费版。':
    'Add the product to the specified favourites menu. Requires Premium.',
  '从指定收藏菜单移除商品，不会删除商店中的商品。需要付费版。':
    'Remove the product from the specified favourites menu without deleting it from the shop. Requires Premium.',
  '增加数值型自定义占位符的值。根据占位符设置更新个人或全服数据。':
    'Increase a numeric custom placeholder. Its configuration determines whether the value is personal or server-wide.',
  '检查玩家当前位置的生物群系，如 PLAINS 或 DESERT。':
    'Check the player’s current biome, such as PLAINS or DESERT.',
  '检查玩家当前打开的菜单 ID。未打开菜单时，条件不成立。':
    'Check the ID of the open menu. The condition fails if no menu is open.',
  '按当前界面类型判断，例如只在商店中生效，在收藏界面中跳过。':
    'Match the current interface type, for example a shop rather than a favourites menu.',
  '检查玩家是否拥有指定权限节点，例如 group.vip。':
    'Check for a permission node such as group.vip.',
  '先解析占位符再比较两侧的值。“=”比较数值，“==”比较文本。':
    'Resolve the placeholders, then compare the two values. Use = for numbers and == for text.',
  '检查玩家所在世界的名称，须与服务器实际使用的名称一致。':
    'Check the player’s current world. Use the exact name from the server.',
  '满足任一子条件时通过，例如玩家拥有 VIP 权限或活动权限。此功能需要付费版。':
    'Pass when any child condition is met, for example VIP or event access. Requires Premium.',
  '对整组条件取反。仅在所有子条件均满足时拒绝。此功能需要付费版。':
    'Invert the group result. This condition fails only if all child conditions pass. Requires Premium.',
  '每次全部出售操作仅触发一次，避免按商品重复播放声音或发送消息。':
    'Run once during Sell All to avoid repeating a sound or message for each product.',
  '批量购买或出售时仅执行一次，不按交易份数重复执行。':
    'Run once for the entire bulk trade rather than once per unit.',
  '仅用于打开动作：从另一个菜单跳转而来时不执行。':
    'Applies to opening actions only. Skip when the player arrives from another menu.',
  '只在指定原因导致交易失败时触发，例如余额不足或背包已满。':
    'Run only for the specified failure reason, such as insufficient funds or a full inventory.',
  '仅对 Java 版玩家生效。此项与「仅基岩版」互斥。':
    'Apply only to Java players. Do not enable Bedrock only at the same time.',
  '仅对基岩版玩家生效，依赖服务器的基岩版检测设置。':
    'Apply only to Bedrock players. Requires server-side Bedrock detection.',
  '条件满足时触发。交易失败提示由商品的失败动作设置。':
    'Run when this condition passes. Configure trade failure messages in the product’s failure actions.',
  '条件未满足时触发。交易失败提示由商品的失败动作设置。':
    'Run when this condition fails. Configure trade failure messages in the product’s failure actions.',
  '玩家取消输入时执行，不会执行提交分支。':
    'Run when the player cancels input. Submission actions are skipped.',
  '提交成功后重新打开原菜单。': 'Reopen the original menu after submission.',
  '取消输入后回到原菜单。': 'Return to the original menu after cancellation.',
  '选择商店 ID，可填写 {shop} 使用当前商店。': 'Shop ID. Use {shop} for the current shop.',
  '填写商店中 items 下的商品 ID。{item} 指当前商品。':
    'Product ID under items in the shop file. Use {item} for the current product.',
  '水平方向角，单位为度。0 朝南，90 朝西。':
    'Horizontal rotation in degrees. Zero faces south and 90 faces west.',
  '指定仅本次打开时使用的数量选择菜单和交易份数上限。此功能需要付费版。':
    'Override the quantity menu and maximum units for this opening only. Requires Premium.',
  '开始生效的交易次数，包含指定次数。默认从 0 开始。':
    'First trade count to include. Defaults to 0.',
  '最后生效的交易次数，包含指定次数。未设置时不限制上限。':
    'Last trade count to include. Leave unset for no upper limit.',
  '只在列出的交易次数上生效，例如第 1、3、5 次。':
    'Apply only on the listed trade counts, for example 1, 3 and 5.',
  '仅在指定点击方式下检查此条件。': 'Check this condition only for the specified click type.',
  '仅对指定点击方式生效。菜单打开、关闭和交易成功后的动作不受此项限制。':
    'Apply only to the selected control. Menu opening, closing and successful trades ignore this setting.',
  '仅在没有上一级菜单记录时打开备用目标。':
    'Open the fallback target only if there is no previous menu.',
  '比较左侧，例如用 %vault_eco_balance% 读取玩家的余额。':
    'Left operand. For example, %vault_eco_balance% reads the player’s balance.',
  '比较右侧。数值比较支持计算式；文本比较按解析后的原文匹配。':
    'Right operand. Numeric comparisons accept expressions; text comparisons use the resolved text.',
  '左侧为占位符，右侧为目标值。数值比较可用公式；文本相等会区分大小写。':
    'Compare the placeholder on the left to the target on the right. Numeric comparisons can use formulas. Text equality is case-sensitive.',
  '增幅从 0 开始；0 是 I 级，1 是 II 级。': 'Amplifiers start at 0: 0 is level I, 1 is level II.',
  '效果保持的游戏刻数。正常速度下 20 刻为 1 秒。':
    'Effect duration in game ticks. At normal speed, 20 ticks take one second.',
  '按百分比设置触发概率。25 表示 25% 的概率，100 表示必定触发。':
    'Chance as a percentage. A value of 25 means a one-in-four chance, and 100 always triggers.',
  '每次随机执行的子动作数量，默认为 1。':
    'Number of child actions selected at random each time. Defaults to 1.',
  '音高倍率。1 表示原始音高，数值越大，音高越高。':
    'Pitch multiplier. A value of 1 preserves the original pitch. Higher values raise the pitch.',
  '垂直视角，单位为度。0 平视，90 向下，−90 向上。':
    'Vertical rotation in degrees. Zero looks straight ahead, 90 down and −90 up.',
  '填写可解析成数字的增量，负数会扣减。{amount} 表示本次交易数量。':
    'Numeric change. Negative values subtract. {amount} is the current trade quantity.',
  '执行前的等待时间，单位为游戏刻。正常情况下，20 游戏刻约为 1 秒。':
    'Delay in game ticks. At normal speed, 20 ticks take about one second.',
  '满足任一子条件时通过。': 'Any one child condition must pass.',
  '所有子条件都通过时，本条件不通过。': 'Fail if all child conditions pass.',
  '本组条件全部满足后执行子动作。':
    'Run the following actions only when all conditions in this group pass.',
  '玩家提交后执行。{arg} 表示完整输入，{arg_1} 表示第一个参数。':
    'Run on submission. {arg} is the full input and {arg_1} is the first argument.',
  '设置自定义显示名称，支持 MiniMessage 格式化。':
    'Custom display name. Supports MiniMessage formatting.',
  '单独设置物品名称组件，与自定义显示名称互不影响。':
    'Set the base item name separately from the custom display name.',
  '按配置顺序设置物品描述的每一行，支持 MiniMessage 格式化。':
    'List lore lines in display order. Supports MiniMessage formatting.',
  '每种类型都是独立的列表。': 'Use a separate list for each data type.',
  '接受 1–99。': 'Enter a number from 1 to 99.',
  '设置物品已消耗的耐久度，取非负整数。': 'Durability already consumed, as a non-negative integer.',
  '将最大耐久度设为正整数。': 'Set maximum durability to a positive integer.',
  '覆盖附魔光效。': 'Override the enchantment glint.',
  '设为 true 可阻止正常的耐久损耗。': 'Set to true to prevent normal durability loss.',
  '接受 COMMON、UNCOMMON、RARE 或 EPIC。': 'Choose COMMON, UNCOMMON, RARE or EPIC.',
  '设置铁砧使用的先前工作惩罚值，取非负整数。':
    'Anvil prior work penalty, as a non-negative integer.',
  '设置可附魔值（附魔能力），取非负整数。': 'Set enchantability to a non-negative integer.',
  '设置物品破碎时播放的声音键（带命名空间）。': 'Namespaced sound key played when the item breaks.',
  '将附魔注册表 ID 映射到等级，这些是物品当前生效的附魔。':
    'Map enchantment registry IDs to levels for the active enchantments.',
  '将附魔注册表 ID 映射到存储等级，附魔书使用的就是这种形式。':
    'Map enchantment registry IDs to stored levels, as used by enchanted books.',
  '列出要在工具提示中隐藏的原版组件注册表 ID。':
    'List registry IDs of vanilla components to hide from the tooltip.',
  '属性的 type 与修饰符的 name 都是带命名空间的键。':
    'Both the attribute type and modifier name require namespaced keys.',
  '设置营养值、饱和度，以及饥饿值已满时是否仍可食用。':
    'Set nutrition, saturation and whether the food can be eaten at full hunger.',
  'food 负责营养值与饱和度，consumable 负责使用动画、持续时间、声音与消耗效果。':
    'food controls nutrition and saturation. consumable controls the animation, duration, sound and effects.',
  'cooldown-seconds 接受非负秒数，可为小数，例如 1.5。':
    'cooldown-seconds accepts zero or a positive duration in seconds, including decimals such as 1.5.',
  '配置键就是 use-reminder。': 'Use the configuration key use-reminder.',
  '每条规则字符串的格式为 block ID[,additional block IDs],speed,correct-for-drops，最后一个字段可取 true、false 或 null。':
    'Use block ID[,additional block IDs],speed,correct-for-drops. The last field accepts true, false or null.',
  '设为 true 即赋予滑翔行为。': 'Set to true to allow gliding.',
  '设置皮革的染色颜色。': 'Choose the dye colour of leather.',
  '用带命名空间的注册表 ID 设置盔甲纹饰的材料与图案，两个 ID 都必须存在于服务端。':
    'Use namespaced registry IDs for the armour trim material and pattern. Both must exist on the server.',
  '字符串值表示一个伤害类型标签，不带前导 #，例如 minecraft:is_fire。':
    'Damage type tag without a leading #, for example minecraft:is_fire.',
  '配置格挡行为。': 'Configure blocking behaviour.',
  '配置每次攻击消耗的耐久度，以及武器使对方格挡失效的时长。':
    'Set durability lost per attack and how long the target cannot block.',
  '每个具名或编号的条目都是一个完整的 ItemFormat，包含 material、amount 与可选的 component 部分。':
    'Each named or numbered entry is a complete ItemFormat with material, amount and optional components.',
  '每个具名或编号的子项都是一个弹射物 ItemFormat。':
    'Each named or numbered entry is a projectile in ItemFormat.',
  '每个列表条目写作 pattern registry ID: DYE_COLOR，图案按配置顺序应用。':
    'Use pattern registry ID: DYE_COLOR. Patterns are applied in list order.',
  'base-effect 使用 PotionType 枚举值。': 'base-effect takes a PotionType enum value.',
  '对药水效果的持续时间做倍乘。': 'Multiply the duration of the potion effects.',
  '每个条目只需 effect ID,duration in ticks。':
    'Enter effect ID,duration in ticks for each effect.',
  '字段名是 trail，不是 trial。': 'Use trail to enable a particle trail.',
  '用枚举值（例如 BLUE 或 LUCY）设置美西螈桶的变种。':
    'Set the axolotl bucket variant to an enum value such as BLUE or LUCY.',
  '设置热带鱼桶的身体染色。': 'Set the body colour of the fish in a tropical fish bucket.',
  '设置热带鱼桶的图案染色。': 'Set the pattern colour of the fish in a tropical fish bucket.',
  '设置热带鱼桶的图案枚举，例如 KOB。': 'Set the fish pattern enum, for example KOB.',
  '在此 Paper 组件格式中，skull（或 skull-meta）是一个 base64 纹理属性，而不是按玩家名查找。':
    'In Paper components, skull or skull-meta is a Base64 texture, not a player name.',
  '用带命名空间的 ID 设置已注册的乐器。': 'Use a namespaced ID for a registered instrument.',
  '用带命名空间的 ID 设置已注册的唱片机曲目。':
    'Use a namespaced ID for a registered jukebox track.',
  '接受 0–4。': 'Enter a number from 0 to 4.',
  '设置物品模型键（带命名空间）。': 'Set a namespaced item model key.',
  '设置自定义工具提示样式键。': 'Key for a custom tooltip style.',
  '配置键就是 attack-range-key。': 'Use the configuration key attack-range-key.',
  '用单个伤害类型注册表 ID 设置武器的伤害类型，而不是伤害类型标签。':
    'Use a single damage type registry ID for the weapon, not a tag.',
  '配置动能武器的接触冷却、延迟、位移、伤害倍率、声音与条件。':
    'Configure the kinetic weapon’s contact cooldown, delay, movement, damage multiplier, sound and conditions.',
  '接受 0 到 1 之间的值，作为最小攻击蓄力。': 'Minimum attack charge, from 0 to 1.',
  '配置穿刺武器的击退、下马行为与声音。':
    'Configure knockback, dismounting and sound for a piercing weapon.',
  '配置旧版的挥舞动画。': 'Configure the legacy swing animation.',
  '配置使用物品期间的疾跑、交互振动与移动速度。':
    'Set sprinting, vibrations and movement speed while using the item.',
  '内容是一个完整的嵌套 ItemFormat。': 'Use a complete nested ItemFormat.',
  '单独设置攻击动画。': 'Override the attack animation.',
  '单独设置交互动画。': 'Override the interaction animation.',
  '配置告示牌的正面。': 'Configure the front of the sign.',
  '配置告示牌的背面。': 'Configure the back of the sign.',
  '设为 true 可为告示牌物品添加打蜡状态。': 'Set to true to wax the sign.',
  '用染料颜色枚举（例如 RED）设置坐垫的染色。':
    'Set the cushion dye using a colour enum such as RED.',
  '设置物品的村民食物值。': 'Food value of the item for villagers.',
  '用带命名空间的注册表 ID 设置饰纹陶罐的图案，该图案必须存在于服务端。':
    'Use a namespaced registry ID for the decorated pot pattern. The pattern must exist on the server.',
  '对列出的实体类型应用可见性系数。': 'Apply a visibility multiplier to the listed entity types.',
  '候选值必须为数字。选择满足条件的最大值。': 'Use the highest eligible numeric value.',
  '候选值必须为数字。选择满足条件的最小值。': 'Use the lowest eligible numeric value.',
  '商品处于「{0}」状态时显示的点击提示。': 'Click hint shown when the product status is “{0}”.',
  '「{0}」按钮的显示文字，支持语言占位符。':
    'Label for the “{0}” button. Supports language placeholders.',
  '使用物品后执行的操作。每项操作使用独立参数。':
    'Choose the action that runs after use. Each action has its own settings.',
  '随机传送范围的直径，单位为方块。': 'Diameter of the random teleport area, in blocks.',
  '按列表顺序施加药水效果。每项可分别设置持续时间、增幅等级及显示方式。':
    'Effects apply in order. Set duration, amplifier and visibility for each entry.',
  '使用物品后触发该组效果的概率。0 表示不触发，1 表示必定触发。':
    'Chance of applying the effects after use. Set 0 for never or 1 for always.',
  '使用物品后播放的音效。可按音效 ID 或游戏字幕搜索。':
    'Sound played after use. Search by sound ID or in-game subtitle.',
  '显示模式为 OVERRIDE 时，在物品提示中显示此文本。':
    'Text shown in the tooltip when display mode is OVERRIDE.',
  '基岩版表单按钮左侧的图标。可使用资源包路径或外部图片地址。':
    'Icon to the left of a Bedrock form button. Use a resource pack path or external image URL.',
  '在基岩版表单的按钮名称下方显示。商品可使用 {buy-price} 和 {sell-price}。':
    'Displayed below the Bedrock button label. Products can use {buy-price} and {sell-price}.',
  '仅在基岩版表单中隐藏此物品。': 'Hide this item only in Bedrock forms.',
  '基岩版玩家点击商品后直接执行此操作，跳过商品详情界面。':
    'When a Bedrock player taps a product, run this action instead of opening its details.',
  '设置此元素的背景色。八位颜色值的前两位表示不透明度。':
    'Background color. For eight-digit colors, the first two digits set the opacity.',
  '指针停留在按钮上时显示的背景色。': 'Background color when the pointer is over the button.',
  '设置此元素的边框颜色。': 'Border color for this element.',
  '设置按钮文字的对齐方式，可选左对齐、居中或右对齐。':
    'Align the button text to the left, center or right.',
  '分别设置各边的亮部和阴影，形成按钮的立体边缘。':
    'Set highlights and shadows on each edge to give the button depth.',
  '指针停留在商品卡片上时显示的背景色。':
    'Background color when the pointer is over a product card.',
  '设置数量选择按钮的背景、边框及悬停颜色。':
    'Background, border and hover colors for the quantity buttons.',
  '控制此区域是否绘制背景。': 'Draw a background behind this area.',
  '控制标题区域是否显示装饰。': 'Show decorations in the title area.',
  '设置装饰线条的颜色。': 'Color of the decorative lines.',
  '设置四角装饰的颜色。': 'Color of the corner decorations.',
  '设置立体边缘的阴影颜色。': 'Shadow color for raised edges.',
  '设置上边缘的颜色。': 'Color of the top edge.',
  '设置左边缘的颜色。': 'Color of the left edge.',
  '设置右边缘的颜色。': 'Color of the right edge.',
  '设置下边缘的颜色。': 'Color of the bottom edge.',
  '设置基岩版表单的按钮图标、附加文本和可见性。':
    'Set the button icon, second line and visibility in Bedrock forms.',
  '独立的页眉元素。可设置文字、坐标、宽度和对齐方式。':
    'A separate header element with its own text, position, width and alignment.',
  '设置区域边界和排列方式。商品或按钮通过区域 ID 指定放置位置。':
    'Set the bounds and layout of each area. Products and buttons refer to an area by its ID.',
  '控制此条目在 Ore 图形对话框中的可见性。': 'Show this entry in the Ore graphical dialog.',
  '设置搜索框标签和提交按钮文字。': 'Set the search field label and the text on the submit button.',
  '指定无搜索结果时的提示槽位。槽位编号从 0 开始。':
    'Slot for the message shown when no results match. Slot numbers start at 0.',
  '设置共用的个人和全服交易上限。引用此文件的商品共用交易次数。':
    'Products that use this file share per-player and server-wide transaction limits and counters.',
  '按上限 ID 配置条件。玩家满足条件时使用对应的交易上限。':
    'Set conditions for each limit ID. Players who meet the conditions use that limit.',
  '设置 ArcMenu 附加操作菜单的排列方式。':
    'Set the layout of the additional actions menu in ArcMenu.',
  '编辑收藏时显示的说明文字。{index} 表示当前收藏位置。':
    'Instructions shown when editing a favorite. {index} is the current position.',
  '基岩版表单中交易份数输入框的标签。': 'Label for the quantity field in the Bedrock form.',
  '交易份数输入框为空时显示的提示文字。': 'Hint shown when the quantity field is empty.',
  '按第三方附魔 ID 设置等级，需安装相应的附魔插件。':
    'Set levels by third-party enchantment ID. The corresponding plugin must be installed.',
  '指定该插件附魔的等级。': 'Level of this plugin enchantment.',
  '设置自定义药水的名称。': 'Name of the custom potion.',
  '设置一组独立的烟花爆炸效果，包括形状、颜色和拖尾。':
    'Define one firework explosion, including its shape, colors and trail.',
  '旧配置中的拼写。当前版本读取 trail，需将此键重命名为 trail。':
    'This spelling is obsolete. Rename the key to trail for the current version.',
  '按从上到下的顺序设置告示牌文字，最多四行。':
    'Set up to four lines of sign text, from top to bottom.',
  '指定需要增减的数值型自定义占位符。填写占位符文件名，不含 .yml。':
    'Choose the numeric custom placeholder to increase or decrease. Enter the file name without .yml.',
} as Record<string, string>
