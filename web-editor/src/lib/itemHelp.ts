// ItemFormat and EconomyFormat share field names but operate on different
// quantities. A display stack is not a price, and a price is not the payout.
import { catalog } from './catalog.ts'
import { str, type Section } from './yaml.ts'

const item: Record<string, string> = {
  material: '选择原版材质或 items 目录中保存的物品 ID。使用第三方物品时以插件来源为准。',
  amount: '每组物品的数量，支持占位符和算式。展示数量不影响实际交易份数。',
  'min-amount': '计算完成后允许的最小数量，避免动态值过低。',
  'max-amount': '计算完成后允许的最大数量，避免动态值过高。',
  'hook-plugin': '指定提供物品的插件和对应的物品 ID。手动设置的属性会覆盖原物品的外观。',
  'hook-item-type': '仅在物品提供插件区分类型或分类时填写。',
  component: '需要付费版和 Paper 1.21.5 及以上版本。组件在普通属性之后应用，同名属性以组件为准。',
  sprite:
    '在对话框的物品名称前显示图标。填写完整标签，例如 <sprite:"minecraft:items":item/diamond>。',
  name: '物品的自定义名称，支持颜色和占位符。',
  'display-name': '设置物品显示名。需要使用现代物品名称组件时填写 item-name。',
  'item-name': '物品的基础名称，与铁砧可改变的自定义名称分开设置。',
  lore: '设置物品提示框中的描述文字。价格、库存和操作提示可分行显示。',
  'max-stack': '每个槽位可堆叠 1 至 99 件物品。设有最大耐久值的物品须设为 1。',
  food: '定义食用后恢复的饥饿值、饱和度和满饥饿时能否食用。',
  tool: '按方块设置采掘速度、正确掉落和每次挖掘消耗的耐久。',
  song: '填写已注册的唱片曲目标识，使该物品能在唱片机中播放。',
  'show-song': '在物品提示中显示对应的唱片曲目。',
  'fire-resistant': '阻止掉落的物品被火烧毁。新版可使用伤害免疫标签。',
  'hide-tool-tip': '隐藏整个物品提示框。仅需隐藏部分属性时，可设置物品标记。',
  unbreakable: '阻止正常使用导致的耐久消耗。',
  rarity: '影响默认物品名称的稀有度颜色，不改变掉落概率。',
  flags: '只隐藏选定的提示信息，不移除对应数据。例如 HIDE_ENCHANTS 可隐藏附魔文字。',
  enchants: '为物品添加生效的附魔。每个键是附魔 ID，值是附魔等级。',
  'stored-enchants': '附魔书中保存的附魔，不会直接给当前物品提供相应效果。',
  glow: '控制附魔光效。即使没有附魔也可以显示光效。',
  'custom-model-data': '供资源包匹配物品外观的模型数据。需要对应资源包才能看到变化。',
  attributes: '改变物品装备后的属性，例如主手攻击力、护甲值或移动速度。',
  damage: '物品已消耗的耐久值，0 表示全新物品。',
  'max-damage': '可用的耐久总量，须为正整数。请同时将最大堆叠设为 1。',
  patterns: '旗帜花纹按行叠加，每行写作“图案: 颜色”，例如 BORDER: BLACK。',
  'base-effect': '基础药水类型。旧版本还支持指定延长持续时间和增强效果的选项。',
  effects: '每行一种效果，通常包含效果 ID、持续刻数、增幅和粒子等开关。',
  color: '设置可染色物品的颜色。请按物品类型使用颜色名、RGB 或十六进制值。',
  trim: '分别指定盔甲纹饰的材料和图案，两者都需要服务端支持。',
  'pattern-color': '设置热带鱼桶中鱼的花纹颜色。',
  pattern: '指定热带鱼桶中鱼的图案类型。',
  skull: '玩家头颅的纹理数据。自定义纹理需在设置 PLAYER_HEAD 材质后另行指定。',
  power: '烟花的飞行强度，影响升空高度。',
  firework: '设置爆炸形状、轨迹、闪烁与起始和渐变颜色。',
  contents: '按槽位分别配置物品的材质、数量和组件。',
  content: '使用完整的物品格式配置内含物品。',
  spawner: '设置刷怪笼生成的原版实体类型。',
  'min-delay': '两轮生成的最短间隔，单位为游戏刻。',
  'max-delay': '两轮生成的最长间隔，单位为游戏刻。',
  'max-entities': '附近实体数量达到上限时暂停生成。',
  'player-range': '玩家进入指定范围后激活刷怪笼。',
  'spawn-range': '控制实体相对刷怪笼的生成范围。',
  music: '设置山羊角等乐器使用的已注册音色 ID。',
  'repair-cost': '铁砧使用的先前工作惩罚值，会影响再次加工的花费。',
  enchantable: '设置附魔能力值，影响附魔台生成的附魔。',
  glider: '允许装备后滑翔。通常配合可装备在胸部的物品使用。',
  'item-model': '填写资源包中的物品模型键，例如 minecraft:diamond_sword。',
  'tooltip-style': '使用自定义提示框背景和边框，需要资源包提供同名样式。',
  'use-cooldown': '设置使用后的冷却秒数，可让具有相同分组的物品共享冷却。',
  equippable: '决定装备部位、穿戴音效、适用实体和是否可以交换装备。',
  'damage-resistant': '使用伤害类型标签阻止某类伤害，例如 minecraft:is_fire，不写前导 #。',
  'match-item':
    '使用 MythicChanger 设置交付规则，例如允许玩家提交钻石或绿宝石。购买时仍按商品配置发放物品。',
  'match-placeholder': '读取玩家现有数值与目标数量比较。实际扣减或增加需配置对应动作。',
  'economy-plugin':
    '通过服务器已安装的经济插件扣除或发放货币。例如 Vault 用于接入服务器的主要经济系统。',
  'economy-type':
    '未指定经济插件时，exp 表示经验值，levels 表示经验等级。使用多货币插件时填写对应的货币 ID。',
  placeholder: '价格显示模板。{amount} 是数值，{display} 是物品名，{status} 是动态涨跌标记。',
  'shared-price': '选择 shared_prices 中的价格模板。当前条目自定义的字段会覆盖模板中的同名字段。',
  'start-apply': '此价格开始生效的交易次数，包含指定次数。逐份结算需使用 ANY 或 ALL。',
  'end-apply': '此价格适用的最高交易次数，包含指定次数。当前版本同时设置起止次数时，价格始终生效。',
  cost: '金额列表，顺序与 apply 中的交易次数对应。当前版本未按预期使用正数金额。',
  apply: '指定此价格生效的交易次数，例如仅在第 1、5、10 次交易时打折。固定单价模式不逐份判断。',
  'apply-conditions': '仅在满足条件时选用此条目。此阶段的 {amount} 固定为 1。',
  conditions: '旧版适用条件，仅决定条目是否参与交易。新增配置建议使用 apply-conditions。',
  'require-conditions':
    '选用条目后，若未满足必要条件，交易失败。此时 {amount} 表示当前条目计算得到的实际数量。',
  'give-actions': '向玩家发放物品或货币时执行。仅选中的条目会触发对应动作。',
  'take-actions': '从玩家处扣除物品或货币时执行。可配置自定义货币的扣款命令。',
  'give-item': '关闭后仅执行发放动作，不再发放配置的物品。',
  take: '关闭后仅检查玩家持有的数量，不实际扣除。适用于凭证无需消耗的交易。',
  'max-sell-amount': '每次可出售的最大交易份数。−1 表示不额外限制。',
}

