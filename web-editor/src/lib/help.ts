import { t } from './i18n.ts'
import { itemKinds, menuKinds, productKinds, type Field, type FormSection } from './schema.ts'
import { isSection, section, str } from './yaml.ts'
import { modeInfo } from './modes.ts'
import { configHelp } from './configHelp.ts'
import { itemHelp } from './itemHelp.ts'
import { parameterHelp, ruleHelp } from './ruleHelp.ts'
import type { Recipe } from './formats.ts'

// Built-in field descriptions come from the matching plugin language file.
// These notes add runtime details from the checkout's wiki and Java classes.
const product: Record<string, string> = {
  'menu-visibility':
    '分别控制商品在箱子菜单、Java 版对话框、基岩版表单和图形界面中的可见性。未设置的界面默认显示商品。',
  'hide-message': '隐藏当前商品的默认交易提示。自定义动作发送的消息仍会显示。',
  bedrock: '为基岩版玩家单独设置商品图标和点击操作。',
  'price-mode': '设置多项费用或奖励的组合方式，以及批量交易的计价方式。',
  'product-mode': '设置每份商品包含的内容，以及批量交易是否逐份选择商品。',
  'display-item': '设置商品在菜单中的图标、名称与描述。实际交易的物品由「商品内容」决定。',
  products: '设置每份商品包含的物品或货币。购买时，玩家获得这些内容；出售时，玩家需提交相应数量。',
  'buy-prices': '玩家购买每份商品所需支付的货币、经验或物品。多项费用按「价格模式」结算。',
  'sell-prices': '玩家出售每份商品后获得的货币、经验或物品。多项奖励按「价格模式」结算。',
  prices: '购买和出售共用的价格。单独设置的购买价格或出售价格优先。',
  'buy-more': '允许玩家在交易前选择购买或出售的份数。',
  'buy-more-menu': '为当前商品指定数量选择菜单及单次交易的份数上限。',
  'display-name': '用于交易提示和商品名称占位符。菜单中的物品名称可在「展示物品」中单独设置。',
  'add-lore': '向展示物品追加说明行，可插入 {buy-price}、{sell-price} 等占位符。',
  conditions: '购买和出售共用的条件。设置后优先于单独的购买条件和出售条件。',
  'buy-conditions': '玩家需满足以下条件才能购买商品。{amount} 表示本次购买份数。',
  'sell-conditions': '玩家需满足以下条件才能出售商品。{amount} 表示本次出售份数。',
  'fail-actions': '交易失败后执行。可按失败原因分别配置余额不足、权限不足等提示。',
  'click-event': '为当前商品指定点击操作，例如左键选择份数、右键出售。同一操作可绑定多个按键。',
  'buy-times-increment':
    '玩家每购买一份商品，购买次数增加的数值。取正整数，默认值为 1，不影响每份数量。',
  'sell-times-increment':
    '玩家每出售一份商品，出售次数增加的数值。取正整数，默认值为 1，不影响每份数量。',
  'as-sub-button':
    '引用主商品，可分别设置单件购买和整组购买按钮。跨商店引用使用 ShopID;;ProductID。',
  'price-modifier': '开启后按实际交付物品的耐久、描述或 NBT 等修正售价，规则来自全局出售设置。',
  'shared-use-times': '使用同一共享组 ID 的商品共用交易次数和冷却时间，可用于设置跨商品限额。',
  'buy-limits': '限制每个周期内的购买次数。可分别设置个人上限、全服上限和特定玩家组的上限。',
  'sell-limits': '限制每个周期内的出售次数。可分别设置个人上限、全服上限和特定玩家组的上限。',
  'display-item-conditions':
    '条件组 ID 必须与展示物品的外观 ID 相同。无符合条件的外观时，使用默认外观（default）。',
  'display-conditions': '仅向满足条件的玩家显示商品。交易权限由购买条件和出售条件控制。',
  'allow-favourite': '允许玩家收藏当前商品。此功能需要付费版。',
}
const menu: Record<string, string> = {
  settings: '设置商店名称、菜单模板及店内商品的默认交易规则。',
  'general-configs': '为本商店的所有商品设置默认值。单个商品可覆盖点击方式、价格模式或交易限额。',
  items: '按 ID 管理商店中的商品。固定布局按 ID 放置商品，分页布局按配置顺序排列商品。',
  buttons: '设置分类入口、导航按钮和装饰。按钮 ID 需出现在菜单布局中，或在图形界面中指定位置。',
  title: '显示在菜单顶部的文字，可使用颜色和占位符。商店模板常用 {shop-name}。',
  size: '箱子菜单的槽位总数，每行 9 个槽位，最多 6 行。调整容量时同步更新布局。',
  layout: '每行包含 9 个槽位，按按钮或商品 ID 指定内容。多字符 ID 需用反引号包围。',
  'dynamic-layout': '根据展示条件切换槽位内容。多个候选 ID 以 || 分隔，例如 vip||normal。',
  'custom-command': '为菜单注册快捷命令。命令名称不含开头的 /，不得与已有命令重名。',
  'shop-items': '预留商品槽位。重复使用同一标记时，按商品顺序填充，配合翻页按钮可分页显示。',
  'menu-type': '指定菜单类型，例如搜索、收藏或物品出售。可配置的字段随类型变化。',
  'input-item': '标记输入槽位。布局中使用同一个 ID 预留位置。',
  'input-items': '列出允许放入物品的槽位标识，必须与布局中的标记对应。',
  'result-items': '指定显示结果的槽位标记，须与布局中的标记一致。',
  'result-item': '搜索或收藏结果使用的槽位标记，布局中可多次使用。',
  'action-items': '设置搜索按钮的外观和用途，例如输入名称、执行搜索或清空。',
  'state-items': '根据当前是否已有输入，切换同一位置的按钮外观。',
  'empty-item': '收藏槽位为空时显示的占位物品。',
  'no-result-item': '未找到匹配商品时显示的物品。',
  'display-items': '数量选择界面中用于预览交易物品的槽位标识。',
  'confirm-item': '指定布局中用于确认出售的槽位标记。',
  'confirm-button': '设置出售确认按钮的外观。玩家点击后提交已放入的物品。',
  'edit-mode-item': '分别设置收藏夹在浏览模式和编辑模式下的按钮外观。',
  dialog: 'Java 版对话框的标题、样式和按钮。最终是否可用取决于全局开关和客户端支持。',
  bedrock: '基岩版玩家使用的表单、图标和点击行为。需要付费版。',
  arcmenu: '设置是否通过 ArcMenu 展示，以及该菜单的说明文字。',
  ui: '使用共享样式，或在本菜单中覆盖画布、内容区域、主题和按钮排列。',
  'open-actions': '菜单打开时依次执行的动作。启用 open-once 后，对应动作仅在首次打开时执行。',
  'close-actions': '菜单关闭时按顺序执行的动作。',
  conditions: '玩家打开菜单前必须满足的条件，例如拥有指定权限。',
}

