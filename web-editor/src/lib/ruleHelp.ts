// cn_docs/format/{action,condition}-format.md and objects/{actions,conditions}.
// Wording follows the 5.5.0 implementation where examples in the wiki differ.
import { str, type Section } from './yaml.ts'

const actions: Record<string, string> = {
  message: '向触发动作的玩家发送消息，支持颜色和交易占位符。',
  title: '在屏幕中央显示标题和副标题，可分别设置淡入、停留和淡出时间。',
  action_bar: '在玩家快捷栏上方显示短消息，适合余额或购买提示。',
  particle: '在玩家附近生成粒子。偏移量决定粒子在三个方向上的分布范围。',
  sound: '仅向触发动作的玩家播放声音。批量交易时可启用「批量交易仅执行一次」。',
  announcement: '向全服玩家广播消息，例如公布稀有商品的成交信息。',
  effect: '为玩家施加药水效果。持续时间按游戏刻计算，效果增幅从 0 开始。',
  console_command: '由服务器控制台执行命令。使用 {player} 指定玩家，命令不含开头的 /。',
  op_command: '以管理员权限执行玩家命令。请仅使用可信的固定命令，避免拼接未经校验的输入。',
  player_command: '以玩家自身权限执行命令，命令不含开头的 /。',
  close: '关闭玩家当前打开的界面。',
  back: '沿玩家的打开记录返回上一级。没有记录时才尝试指定的备用菜单或商店。',
  teleport: '将玩家传送至目标世界的指定坐标。未指定朝向时保留玩家当前视角。',
  entity_spawn: '在指定世界和坐标生成原版实体。位置可以使用玩家坐标占位符。',
  mythicmobs_spawn: '调用 MythicMobs 生成对应内部 ID 和等级的生物。',
  open_menu: '按菜单 ID 打开普通菜单，用于连接分类和下级菜单。进入商店请使用「打开商店」。',
  shop_menu: '按 shops 目录中的文件 ID 打开商店。此处使用商店 ID，不使用菜单模板 ID。',
  sell_all_menu: '为玩家打开全部出售界面。布局大小和排除槽位在全局菜单设置中配置。',
  buy_more_menu: '允许玩家选择交易份数。可使用当前商品，或指定商店 ID 和商品 ID。',
  buy: '调用商品的购买流程，按指定份数结算价格并交付商品。',
  sell: '按商品规则收取玩家物品并支付奖励。启用全部出售时按可售数量结算。',
  chance: '按指定概率决定是否执行整组子动作。此功能需要付费版。',
  delay: '等待指定游戏刻后执行子动作。届时玩家必须仍然在线。需要付费版。',
  any: '随机选取指定数量的子动作执行，例如从三种奖励中抽取一种。此功能需要付费版。',
  conditional: '全部条件均满足时执行子动作。此功能需要付费版。',
  connect: '将玩家连接至代理中已注册的子服务器。需配置跨服代理。',
  update_title: '重新计算当前菜单标题中的占位符，适合更新余额或倒计时。',
  update_gui: '重新渲染当前菜单，让价格、库存和展示条件反映最新状态。',
  prompt:
    '请求玩家输入文本，分别设置提交和取消时执行的动作。提交后可通过 {arg} 读取输入内容。此功能需要付费版。',
  toggle_favourite: '将商品加入收藏夹；若已收藏，则取消收藏。此功能需要付费版。',
  add_favourite: '将商品加入指定收藏菜单。需要付费版。',
  remove_favourite: '从指定收藏菜单移除商品，不会删除商店中的商品。需要付费版。',
  add_custom_placeholder: '增加数值型自定义占位符的值。根据占位符设置更新个人或全服数据。',
}
const conditions: Record<string, string> = {
  biome: '检查玩家当前位置的生物群系，如 PLAINS 或 DESERT。',
  menu: '检查玩家当前打开的菜单 ID。未打开菜单时，条件不成立。',
  menu_type: '按当前界面类型判断，例如只在商店中生效，在收藏界面中跳过。',
  permission: '检查玩家是否拥有指定权限节点，例如 group.vip。',
  placeholder: '先解析占位符再比较两侧的值。“=”比较数值，“==”比较文本。',
  world: '检查玩家所在世界的名称，须与服务器实际使用的名称一致。',
  any: '满足任一子条件时通过，例如玩家拥有 VIP 权限或活动权限。此功能需要付费版。',
  not: '对整组条件取反。仅在所有子条件均满足时拒绝。此功能需要付费版。',
}