const component: Record<string, string> = {
  'custom-model-data':
    '浮点数、布尔值、文本和颜色分别使用独立列表，排列顺序须与资源包读取的索引一致。',
  'use-reminder': '使用后返还的物品，例如饮用药水后返还的玻璃瓶。需填写完整的物品配置。',
  'sulfur-cube-content': '配置硫立方体中携带的物品，可继续添加物品组件。',
  'attack-range-key': '配置生存与创造模式下的攻击距离。触及距离为 0–64，碰撞箱边距为 0–1。',
  'blocks-attacks': '调整格挡延迟、冷却倍率、格挡音效和能绕过格挡的伤害标签。',
  'leather-color': '使用十六进制颜色（如 #55AAFF）或 RGB 数值（如 85,170,255）设置皮革颜色。',
  'hide-tooltip': '填写要在提示框中隐藏的组件 ID，例如 minecraft:enchantments。不会移除数据。',
  'ominous-bottle-amplifier': '设置不祥之瓶的效果增幅，取 0–4。',
  potion: '选择基础药水、颜色与额外效果。效果时长以游戏刻为单位。',
  'sign-text-front': '设置告示牌正面的四行文字、染色与发光效果。',
  'sign-text-back': '设置告示牌背面的四行文字、染色与发光效果。',
  'use-effects': '控制使用物品时能否疾跑、触发振动，以及移动速度的倍率。',
  'swing-animation': '设置挥动动作和持续时间。Paper 26.3+ 可以分别覆盖攻击与交互动效。',
}