const other: Record<string, string> = {
  'custom-command': menu['custom-command'],
  'menu-visibility': '分别控制按钮在箱子菜单、Java 版对话框、基岩版表单和图形界面中的可见性。',
  dialog: '单独控制此条目在 Java 对话框中的展示。',
  bedrock: '覆盖基岩版表单中的点击行为和图标。',
  'display-item': '设置按钮或工具的材质、名称、描述和附魔效果。',
  'normal-display-item': '未进入收藏编辑模式时显示的物品。',
  'editing-display-item': '正在调整收藏顺序时显示的物品。',
  'empty-input': '搜索词或输入物品为空时使用的按钮。',
  'has-input': '已有搜索词或物品时使用的按钮。',
  'hidden-item': '翻页按钮在首页或末页隐藏时，改为显示此物品。',
  infinite: '启用后不限制使用次数。usage-times 为负数时，即使关闭此选项也不限制次数。',
  'use-times-group': '共享交易次数的旧版键名。与 shared-use-times 同时存在时，以后者为准。',
  'hide-on-first-page': '在首页隐藏上一页按钮。',
  'hide-on-last-page': '在末页隐藏下一页按钮。',
  'usage-times': '设置出售工具的可用次数。',
  multiplier: '按指定倍率计算出售收入。例如倍率为 1.2 时，出售收入增加 20%。',
  'y-offset': '以方块为单位调整全息文字相对出售箱的高度。',
  holograms: '每行单独显示，支持 {id}、{usage}、{multiplier} 和 {price}。',
  actions: '触发后依次执行的动作，例如发送消息、播放声音或打开菜单。',
  conditions: '使用此功能前须满足全部条件。可嵌套「任一条件」和「条件取反」。',
  'per-player-element': '开启后每位玩家独立抽取；关闭后全服共用同一结果。',
  'element-sort': '开启后按原清单顺序输出抽中的结果，不改变抽取权重。',
  'element-amount': '每轮从候选池中抽取的条目数量。',
  elements: '可直接列出候选值，或改用带权重和条件的具名条目。',
  rate: '抽取时的相对权重。其他条件相同时，权重为 2 的元素被抽中的概率是权重为 1 的元素的两倍。',
  'default-value': '首次使用或周期重置后返回的值。数值型变量请填写数字。',
  'per-player-value': '开启后每名玩家单独保存该变量；关闭后全服共享。',
  'display-name': '在菜单或提示信息中展示给玩家的名称，支持颜色。',
  'buy-only': '只为允许购买的商品提供此操作。',
  'sell-only': '只为允许出售的商品提供此操作。',
  ui: '设置按钮的外观、所属区域以及在网格或自由布局中的位置。',
  'display-conditions': '玩家满足展示条件时，菜单中显示该按钮。',
  'not-meet-actions': '整组条件未满足时执行的动作。此功能需要付费版。',
  'time-format': '自定义重置时间的解析模板，例如 yyyy-MM-dd HH:mm:ss。',
  'value-conditions': '为每个候选值设置同名条件组。无符合条件的值时使用 default。',
}
const reset: Record<string, string> = {
  NEVER: '保留已累计的次数，直到管理员手动修改。重置时间不生效。',
  TIMER: '从交易发生时开始计时。例如 02:00:00 表示两小时后重置。',
  TIMED: '在指定时刻重置，例如 20:00:00。多个时刻以 ;; 分隔。',
  RANDOM_PLACEHOLDER: '与指定的随机占位符同步刷新。重置时间需填写随机占位符 ID。此功能需要付费版。',
  CUSTOM: '使用返回完整日期时间的占位符，需与重置时间格式对应。需要付费版。',
  COOLDOWN_TIMER:
    '首次查看商品或计数重置后，按指定时长确定下次重置时间。修改配置不影响已记录的时间。',
  COOLDOWN_TIMED: '首次查看商品或计数重置后，记录下一个指定时刻。每位玩家独立计时。',
  COOLDOWN_CUSTOM: '首次查看时按日期占位符确定并保存刷新时间。需要付费版。',
}
const modifier: Record<string, string> = {
  type: '按耐久、物品描述、NBT 或 MythicChanger 规则读取修正值。',
  enabled: '关闭后不应用此项修正，已配置的规则仍会保留。',
  'deduction-coefficient':
    '设置耐久损耗对售价的影响。系数为 0.5 时，每损失 1% 耐久，售价降低 0.5%。',
  'minimum-multiplier': '限制修正后的最低倍率。例如设为 0.1 时，售价至少为原价的 10%。',
  'minimum-price': '限制折损后的最低实际售价，可与最低倍率一起使用。',
  pattern: '从描述行中提取价格的正则表达式。用捕获组标出数值部分。',
  'value-group': '指定提取数值所用的正则捕获组编号，从 1 开始。',
  'strip-color': '匹配前先移除颜色代码。',
  'case-sensitive': '开启后英文大小写必须与匹配表达式一致。',
  key: '物品的 NBT 键名，支持用点号访问嵌套字段。',
  'value-type': '选择 NBT 数据类型。AUTO 由插件自动识别。',
  'minimum-value': '忽略低于此下限的数值。',
  'maximum-value': '忽略高于此上限的数值。',
  'maximum-number-length': '数值文本长度超过上限时，不参与计算。',
  operation: 'SET 直接用提取值定价；MULTIPLY 将当前价格乘以提取值。',
  mode: 'STACK 按配置顺序叠加，MAX 或 MIN 只采用符合条件的最大值或最小值。',
  rules: '按顺序设置物品匹配规则及相应的加成或倍率。',
  value: '修正值支持公式。例如选择 ADD 并设为 0.1 时，原倍率由 1 提高至 1.1。',
  'match-item': '指定适用此修正规则的物品。服务器需安装 MythicChanger。',
}
const ui: Record<string, string> = {
  layout: '在统一画布内布置标题、导航栏、商品区域和翻页按钮。坐标原点在左上角。',
  style: '引用 ui 目录中的共享样式；当前菜单中的同名设置优先。',
  theme: '设置背景、文字、商品卡片以及购买和出售按钮的配色。八位颜色值的前两位表示不透明度。',
  text: '设置取消按钮、附加操作和数量输入框等控件的文字，支持 {lang:路径}。',
  renderers: '为 Ore 和 ArcMenu 分别配置渲染方式，布局设置可共用。',
  canvas: '整个界面的基准宽高。各区域的位置和尺寸应落在画布内。',
  header: '为标题、说明和栏目名分别设置文本、位置和字号。',
  areas: '分配导航和商品所在的区域。每个区域可以是网格、堆叠或自由定位。',
  pagination: '为需要翻页的网格显示上一页、页码和下一页。',
  previous: '设置上一页按钮的坐标和尺寸。',
  next: '设置下一页按钮的坐标和尺寸。',
  indicator: '决定页码文字的位置和占用范围。',
  placement: '指定归属区域与位置。网格用行列，堆叠用顺序，自由区域用 x 和 y。',
  area: '选择布局中定义的区域 ID，例如 content、sidebar 或 footer。',
  column: '网格列号从 0 开始，必须小于区域的总列数。',
  row: '网格行号从 0 开始，超出本页行数会进入后续页面。',
  order: '区域内条目的排列优先顺序。',
  card: '控制商品卡片内的图标、名称、价格与操作按钮尺寸。',
  'icon-size': '卡片中物品图标的边长。',
  padding: '内容与容器边缘之间的留白。',
  'name-size': '商品名称的文字缩放倍率，1 为原始大小。',
  'price-size': '价格文字缩放倍率。',
  'button-height': '商品卡片中操作按钮的高度。',
  buttons: '调整卡片内按钮的边距和间隔。',
  'inset-x': '按钮与卡片左右边缘之间的距离。',
  'inset-bottom': '按钮底部与卡片底边之间的距离。',
  'lore-lines': '允许显示的物品描述最大行数。',
  'description-lines': '卡片上预留给简短介绍的行数。',
  'button-font-size': '操作按钮中的文字缩放倍率。',
  price: '控制卡片是否显示价格以及使用的文本格式。',
  formats: '分别设置双向交易、仅限购买和仅限出售时显示的价格文本。',
  both: '商品同时支持购买和出售时使用的价格格式。',
  'only-buy': '商品仅能购买时使用的格式。',
  'only-sell': '商品仅能出售时使用的格式。',
  actions: '分别指定商品卡片和「更多操作」菜单中显示的操作。',
  primary: '按顺序列出主要操作 ID，例如 buy 和 sell。',
  extra: '设为 auto 时自动安排未放入主按钮的其他操作。',
  labels: '覆盖界面上显示的操作名，不改变实际绑定。',
  cancel: '取消按钮的显示文本。',
  'no-extra': '无更多操作时的提示。',
  'amount-input': '要求玩家选择数量时的提示。',
  templates: '为商品和普通按钮分别指定 Ore 模板。',
  product: '覆盖 Ore 商品卡片使用的模板。',
  button: '覆盖普通操作按钮的外观。',
  ore: 'Ore 对话框的渲染器设置。',
  arcmenu: 'ArcMenu 客户端的缩放、刷新和悬浮提示。',
  'screen-scale': '整个界面的缩放倍率。1 为原始大小。',
  'update-interval': '两次更新之间的游戏刻数。正常情况下，20 游戏刻约为 1 秒。',
  'right-click-action': '玩家右键商品时执行的操作。',
  animation: '面板显示时是否播放过渡动画以及持续时间。',
  duration: '过渡动画所用的时间，单位为游戏刻。',
  tooltip: '鼠标指向物品时显示的提示框样式。',
  thickness: '装饰线的粗细。',
  'corner-thickness': '四角装饰线的粗细。',
  'corner-length': '四角短边的长度。',
  inset: '装饰线与外边界之间的距离。',
  'dividers-enabled': '在区域之间绘制分隔线。',
  'font-size': '文字缩放倍率，1 为原始字号。',
  gap: '相邻元素之间预留的距离。',
  width: '横向占用的画布单位。',
  height: '纵向占用的画布单位。',
  x: '相对于左侧边界的横向距离。',
  y: '相对于上方边界的纵向距离。',
  enabled: '控制当前区域是否可见。隐藏后仍保留已配置的外观参数。',
}

