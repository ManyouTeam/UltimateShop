import { t } from './i18n.ts'

// Explanations for plugin/src/main/resources/config.yml. Prefer a full key
// where two switches with the same name have different runtime effects.
const byPath: Record<string, string> = {
  debug: '在控制台输出额外诊断信息。排查完问题后建议关闭。',
  editor: '控制游戏内编辑器的使用权限，不影响网页编辑器。',
  'editor.enabled': '开启付费版游戏内编辑器。使用前备份插件配置，更改后重载插件。',
  'config-files': '选择服务器默认语言、玩家语言偏好和文本解析方式。',
  'config-files.language': '指定 languages 目录中的语言文件名，不含 .yml 扩展名，例如 zh_CN。',
  'config-files.per-player-language': '优先使用与玩家客户端语言匹配的翻译，未匹配时使用默认语言。',
  'config-files.force-parse-mini-message':
    '使用 MiniMessage 标签设置颜色和样式，例如 <gold>金色文字</gold>。',
  'debuild-item-method':
    '指定将手持物品保存为 ItemFormat 的方式。COMPONENT 需要付费版和 Paper 1.21.6 及以上版本，不影响已有组件的读取。',
  'hook-item-method':
    'DEFAULT 使用插件内置的物品接口，ITEMBRIDGE 使用 ItemBridge。切换前请核对第三方物品 ID 格式。',
  'force-display-fail-message': '开启后即使商店隐藏交易消息，也会通知玩家交易失败。',
  cache:
    '设置玩家加入服务器后的数据加载延迟及重置任务的处理频率。每游戏刻处理的条目数会影响服务器负载。',
  'cache.load-delay':
    '玩家加入服务器后加载缓存前的等待时间，单位为游戏刻。跨服切换时，可延长等待时间以便原服务器完成保存。',
  'cache.reset-task': '将接近的刷新时刻合并，并限制每刻的任务量。',
  'cache.reset-task.merge-seconds':
    '合并相邻重置任务时允许的最大延迟，单位为秒。0 表示不合并，上限为 3600。',
  'cache.reset-task.max-tasks-per-tick':
    '每个游戏刻最多处理的重置条目数，上限 10000。过小可能延后刷新。',
  sell: '指定玩家出售物品时的匹配规则和收益计算方式。',
  'sell.sell-method':
    'Bukkit 要求物品一致；ItemFormat 可忽略指定属性，例如允许出售耐久不同的工具。',
  'sell.item-format': '仅在出售匹配方式为 ItemFormat 时生效。',
  'sell.item-format.require-same-key':
    '开启后，玩家物品多出的属性也须在商店配置中存在，例如额外的附魔。',
  'sell.item-format.ignore-key':
    '指定匹配时忽略的属性。例如 damage 表示忽略耐久损耗，enchants.sharpness 表示仅忽略锋利等级。',
  'sell.auto-hide-sell-all-message': '执行全部出售时，减少逐件商品发送的交易提示。',
  'sell.sell-all': '指定全部出售时跳过的商品，防止误售。',
  'sell.sell-all.ignore-items':
    '每行填写一个商店 ID 和商品 ID，以 ;; 分隔，例如 hideshop;;A。商品 ID 不等同于材质 ID。',
  'sell.sell-stick':
    '设置出售棒的触发方式和冷却时间。外观、使用次数和收益倍率由 sell_sticks 目录中的配置决定。',
  'sell.sell-stick.click-type': '指定用左键、右键或两者点击容器时触发出售。',
  'sell.sell-stick.cooldown': '连续两次使用之间的最短间隔，单位为游戏刻。小于 5 的值按 5 处理。',
  'sell.sell-chest': '控制自动出售箱的扫描频率、消息和全息显示。需要付费版。',
  'sell.sell-chest.debug': '输出自动出售箱的处理日志，用于排查容器未出售等问题。',
  'sell.sell-chest.period-ticks':
    '相邻两批出售箱的处理间隔，单位为游戏刻。正常情况下，600 游戏刻约为 30 秒。',
  'sell.sell-chest.batch-count': '每批处理的出售箱数量。减小批量可分散集中出售造成的服务器负载。',
  'sell.sell-chest.send-sell-message': '自动出售完成后向玩家发送结算消息。',
  'sell.sell-chest.price-empty': '本次出售未产生收入时，替代价格显示的文字。',
  'sell.sell-chest.hologram': '在出售箱上方显示剩余次数、上次收入等文字。',
  'sell.sell-chest.hologram.plugin': '选择服务器已安装的全息显示插件。',
  'sell.max-amount': '限制一次最多出售的数量。−1 表示不额外限制。',
  'sell.max-search-attempts':
    '执行全部出售时，计算可出售份数的尝试次数。次数越多，动态数量计算的开销越大。',
  'sell.shulker-box-sell': '控制出售流程是否处理潜影盒中的物品。',
  'sell.multiplier': '根据玩家条件调整出售收入，例如为 VIP 玩家设置 1.1 倍收益。此功能需要付费版。',
  'sell.multiplier.display-original-price': '显示倍率生效前的原始价格，方便玩家比较。',
  'sell.multiplier.mode': 'MAX 仅采用最高倍率；STACK 将符合条件的倍率相乘，例如 0.9 × 1.1 = 0.99。',
  'sell.multiplier.value':
    'default 为默认倍率，其他 ID 对应同名条件组。1 表示原价，1.2 表示加价 20%。',
  'sell.multiplier.value-conditions':
    '条件组 ID 与倍率 ID 相同。仅符合该组条件的玩家可使用此倍率。',
  'sell.price-modifier': '根据玩家实际交付的物品逐项修正出售价格。对应商品须启用 price-modifier。',
  'sell.price-modifier.item-sell-menu':
    '对启用价格修正的商品，使用此菜单接收物品并计算实际出售价格。',
  'sell.price-modifier.durability':
    '根据耐久损耗降低出售价格。出售匹配规则须允许物品的损伤值不同。',
  'sell.price-modifier.lore': '用正则表达式从物品描述中提取数值，作为售价或倍率。',
  'sell.price-modifier.nbt': '通过 NBTAPI 读取物品数据中的数值作为售价或倍率。',
  'sell.price-modifier.mythic-changer': '根据 MythicChanger 的物品匹配规则调整倍率。',
  'give-item': '控制发放物品时的堆叠方式和背包空间检查。',
  'give-item.give-method':
    'BUKKIT 使用服务器的物品发放逻辑。SMART 按原版堆叠上限发放，并支持空间检查。',
  'give-item.check-full': '使用 SMART 时，在发放物品前检查背包剩余空间。',
  menu: '设置全局界面和交互规则。单个商店可覆盖对应的菜单和按钮配置。',
  'menu.force-ui': '强制所有支持的菜单使用指定界面，覆盖单个菜单的开关。界面不可用时改用箱子菜单。',
  'menu.force-ui.type':
    'inventory 表示箱子菜单，form 表示基岩版表单。其他模式需要对应的客户端或服务端支持。',
  'menu.force-ui.style': '填写 ui 目录中的样式 ID。留空则保留菜单所选样式。',
  'menu.ui': '指定可复用的默认界面样式，文件存放在 ui 目录。',
  'menu.dialog': '配置 Java 版对话框中的物品、输入框、详情和操作按钮。',
  'menu.dialog.not-auto-close': '购买或出售后保持商品详情对话框打开。',
  'menu.dialog.auto-add-sprite': '按材质为文字标签添加物品图标。',
  'menu.dialog.auto-add-sprite.auto-hide': 'Ore 或物品操作列表已显示图标时，隐藏重复的文字图标。',
  'menu.dialog.auto-add-sprite.format': '使用 {namespace}、{atlas} 和 {path} 生成物品图标标签。',
  'menu.dialog.ore': '配置 Ore 对话框资源包和物品数量显示。',
  'menu.dialog.ore.show-item-icon': '为 Ore 商品显示物品图标和数量。',
  'menu.dialog.ore.show-item-icon.auto-hide-one': '物品数量为 1 时不在图标上叠加数字。',
  'menu.dialog.ore.pack-format':
    '0 表示按当前 Minecraft 版本选择资源包格式。适配其他客户端版本时可指定格式编号。',
  'menu.bedrock': '为基岩版玩家使用表单界面，需要付费版及相应的玩家识别方式。',
  'menu.bedrock.click-event':
    '玩家点击商品时直接执行指定动作，不打开详情表单。删除此项可恢复详情表单。',
  'menu.bedrock.not-auto-close': '尝试在基岩版玩家成功交易后重新打开商店。',
  'menu.bedrock.check-method': 'FLOODGATE 通过 Floodgate 检测玩家；UUID 根据玩家标识判断。',
  'menu.bedrock.auto-add-icon': '按资源路径自动给基岩版菜单按钮添加图标。',
  'menu.bedrock.auto-add-icon.format':
    '生成图标地址的模板。{version} 为游戏版本，{path} 为材质纹理路径。',
  'menu.bedrock.price-extra-line': '根据商品支持的交易方向显示附加价格行。留空时不显示。',
  'menu.arcmenu': '控制 ArcMenu 界面的全局可用性，具体布局在菜单或 ui 样式文件中设置。',
  'menu.anti-dupe-checker': '对物品栏交互执行额外检查，减少异常操作导致物品重复的风险。',
  'menu.prompt': '配置玩家输入流程使用的关键词。',
  'menu.cooldown': '设置箱子菜单的连续点击和重新打开间隔，单位为游戏刻。',
  'menu.cooldown.click': '两次点击之间的最短间隔。−1 表示不限制。正常情况下，20 游戏刻约为 1 秒。',
  'menu.cooldown.reopen': '重新打开菜单前需要等待的游戏刻数。−1 表示不限制。',
  'menu.ignore-click-outside': '忽略玩家在菜单边界以外的点击。',
  'menu.title-update': '刷新标题中的动态数据，需要付费版和 PacketEvents。',
  'menu.menu-update': '刷新界面中的按钮、展示物品和描述占位符。',
  'menu.sell-all': '设置全部出售界面的容量、标题和不可放入物品的位置。',
  'menu.sell-all.black-slots': '禁止放入待出售物品的槽位编号，每行一个。',
  'menu.search-gui': '指定搜索菜单和清空搜索词的方式。',
  'menu.favourite-gui': '指定玩家收藏功能可以打开的菜单。',
  'menu.buy-more-menu': '分别为双向交易、仅限购买和仅限出售的商品设置数量选择菜单及交易份数上限。',
  'menu.auto-open': '玩家执行无参数的商店命令时默认打开的菜单。',
  'menu.auto-open.menu': '指定入口菜单的普通菜单 ID，例如 main。',
  'menu.click-event': '为商品操作绑定鼠标或键盘按键。单个商品可覆盖默认绑定。',
  'menu.click-event-actions': '定义自定义点击动作，例如整组购买。需在「点击绑定」中设置触发按键。',
  'secret-shop-items': '限制隐藏商品是否可通过界面以外的途径交易。',
  'secret-shop-items.require-display-in-menu': '要求商品在菜单中可见后才允许相应交易。',
  'secret-shop-items.require-meet-menu-open-conditions':
    '交易前同时检查商店菜单的打开条件，防止绕过菜单限制。',
  'use-times': '商品未单独配置交易次数时使用的重置规则、初始值和上限。',
  'use-times.set-reset-value-by-default': '首次记录购买和出售次数时使用重置值，替代默认的 0。',
  'use-times.max-value-for-total-only': '最大值仅限制累计总量占位符，不作为每个周期的交易上限。',
  'use-times.auto-reset-mode': '将需要刷新的条目加入重置队列，到期后自动刷新。',
  math: '控制公式、函数，以及交易金额的计算精度。',
  'math.enabled': '允许在支持的金额和数量字段中计算表达式。',
  'math.enable-function': '允许在算式中调用 US 支持的数学函数。',
  'math.scale': '数学结果保留的小数位数。倍率计算也会受影响。',
  'math.static-scale': '按指定的小数位数对价格和商品数量四舍五入。此设置会影响实际交易结果。',
  'number-display': '调整玩家看到的数字格式；交易计算精度在 math 中设置。',
  'number-display.format': '用 DecimalFormat 模板控制整数和小数的显示。',
  'number-display.format.decimal': '0 表示必须显示，# 表示可选位。例如 #,##0.00 固定显示两位小数。',
  'number-display.format.integer': '设置整数的分组方式。例如使用 #,##0 时，12345 显示为 12,345。',
  'number-display.strip-trailing-zeros': '去掉小数末尾多余的零，例如 1.50 显示为 1.5。',
  'log-transaction': '记录购买和出售明细，可写入文件或数据库。此功能需要付费版。',
  'log-transaction.storage': 'file 写入日志文件；database 需要同时启用数据库。',
  'log-transaction.cache': '先在内存中缓存交易记录，达到批量上限或指定时间间隔后写入。',
  'log-transaction.cache.flush-period-ticks':
    '两次写入之间的游戏刻数。正常情况下，200 游戏刻约为 10 秒。',
  'log-transaction.cache.max-batch-size': '待写入的记录数达到此上限时，立即写入。',
  'log-transaction.file': '文件模式下的日志文件名。留空则仅打印到控制台。',
  'log-transaction.format':
    '每笔交易记录的文本格式，支持 {player}、{item-name}、{amount} 和 {price} 等占位符。',
  'log-transaction.time-format': '日志中 {time} 的显示格式，例如 yyyy-MM-dd HH:mm:ss。',
  'display-item': '统一设置菜单中的物品名称、数量以及额外描述。',
  'display-item.auto-translate-item-name': '按玩家语言显示物品名称，需要 Paper 1.17.1+。',
  'display-item.auto-use-sprite-item-name':
    '在 Java 版物品名称旁显示物品图标。需要 Paper 1.21.9 及以上版本。',
  'display-item.calculate-amount':
    '数量占位符显示物品总数。例如每份含 10 件物品，购买 64 份时显示 640。',
  'display-item.auto-set-first-product': '未设置展示物品时，使用首个商品条目的物品作为菜单图标。',
  'display-item.add-lore': '为商品附加统一描述。以 @ 和小写字母开头的行带有显示条件。',
  placeholder: '设置价格、状态、刷新时间和点击提示等占位符的显示方式。',
  'placeholder.auto-settings': '统一设置价格折扣、涨跌标记和金额格式。',
  'placeholder.compare': '为动态价格上涨、下降和持平设置不同提示。',
  'placeholder.data': '控制是否允许在交易数量中解析数据占位符。',
  'placeholder.cron': '设置由 Cron 表达式计算出的日期格式。',
  'placeholder.refresh': '设置下次刷新时刻和永不刷新的显示文本。',
  'placeholder.next': '分别设置剩余时间含天数和不含天数时的显示格式。',
  'placeholder.price': '调整多项价格的连接符、换行、物品图标和缺省提示。',
  'placeholder.click': '根据玩家能否交易显示不同的点击提示。大量商品同时刷新时会增加开销。',
  'placeholder.sell-stick': '出售棒剩余次数等占位符的显示文本。',
  'placeholder.sell-chest': '出售箱剩余次数等占位符的显示文本。',
  'placeholder.status': '设置动态价格状态标记的可用范围。',
  database: '配置服务器数据库连接。导出的配置会保留连接信息，请妥善保管。',
  'database.jdbc-url': '目标数据库的 JDBC 连接地址，需要包含主机、端口和数据库名。',
  'database.properties': '传递给数据库驱动的连接参数，可按需添加驱动支持的其他键。',
  'bungeecord-sync': '在多个子服之间共享交易数据。此功能需要付费版和共享存储。',
  'bungeecord-sync.save-server-cache': '只在一个主服务器上开启，以免多台服务器重复写入全局占位符。',
  'bungeecord-sync.strict-server-limit':
    '交付商品前，在共享数据库中预留全服额度。数据库不可用时拒绝受限交易。',
  'bungeecord-sync.redis': '通过 Redis 发布跨服变更通知。共享次数仍由 SQL 保存。',
  'bungeecord-sync.redis.uri':
    'Redis 连接地址，可能包含登录信息。未指定时使用单独设置的主机和端口。',
  'bungeecord-sync.redis.host': 'Redis 主机名或 IP 地址。',
  'bungeecord-sync.redis.port': 'Redis 监听端口，默认 6379。',
  'bungeecord-sync.redis.database': '客户端连接的 Redis 逻辑数据库编号。',
  'bungeecord-sync.redis.ssl': '使用加密连接，需要 Redis 端支持。',
  'bungeecord-sync.redis.timeout-ms': 'Redis 操作超时时间，单位为毫秒。',
  'bungeecord-sync.redis.channel': '接收同步通知的频道。同一同步组中的服务器须使用相同的频道。',
  'bungeecord-sync.redis.server-id': '区分通知来源。留空时自动生成唯一 ID。',
  'bungeecord-sync.redis.auto-download': '允许服务器自动下载所需的 Jedis 依赖。',
  conditions: '指定商品外层条件组的字段名。已有配置中的条件键须与此设置一致。',
  'time-offset': '设置插件的时间偏移量，用于校准计划刷新时刻。',
  'auto-save': '定期保存服务器中的插件数据。网页编辑器的草稿单独保存在本地。',
  'auto-save.period-tick':
    '服务器自动保存数据的间隔，单位为游戏刻。正常情况下，6000 游戏刻约为 5 分钟。',
  'auto-save.hide-message': '隐藏自动保存提示，不影响定时保存。',
  'bypass-plugin-check': '加载时跳过对指定插件的检查。仅在确认兼容的情况下填写插件名。',
}