const nested: Record<string, string> = {
  nutrition: '食用后恢复的饥饿值，2 点相当于一个完整的食物图标。',
  saturation: '随食物恢复的饱和度，会影响玩家下一次开始消耗饥饿值的时间。',
  'can-always-eat': '即使饥饿值已经满也可以食用。',
  'eat-seconds': '食用物品所需的时间，单位为秒，支持小数。',
  convert: '食用后返还给玩家的物品。',
  'consume-seconds': '完成一次使用操作所需的持续时间，单位为秒。',
  'damage-per-block': '每挖掘一个方块消耗的耐久值。',
  'mining-speed': '未被规则覆盖的方块所用的基础挖掘速度。',
  'destroy-blocks-in-creative': '控制玩家在创造模式下持有该工具时是否可以破坏方块。',
  rules: '每条填写一个或多个方块 ID、挖掘速度和是否正确掉落，用英文逗号分隔。',
  float: '资源包按列表下标读取的数值，支持小数。',
  flag: '资源包按列表下标读取的开关值。',
  string: '资源包按列表下标读取的文本值。',
  color: '分别设置对应部位的颜色。排列顺序决定资源包读取颜色时使用的索引。',
  'can-be-sheared': '允许用剪刀卸下，需 Paper 1.21.6+。',
  'shear-sound': '用剪刀卸下装备时播放的声音键。',
  'equip-sound': '穿戴物品时播放的声音键。',
  'asset-id': '装备模型的资源标识，需客户端有对应资源。',
  swappable: '允许玩家直接使用物品替换当前装备。',
  dispensable: '允许发射器将本物品装备到实体上。',
  'damage-on-hurt': '穿戴者受到伤害时扣减装备耐久。',
  'equip-on-interact': '与目标实体交互时，尝试为其穿戴该装备。',
  'allowed-entities': '列出允许穿戴的实体注册表 ID，例如 minecraft:player。',
  entities: '限制可装备本物品的实体类型。',
  model: '穿戴后显示的装备模型。',
  'camera-overlay': '佩戴时覆盖在玩家视野上的纹理。',
  'cooldown-seconds': '每次使用后等待的秒数，支持小数。',
  'cooldown-group': '使用相同命名空间键的物品共用冷却。',
  'damage-per-attack': '每次攻击消耗的武器耐久值。',
  'disable-blocking-seconds': '击中时使目标格挡失效的秒数。',
  'block-delay-seconds': '从开始使用到实际可以格挡之间的延迟，单位为秒。',
  'disable-cooldown-scale': '格挡被打断后，冷却时间所应用的倍率。',
  'block-sound': '格挡命中时播放的声音键。',
  'bypassed-by': '能穿透格挡的伤害类型标签。',
  'min-reach': '最小有效攻击距离，范围 0–64。',
  'max-reach': '最大有效攻击距离，范围 0–64。',
  'min-creative-reach': '创造模式最小攻击距离，范围 0–64。',
  'max-creative-reach': '创造模式最大攻击距离，范围 0–64。',
  'hitbox-margin': '判定命中时额外扩大的边距，范围 0–1。',
  'mob-factor': '生物使用物品时的触及距离倍率，范围为 0 至 2。',
  'contact-cooldown-ticks': '对同一目标再次触发接触效果前等待的游戏刻数。',
  'delay-ticks': '攻击开始到生效的延迟，单位为游戏刻。',
  'forward-movement': '使用时沿面朝方向的位移量。',
  'damage-multiplier': '作用在攻击伤害上的倍率，1 保持原伤害。',
  'hit-sound': '击中目标时播放的声音键。',
  'damage-conditions': '决定本次接触是否造成伤害。',
  'knockback-conditions': '决定本次接触是否击退目标。',
  'dismount-conditions': '设置接触时使目标脱离坐骑的条件。',
  'max-duration-ticks': '此条件可生效的最长时间，单位为游戏刻。',
  'min-speed': '触发条件要求的最低移动速度。',
  'min-relative-speed': '触发条件要求的最低相对速度。',
  'deals-knockback': '命中时击退目标。',
  dismounts: '命中时使目标脱离坐骑。',
  'can-sprint': '允许在使用物品期间疾跑。',
  'interact-vibrations': '使用物品时是否产生可被检测的交互振动。',
  'speed-multiplier': '使用期间的移动速度倍率，0 停止移动，1 保持原速。',
  flicker: '烟花爆炸后产生闪烁效果。',
  trail: '在烟花粒子后方显示拖尾。',
  colors: '分别设置爆炸的起始色和消散时的颜色。',
  base: '烟花爆炸时的初始颜色列表。',
  fade: '烟花消散时渐变到的颜色列表。',
  'base-effect': '设置基础药水类型，如 SWIFTNESS。附加效果在 effects 中单独配置。',
  effects: '配置使用时触发的效果，按列表或编号逐条设置。',
  probability: '触发概率用 0–1 表示，0.5 表示 50%。',
  sound: '播放的声音注册表键，例如 minecraft:entity.generic.eat。',
  animation: '持续使用物品时玩家看到的动作。',
  glowing: '使告示牌文字发光。',
  visibility: '修改指定实体类型对持有者的可见性系数，范围 0–10。',
  'display-mode': '决定该属性如何显示在物品提示中，需 Paper 1.21.6+。',
  slot: '穿戴物品时占用的装备槽位。',
  duration: '动画或效果持续时间，按游戏刻填写。',
}