export function ruleHelp(type: string, condition = false) {
  const notes = condition ? conditions : actions
  return Object.hasOwn(notes, type) ? notes[type] : ''
}

const common: Record<string, string> = {
  'sell-all-once': '每次全部出售操作仅触发一次，避免按商品重复播放声音或发送消息。',
  'multi-once': '批量购买或出售时仅执行一次，不按交易份数重复执行。',
  'open-once': '仅用于打开动作：从另一个菜单跳转而来时不执行。',
  'fail-type': '只在指定原因导致交易失败时触发，例如余额不足或背包已满。',
  'java-only': '仅对 Java 版玩家生效。此项与「仅基岩版」互斥。',
  'bedrock-only': '仅对基岩版玩家生效，依赖服务器的基岩版检测设置。',
  'meet-actions': '条件满足时触发。交易失败提示由商品的失败动作设置。',
  'not-meet-actions': '条件未满足时触发。交易失败提示由商品的失败动作设置。',
  'cancel-actions': '玩家取消输入时执行，不会执行提交分支。',
  'reopen-on-submit': '提交成功后重新打开原菜单。',
  'reopen-on-cancel': '取消输入后回到原菜单。',
  shop: '选择商店 ID，可填写 {shop} 使用当前商店。',
  item: '填写商店中 items 下的商品 ID。{item} 指当前商品。',
  yaw: '水平方向角，单位为度。0 朝南，90 朝西。',
  'buy-more-menu': '指定仅本次打开时使用的数量选择菜单和交易份数上限。此功能需要付费版。',
  'start-apply': '开始生效的交易次数，包含指定次数。默认从 0 开始。',
  'end-apply': '最后生效的交易次数，包含指定次数。未设置时不限制上限。',
  apply: '只在列出的交易次数上生效，例如第 1、3、5 次。',
}

export function parameterHelp(key: string, data: Section, condition: boolean) {
  const type = str(data.type)
  if (key === 'type') return ruleHelp(type, condition)
  if (key === 'click-type') {
    return condition
      ? '仅在指定点击方式下检查此条件。'
      : '仅对指定点击方式生效。菜单打开、关闭和交易成功后的动作不受此项限制。'
  }
  if (type === 'back' && ['menu', 'shop'].includes(key))
    return '仅在没有上一级菜单记录时打开备用目标。'
  if (type === 'placeholder') {
    if (key === 'placeholder') return '比较左侧，例如用 %vault_eco_balance% 读取玩家的余额。'
    if (key === 'value') return '比较右侧。数值比较支持计算式；文本比较按解析后的原文匹配。'
    if (key === 'rule')
      return '左侧为占位符，右侧为目标值。数值比较可用公式；文本相等会区分大小写。'
  }
  if (type === 'effect') {
    if (key === 'level') return '增幅从 0 开始；0 是 I 级，1 是 II 级。'
    if (key === 'duration') return '效果保持的游戏刻数。正常速度下 20 刻为 1 秒。'
  }
  if (type === 'chance' && key === 'rate')
    return '按百分比设置触发概率。25 表示 25% 的概率，100 表示必定触发。'
  if (type === 'any' && key === 'amount') return '每次随机执行的子动作数量，默认为 1。'
  if (type === 'sound' && key === 'pitch') return '音高倍率。1 表示原始音高，数值越大，音高越高。'
  if (type === 'teleport' && key === 'pitch')
    return '垂直视角，单位为度。0 平视，90 向下，−90 向上。'
  if (type === 'add_custom_placeholder' && key === 'placeholder') {
    return '指定需要增减的数值型自定义占位符。填写占位符文件名，不含 .yml。'
  }
  if (type === 'add_custom_placeholder' && key === 'amount') {
    return '填写可解析成数字的增量，负数会扣减。{amount} 表示本次交易数量。'
  }
  if (type === 'delay' && key === 'time')
    return '执行前的等待时间，单位为游戏刻。正常情况下，20 游戏刻约为 1 秒。'
  if (key === 'conditions') {
    return type === 'any'
      ? '满足任一子条件时通过。'
      : type === 'not'
        ? '所有子条件都通过时，本条件不通过。'
        : '本组条件全部满足后执行子动作。'
  }
  if (key === 'actions' && type === 'prompt')
    return '玩家提交后执行。{arg} 表示完整输入，{arg_1} 表示第一个参数。'
  return Object.hasOwn(common, key) ? common[key] : ''
}