const themeHelp: Record<string, string> = {
  background: '设置此元素的背景色。八位颜色值的前两位表示不透明度。',
  hover: '指针停留在按钮上时显示的背景色。',
  border: '设置此元素的边框颜色。',
  'text-align': '设置按钮文字的对齐方式，可选左对齐、居中或右对齐。',
  bevel: '分别设置各边的亮部和阴影，形成按钮的立体边缘。',
  'card-hover': '指针停留在商品卡片上时显示的背景色。',
  quantity: '设置数量选择按钮的背景、边框及悬停颜色。',
  'background-enabled': '控制此区域是否绘制背景。',
  'decoration-enabled': '控制标题区域是否显示装饰。',
  color: '设置装饰线条的颜色。',
  'corner-color': '设置四角装饰的颜色。',
  shadow: '设置立体边缘的阴影颜色。',
  top: '设置上边缘的颜色。',
  left: '设置左边缘的颜色。',
  right: '设置右边缘的颜色。',
  bottom: '设置下边缘的颜色。',
}

export function helpFor(ctx: FormSection, field: Field, value: unknown = field.sample): string {
  return t(fieldNote(ctx, field, value))
}

function fieldNote(ctx: FormSection, field: Field, value: unknown): string {
  const { kind, path, config } = ctx
  const { key, hint, title } = field
  const data = section(ctx.data)
  const parent = String(path.at(-1) ?? '')
  const val = str(value)
  if (kind === 'nbt') return t('此分组内的标签使用 {0} 类型。', key)
  if (kind === 'nbtValues') return t('标签的数据类型为 {0}。', parent)
  if (kind === 'pluginEnchants') return '填写 AdvancedEnchantments 中设置的附魔等级。'
  if (kind === 'editButton' && key === 'slot')
    return '布局中未指定编辑按钮时，使用此槽位。编号从 0 开始。'
  if (itemKinds.includes(kind) || kind === 'component') {
    if (key === 'nbt' || key === 'custom-data')
      return '按数据类型添加 NBT 标签。需要付费版和 NBTAPI。'
    if (key === 'skull-meta') return '头颅纹理。与 skull 同时设置时，优先读取此项。'
    if (key === 'plugin-enchants') return '按附魔 ID 设置等级。需要付费版和 AdvancedEnchantments。'
    if (key === 'change-item') return '物品生成后应用的修改规则。需安装 MythicChanger。'
  }
  if (kind === 'action' || kind === 'condition') {
    return parameterHelp(key, data, kind === 'condition') || hint
  }
  if ((kind === 'display' || kind === 'item') && key === 'bedrock')
    return '设置基岩版表单的按钮图标、附加文本和可见性。'
  if (kind === 'headers') return '独立的页眉元素。可设置文字、坐标、宽度和对齐方式。'
  if (kind === 'areas') return '设置区域边界和排列方式。商品或按钮通过区域 ID 指定放置位置。'
  if (kind === 'visibility' && key === 'ore') return '控制此条目在 Ore 图形对话框中的可见性。'
  if (kind === 'renderer' && key === 'search') return '设置搜索框标签和提交按钮文字。'
  if (kind === 'specialButton' && key === 'slot')
    return '指定无搜索结果时的提示槽位。槽位编号从 0 开始。'
  if (kind === 'shared' && key === 'limits')
    return '设置共用的个人和全服交易上限。引用此文件的商品共用交易次数。'
  if (kind === 'shared' && key === 'limits-conditions')
    return '按上限 ID 配置条件。玩家满足条件时使用对应的交易上限。'
  if (path.includes('theme') && Object.hasOwn(themeHelp, key)) return themeHelp[key]
  if (parent === 'arcmenu' && key === 'more-menu') return '设置 ArcMenu 附加操作菜单的排列方式。'
  if (parent === 'favourite-edit' && key === 'content')
    return '编辑收藏时显示的说明文字。{index} 表示当前收藏位置。'
  if (parent === 'amount' && path.includes('buy-or-sell')) {
    if (key === 'name') return '基岩版表单中交易份数输入框的标签。'
    if (key === 'tip') return '交易份数输入框为空时显示的提示文字。'
  }
  if (key === 'plugin-enchants') return '按第三方附魔 ID 设置等级，需安装相应的附魔插件。'
  if (parent === 'plugin-enchants') return '指定该插件附魔的等级。'
  if (parent === 'potion' && key === 'name') return '设置自定义药水的名称。'
  if (parent === 'firework' && isSection(value) && key !== 'colors') {
    return '设置一组独立的烟花爆炸效果，包括形状、颜色和拖尾。'
  }
  if (key === 'trial' && path.includes('firework'))
    return '旧配置中的拼写。当前版本读取 trail，需将此键重命名为 trail。'
  if (key === 'lines' && parent.startsWith('sign-text-'))
    return '按从上到下的顺序设置告示牌文字，最多四行。'
  if (kind === 'consumeEffect') {
    if (key === 'type') return '使用物品后执行的操作。每项操作使用独立参数。'
    if (key === 'diameter') return '随机传送范围的直径，单位为方块。'
    if (key === 'effects')
      return '按列表顺序施加药水效果。每项可分别设置持续时间、增幅等级及显示方式。'
    if (key === 'probability') return '使用物品后触发该组效果的概率。0 表示不触发，1 表示必定触发。'
    if (key === 'sound') return '使用物品后播放的音效。可按音效 ID 或游戏字幕搜索。'
  }
  if (kind === 'attribute' && key === 'display-text')
    return '显示模式为 OVERRIDE 时，在物品提示中显示此文本。'
  if (parent === 'bedrock') {
    if (key === 'icon') return '基岩版表单按钮左侧的图标。可使用资源包路径或外部图片地址。'
    if (key === 'extra-line')
      return '在基岩版表单的按钮名称下方显示。商品可使用 {buy-price} 和 {sell-price}。'
    if (key === 'hide') return '仅在基岩版表单中隐藏此物品。'
    if (key === 'click-event') return '基岩版玩家点击商品后直接执行此操作，跳过商品详情界面。'
  }
  if (kind === 'language' || kind === 'list' || kind === 'layout' || kind === 'enchants') return ''
  if (kind === 'glyph') return '字符在界面中占用的宽度，用于计算文字对齐位置。'
  if (key.endsWith('reset-mode')) {
    return Object.hasOwn(reset, val) ? reset[val] : '设置计数的重置规则。重置时间的格式随模式变化。'
  }
  if (key.endsWith('reset-time')) return '根据重置模式填写时长、时刻、日期表达式或占位符 ID。'
  if (key.endsWith('reset-value')) return '重置后的起始计数，默认 0。可填写占位符。'
  if (key.endsWith('max-value'))
    return '可累计的最大次数。−1 表示不限。全局设置可指定仅限制累计总量。'
  if (kind === 'limits') {
    return key === 'global'
      ? '所有玩家共用的交易上限。−1 表示不限。'
      : key === 'default'
        ? '未满足其他条件组的玩家使用此上限。−1 表示不限。'
        : '为满足同名条件组的玩家设置独立上限。'
  }
  if (kind === 'modifierRule' && key === 'operation')
    return 'ADD 将指定值加到当前倍率上；MULTIPLY 将当前倍率乘以指定值。'
  if (['modifier', 'modifierRule'].includes(kind) && Object.hasOwn(modifier, key)) {
    return modifier[key]
  }
  if (
    kind === 'match' ||
    kind === 'attribute' ||
    kind === 'fireworkEffect' ||
    kind === 'component' ||
    itemKinds.includes(kind) ||
    (kind === 'detail' &&
      ['food', 'tool', 'component', 'equippable', 'use-cooldown', 'firework', 'trim'].some(k =>
        path.includes(k),
      ))
  ) {
    return itemHelp(kind === 'fireworkEffect' ? 'detail' : kind, key, data, config, parent) || hint
  }
  if (productKinds.includes(kind)) {
    if (['price-mode', 'product-mode'].includes(key) && Object.hasOwn(data, key)) {
      return modeInfo(val, key === 'product-mode').note
    }
    if (Object.hasOwn(product, key)) return product[key]
  }
  if (kind === 'settings' && key === 'menu')
    return '指定当前商店使用的菜单模板。「商店专用布局」可覆盖模板中的部分设置。'
  if (parent === 'custom-command' && key === 'name')
    return '快捷命令的名称，不含开头的 /，例如 market。'
  if ((kind === 'shop' || menuKinds.includes(kind)) && Object.hasOwn(menu, key)) return menu[key]
  if (kind === 'click') return hint || '为操作绑定一种或多种点击方式。移除对应标签可解除绑定。'
  if (kind === 'area' && key === 'type') {
    return val === 'grid'
      ? '按行列填充，超出网格后自动分页。行、列编号从 0 开始。'
      : val === 'stack'
        ? '按顺序横向或纵向排列，不自动分页。'
        : '每个条目均需指定相对于所属区域的 x 和 y 坐标。'
  }
  if (
    ['ui', 'uiLayout', 'uiProducts', 'uiDetail', 'placement', 'theme'].includes(kind) ||
    kind.startsWith('theme:')
  ) {
    if (kind.startsWith('theme') && hint) return hint
    if (Object.hasOwn(ui, key)) return ui[key]
    if (parent === 'labels') return '为此操作显示的按钮名称，不改变实际行为。'
  }
  if (['config', 'global', 'useTimes', 'numberFormat', 'modifiers'].includes(kind)) {
    const note = configHelp(path.join('.'), key, title)
    if (note) return note
  }
  if (kind === 'conditional') {
    if (key === 'mode') {
      return val === 'DEFAULT'
        ? '按顺序采用第一个匹配的值。没有符合条件的值时，使用默认值（default）。'
        : val === 'MAX'
          ? '候选值必须为数字。选择满足条件的最大值。'
          : '候选值必须为数字。选择满足条件的最小值。'
    }
    if (key === 'value') return '按 ID 设置候选值。无符合条件的值时使用 default。'
    if (key === 'conditions') return '同名条件组决定每个候选值是否可用。'
  }
  if (kind === 'values')
    return key === 'default' ? '没有满足条件的选项时使用此值。' : '满足同名条件组时，此值才可选用。'
  if (kind === 'custom' && key === 'type')
    return 'default 保存普通文字。number 保存数值，可用动作增加或扣减。'
  if (kind === 'variants')
    return key === 'default' ? '其他外观条件均未满足时使用的默认外观。' : '满足同名外观条件时展示。'
  if (kind === 'button' && key === 'conditions')
    return '玩家点击按钮时检查条件。满足条件时执行按钮动作，否则执行失败动作。'
  if (kind === 'customClick' && section(value).type) return ''
  if (kind === 'actions' || (kind === 'conditions' && section(value).type)) return ''
  return hint || (Object.hasOwn(other, key) ? other[key] : '')
}

export function recipeHelp(ctx: FormSection, recipe: Recipe) {
  return t(recipeNote(ctx, recipe))
}

function recipeNote(ctx: FormSection, recipe: Recipe) {
  const type = str(section(recipe.value).type)
  if (type && ['actions', 'customClick', 'conditions'].includes(ctx.kind)) {
    return ruleHelp(type, ctx.kind === 'conditions')
  }
  if (recipe.name === t('动态金额'))
    return '根据全服购买和出售次数计算金额，可设置公式及上下限。价格模式应选择 ANY 或 ALL。'
  if (recipe.name === t('引用共享价格'))
    return '从 shared_prices 目录读取价格。仅需填写要覆盖的字段。'
  if (recipe.name === t('占位符与动作')) return '用占位符检查余额，并通过动作处理非标准货币的增减。'
  return ''
}