const shared: Record<string, string> = {
  user: '数据库登录用户名。',
  username: 'Redis 验证使用的用户名。',
  password: '服务器连接密码。导出时写入原配置，分享文件前请先移除。',
  'circle-update': '每秒解析一次占位符。商品较多时可改为仅在点击后更新。',
  'click-update': '玩家点击按钮后立即刷新相关占位符。',
  'resend-items-pack': '刷新标题后重新发送界面物品数据，供需要重新同步的客户端使用。',
  'cancel-keyword': '玩家输入指定关键词时中止输入，并执行取消动作。',
  'clear-keyword': '玩家输入此关键词时清空已有搜索词。',
  'not-open-when-invalid': '当前商品不能交易时不弹出数量选择界面。',
  'display-item-max-stack': '展示商品数量时遵守物品的最大堆叠限制。',
  'max-amount': '数量选择菜单中允许选择的最大交易份数。',
  'display-item': '控制对话框中是否显示商品图标。',
  'black-dynamic-price': '动态价格不应用此项调整。',
  'black-shops': '清单中的商店不受本项调整影响，每行填写一个商店 ID。',
  'add-conditional-in-all-price-amount': '按购买和出售分别应用条件占位符，适用于商店统一折扣。',
  'add-status-in-dynamic-price-placeholder':
    '根据动态价格与基准价的比较插入涨跌标记。公式的第一个数应为基准价。',
  'change-amount-in-all-price-placeholder':
    '用指定表达式替换价格显示中的 {amount}，不改变实际扣款。',
  'replace-value': '使用指定文本模板或格式化占位符显示 {amount}。',
  'buy-placeholder': '购买时采用的条件占位符 ID。',
  'sell-placeholder': '出售时采用的条件占位符 ID。',
  'can-used-in-amount': '允许在数量公式中使用数据占位符。没有动态数值时可关闭以减少计算。',
  'can-used-everywhere': '允许在普通文本位置使用状态占位符。',
  'split-symbol-any': '在可选价格之间插入的分隔符，例如“或”。',
  'split-symbol-all': '在必须同时支付的价格之间插入的分隔符，例如“+”。',
  'replace-new-line-symbol': '将多行价格合并为一行时，用于替换换行符的文本。',
  'filter-for-one-line': '在单行价格显示中需要过滤的文字。',
  'item-auto-use-sprite': '以物品作为价格时，显示对应的物品图标。',
  unknown: '价格信息无法解析时显示的备用文字。',
  'unknown-price-type': '无法识别价格类型时显示的文字。',
  empty: '商品没有配置对应价格时显示的文字。',
  infinite: '使用次数不限时显示的文字。',
  'with-day-format': '剩余时间至少一天时使用的格式。',
  'without-day-format': '不足一天时使用的倒计时格式。',
  never: '没有计划刷新时显示的文字。',
  up: '高于基准价时显示。',
  down: '低于基准价时显示。',
  same: '与基准价相同时显示。',
  input: '输入框中显示的提示文字。',
  buttons: '设置当前界面中各操作按钮的文字。',
  'favourite-edit': '收藏编辑界面的说明文字以及排序、移除和返回按钮。',
  info: '商品详情界面的标题、展示物品和操作按钮。',
  search: '搜索界面使用的输入提示和执行按钮。',
  prompt: '玩家输入搜索文本时使用的关键词。',
  'buy-more': '设置数量选择弹窗的物品、标题与输入框。',
  'buy-or-sell': '购买和出售选择界面的标题与数量提示。',
  'default-button': '没有自定义按钮名称时显示的文字。',
  details: '打开详情时使用的显示文本。',
  size: '界面的槽位总数，每行 9 个槽位。',
  title: '显示在玩家界面顶部的文字。',
  'only-buy': '只允许购买时使用的设置。',
  'only-sell': '只允许出售时使用的设置。',
  default: '同时支持购买和出售时使用的设置。',
  'offset-hours': '在服务器时间上增加或减去的小时数。',
  'offset-minutes': '在服务器时间上增加或减去的分钟数。',
  'offset-seconds': '在服务器时间上增加或减去的秒数。',
}

export function configHelp(path: string, key: string, title: string) {
  const full = path ? path + '.' + key : key
  if (Object.hasOwn(byPath, full)) return byPath[full]
  if (path.startsWith('conditions') && key.endsWith('-key'))
    return '指定外层条件组使用的键名。组内 ID 须与对应条目一致。'
  if (path === 'placeholder.click' && key !== 'enabled')
    return t('商品处于「{0}」状态时显示的点击提示。', title)
  if (path.endsWith('.buttons')) return t('「{0}」按钮的显示文字，支持语言占位符。', title)
  if (key === 'enabled') return byPath[path] || shared[path.split('.').at(-1)!] || ''
  if (key === 'menu') return '选择此功能要打开的菜单文件 ID，省略 .yml 后缀。'
  if (key === 'format') return '日期与时间的显示模板。{lang} 使用当前语言文件中的默认值。'
  return Object.hasOwn(shared, key) ? shared[key] : ''
}