export function itemHelp(
  kind: string,
  key: string,
  data: Section,
  config: Section,
  parent: string,
) {
  if (kind === 'attribute') {
    const fields: Record<string, string> = {
      type: '要修改的属性，例如攻击伤害或最大生命值。',
      name: '属性修饰符的唯一标识，建议使用「命名空间:名称」格式。',
      amount: '增加或减少的值，负数会降低该属性。具体单位由运算方式决定。',
      operation:
        'ADD_NUMBER 加固定值；ADD_SCALAR 按基础值增加；MULTIPLY_SCALAR_1 乘以 1 加上修饰值。',
      slot: '仅在对应装备槽中启用此属性。组件版使用小写槽位组，如 mainhand。',
    }
    if (Object.hasOwn(fields, key)) return fields[key]
  }
  if (kind === 'match') {
    if (key === 'material') return '允许提交任一列出的材质，例如钻石或绿宝石。'
    if (key === 'has-name') return '启用时要求物品具有自定义名称；关闭时要求物品无自定义名称。'
    if (key === 'contains-lore') return '在送交的物品描述中查找指定文字。'
  }
  if (kind === 'component') {
    if (Object.hasOwn(component, key)) return component[key]
    if (
      [
        'equippable',
        'tool',
        'max-stack',
        'glow',
        'damage',
        'max-damage',
        'item-model',
        'tooltip-style',
      ].includes(key)
    ) {
      return item[key]
    }
    if (Object.hasOwn(catalog.componentHelp, key)) return catalog.componentHelp[key]
  }
  if (['detail', 'attribute'].includes(kind)) {
    if (parent === 'trim') {
      return key === 'material'
        ? '盔甲纹饰使用的材料 ID。'
        : key === 'pattern'
          ? '纹饰图案 ID，如 minecraft:sentry。'
          : ''
    }
    if (key === 'duration' && parent === 'firework') return '烟花的飞行时间，范围 0–255。'
    if (key === 'type')
      return parent.endsWith('animation')
        ? '指定使用的动作类型，如 NONE。'
        : '指定当前条目所使用的样式。'
    if (Object.hasOwn(nested, key)) return nested[key]
    return ''
  }
  if (kind === 'thing' && key === 'amount')
    return '每份商品的物品数量。购买时发放，出售时收取。支持使用公式计算。'
  if (kind === 'price' && key === 'amount') {
    return '每份交易的金额或物品数量。可使用 ƒx 试算阶梯价格，例如 55 + {buy-times-player} * 0.5。'
  }
  if (key === 'hook-item') {
    const plugin = str(data['hook-plugin'])
    if (config['hook-item-method'] === 'ITEMBRIDGE') {
      return '按 ItemBridge 对该提供器的要求填写物品 ID，命名空间与 ID 通常用冒号分隔。'
    }
    if (plugin === 'MMOItems') return 'MMOItems 使用「类型;;物品 ID」格式，例如 AXE;;TEST_AXE。'
    if (plugin === 'EcoArmor') return 'EcoArmor 使用「套装 ID;;装备部位」格式，例如 SET;;BOOTS。'
    if (plugin === 'CraftEngine')
      return '内置 CraftEngine 接口使用「命名空间;;物品 ID」格式，以两个半角分号分隔。'
    if (['ItemsAdder', 'eco'].includes(plugin))
      return '使用「命名空间:物品 ID」格式，例如 mypack:ruby。'
    return '填写提供插件中实际注册的物品 ID，保留原有大小写。'
  }
  return Object.hasOwn(item, key) ? item[key] : ''
}
