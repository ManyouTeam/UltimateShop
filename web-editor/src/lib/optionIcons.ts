// Original editor sprites. Each dot is an empty pixel; d/m/l/w are the four
// values of a ramp. The renderer adds a shared one-pixel contour at native size.
const ramps = {
  iris: ['#59418f', '#906be1', '#c3a5ff', '#f7eeff'],
  sky: ['#325b9d', '#5087e6', '#8ccaff', '#effaff'],
  aqua: ['#216577', '#2daab2', '#61ebe0', '#dbfff5'],
  leaf: ['#37654d', '#48ae7b', '#89e499', '#efffaa'],
  gold: ['#aa502c', '#f09839', '#ffd863', '#fff6bd'],
  coral: ['#9f3757', '#e95b71', '#ff9390', '#ffe8c6'],
  rose: ['#893e88', '#ce5bb5', '#ff91d4', '#ffe6fa'],
  paper: ['#565987', '#9499c8', '#d2d9ff', '#fffaff'],
}
type Ramp = keyof typeof ramps
const shapes: Record<string, { hue: Ramp; design: string }> = {}

function draw(key: string, hue: Ramp, design: string) {
  shapes[key] = { hue, design }
}

// Navigation, configuration files, and data structure.
draw(
  'settings',
  'iris',
  '.....lll .....mmm .ml..mmm..lm .mllmmmmmllm ..mmlllllmm mmmml...lmmmm lmmml...lmmml dmmml...lmmmd ..mmlllllmm .mmddmmmddmm .dd..mdm..dd .....mdm .....ddd',
)
draw(
  'shop',
  'gold',
  '.llllllllll .wmmwrmmwmm .wmmwrmmwmm wlmrrwllrrwl llmrrwllrrlm dd.dd.dd.ddd .d........d .d..cccc..d .d..cmcm..d .d........d mllllllllllm dmmmmmmmmmmd dddddddddddd',
)
draw(
  'menu',
  'iris',
  '.....lll ....lwwwl ....dmmmd ......m ......m .mmmmmmmmmmm .m....m....m .m....m....m lll..ccc..yyy wlm..ccm..ylm ddd..ddd..ddd',
)
draw(
  'grid',
  'sky',
  'llllllllllll lmmmmmmmmmmd lmwwmmwwmmld lmllmmllmmld lmmmmmmmmmmd lmllmmllmmld lmmdmmmdmmld lmmmmmmmmmmd lmllmmllmmld lmmdmmmdmmld dddddddddddd',
)
draw(
  'file',
  'paper',
  'llllllm lwwwwwlm lwwwwwldm lwwwwwmddd lwwwwwwwwm lwmmmmmmwm lwwwwwwwwm lwmmmmmwwm lwwwwwwwwm lwmmmmwwwm lwwwwwwwwm llllllllld dddddddddd',
)
draw(
  'folder',
  'gold',
  'lllll lmmmml lmmmmlllllll lmmmmmmmmmmmd lddddddddddmd l.wwwwwwwwwww llmmmmmmmmmml llmmmmmmmmmm llmmmmmmmmml llmmmmmmmmm ddddddddddd',
)
draw(
  'list',
  'aqua',
  'llll........ lwwd..lllllll dddd..mmmmmmd ............. llll......... lwwd..lllllll dddd..mmmmmmd ............. llll......... lwwd..lllllll dddd..mmmmmmd',
)
draw(
  'stack',
  'iris',
  '.....ll ....lwwl ..llwwwlll llwwwllllmml .lllmllmmmd mm.llmmdd.mm .mm.dddd.mm ...mm..mm ...ddmmdd.mm .mm.dddd.mm ...mm..mm .....dd',
)
draw(
  'globe',
  'sky',
  '....lllll ..llwccccc .lwwccggccl lmcccgggcccl lmccgggccccl lmccccccggml lmgcccggggml dmgcccccggmd .dgggcccmmd .dmgccmmmd ..ddmcmdd ....ddd',
)
draw(
  'text',
  'paper',
  'lwwwwwwwwwl lllllwlllll ld..lwl..ld ....lwl ....lwl ....lwl ....lwl ....lwl ....lwl ..lllllll ..ddddddd',
)
draw(
  'palette',
  'rose',
  '...llllll ..lwwwwwllm .lwywwrrwlm lwwwwrrrrwlm lwggwwrrwwlm lwggwwwwllmd lwwwwwlmmmmd lmwwlwldddd .mlwlll ..mlllll ...mmmmmd ....dddd',
)
draw(
  'toggle',
  'leaf',
  '.llllllllll. lmmmmmmwwwwl lmddmmlwwwwl lmddmmlwwwwl lmmmmmmllllm dmmmmmmmmmmm .dddddddddd',
)
draw(
  'number',
  'sky',
  '...ll...ll ...lm...lm ...lm...lm lwwwwwwwwwww mmmldmmmldmm ..ll...ll ..lm...lm wwwwwwwwwwwl mldmmmldmmmd .lm...lm .lm...lm .dd...dd',
)
draw(
  'formula',
  'aqua',
  '.....lllm ....lwwwwm ...lwl..mm ...lw ...lw .lwwwwwl .mmlmmdm ...lm ...lm..ll..ll ...lm...lmm .lllm....lm wmmd....lmml .dd....md..md',
)
draw(
  'branch',
  'leaf',
  '.........lll .........lwm ....mmmmmddd ....m ....m lll.m....lll lwm.m....lwm dddmmmmmmddd ....m ....m ....mmmmmlll .........lwm .........ddd',
)
draw(
  'check',
  'leaf',
  '..........ll .........lwm ........lwmd .......lwmd ......lwmd ll...lwmd lwm.lwmd .lwlwmd ..lwwd ...md',
)
draw(
  'lock',
  'gold',
  '...llll ...lwwll ..lm..lml ..lm..lml .llmmmmlll lwwwwwwwwlm lllllklllmd llllkdkllmd lmmmlklmmmd lmmmlklmmmd dmmmmmmmmdd .ddddddddd',
)
draw(
  'key',
  'gold',
  '........lll ......llwwll .....lww..lm .....lwl..lm .....llmmmmmd ....llmmmdd ....lmdddd ...lwm ..lwm .lwmll lwwlld lllmd lmd',
)
draw(
  'link',
  'aqua',
  '......llll ....llwwwlm ....lm..dlm ...lm.ll.mm ...mdlmlddm ..dddmlmdd .llmlmdd ll.dmddd lm.d.mmd lm..dmmd lmmmmd .dddd',
)
draw(
  'book',
  'iris',
  '.....m .....m llll.m.llll llwwlmllwwll lmlllmllllml lmlllmllllml lmldlmldldml lmlllmllllml lmldlmldldml lmlllmllllml mmmmmlmmmmmm ddddmldddddd .....d',
)
draw(
  'tag',
  'coral',
  '...ll ..lwwl .lwwwwl lwwkklll lwwkklllm lwwllllllm .llllllllmd ..llllllmd ...llllmd ....llmd .....md',
)
draw(
  'scroll',
  'gold',
  '..lllllllll .lwwwwwwwwwl .lwllllllllm .lwldddddddd .lwllllllm .lwmmmmmml .lwlllllll .lwmmmmlll .lwlllllll lwwwwwwwwlm lmmmmmmmmld .ddddddddd',
)
draw(
  'layout',
  'aqua',
  'lllllllllllll lwwwwwwwwwwwm llllllllllllm lm..m.......m lm..m.lll...m lm..m.mmm...m lm..m.......m lm..m.lllll.m lm..m.......m lmmmmmmmmmmmd ddddddddddddd',
)
draw(
  'tab',
  'sky',
  'lllllll lwwwwwlm llllllllmmm lm........m lm.lll....m lm.lwm....m lm.ddd....m lm........m lm........m lmmmmmmmmmd ddddddddddd',
)

// Trading and material settings.
draw(
  'gem',
  'aqua',
  '...llllll ..lwwwwlll .lwwwlllmml lwwllmmlmmdl llwllmmlmmdm .lmwllmlmmd ..lmllllmd ...lmllmd ....lmmd .....ld',
)
draw(
  'crate',
  'gold',
  '.lllllllmm lwmmmmmlmlm lmmmmmmlmmm llllllllyyy ldmmlwwlmmm lmmmlkllmmd lmmdmmmmmmd lmmmdmmmdmd lmmmmmmdmmd lmmmmmmdmdd dddddddddd',
)
draw(
  'bag',
  'gold',
  '...l....ll ..lwllllllm ...lmlllmd ....ddddd ..ccccccccc ...ldldld ..lwlmmmmd .lwlmmlmmmd lwwmmllmmmmd lwlmlwllmmmd lllmmlmmmmmdd .lmmlmmmmdmd ..ddddddddd',
)
draw(
  'coin',
  'gold',
  '....llll ....wwww ..wwllllll .wllmmmmllm .wlmlyylmlm wllmlyylmlmd wllmlyylmlmd wllmlyylmlmd .llmlmmlmmd .llmmmmmlmd ..llllmlmd ...mmmmmd ....dddd',
)
draw(
  'coins',
  'gold',
  '.....llllll ....lwwwwwwl ....dlllllld ....mddmmdmm ....dlllllld ..llllllmmmd .lwwwwwwllll .dlllllldmmd .mdmmmdmllld .dlmlllmdmdd .mmddmmd .ddddddd',
)
draw(
  'sell',
  'coral',
  '.lllllllll .lwwwwwwwlm .lllldlllmd .lmlldlllmd .dllllllldd ....mmmm ....mmmm gg..mmmm..gg .gggmmmmggg ..gggggggg ...gggggg ....gggg .....gg',
)
draw(
  'buy',
  'leaf',
  '....ll .....ll ....lwlm ...lwwwlm ..lwwwwwlm .llllwllllm ....lwl ....lwl ....mmm .yyyyyyyyyy ywwwwwwwwwym ymmmyyyyymmd .dddddddddd',
)
draw(
  'cart',
  'aqua',
  'lll ..lm ..lm.llllllll ..lm.lmmmlmmd ...mlmmmmlmd ...mlmmmmlmd ...mlmmmmmd ....lddddd ....m .....mmmmmmm ....dd....dd ....ww....ww ....dd....dd',
)
draw(
  'heart',
  'coral',
  '..lll...lll .lwwwl.llmml lwwlllllmmmmd lwllllllmmmmd lllllllmmmmmd .lllllmmmmmd ..lllmmmmmd ...llmmmmd ....mmmmd .....mmd ......d',
)
draw(
  'star',
  'gold',
  '......l .....lwl .....lwl ....lwwll lllwwwwllllll .lwlllllllmm ..lwlmmmmmm ...lwlmmmm ...llmmmmm ..llmmdmmm ..lmmd.dmmm ..md.....dd',
)
draw(
  'shield',
  'sky',
  '.....ww ...llwwll lllmmllmmlll lwmmmllmmmmd lwmmlyylmmmd lwmllyyllmmd .lmmlyylmmd .lmmmllmmmd ..lmmllmmd ...lmlmmd ....lmmd .....dd',
)
draw(
  'blade',
  'aqua',
  '..........lll .........lwwm ........lwwmd .......lwwmd ......lwwmd .....lwwmd .y..lwwmd .yylwwmd ..yyyld ...myyy ..md.yy .md...y md',
)
draw(
  'wand',
  'iris',
  '..........l ...y.....lwl ...y.....ml yyyyyyy...l ...y..llll ...y.lwwmd .....lwmd ..l.lwmd .lwlmmd ..lmd...y ..mm...yyy .md.....y md',
)
draw(
  'brush',
  'rose',
  '...........l ..........lw .........lwd ........lwd .......lwd ......lwd .....lyd ....lyyd ...lyyd .llmmmd llmmmdd lmmmd dddd',
)
draw(
  'vial',
  'rose',
  '....yyyy ...lyyyyl ....w..l ....w..l ...lw..ll ..lw....lm .lwlllllllm lwwllllllmmd lwllmmllmmmd lllmmmmmmmmd .lmmmmmmmmd ..dddddddd',
)
draw(
  'scale',
  'gold',
  '.....lll ...llwwwll llllllyllllll ..m...m...m .m.m..m..m.m m...m.m.m...m lllll.m.lllll .mmd..m..mmd ......m .....lwl ....lwwwl ...mmmmmmm',
)
draw(
  'match',
  'aqua',
  '...llll ...wlllml ..lww..lm .lw....lm .lm....lm .lm....lm ..ml..lmmd ...mmmmmd ....ddddmlm .........lwl ..........lwm ...........md',
)
draw(
  'die',
  'iris',
  '...lllllll ..lwwwwwwwm .lwwllllllmd lwlddlllllmd lwlddlllllmd lwlllddlllm dlllllddllmd dlllllllllmd dllllllddlmd dllllllddlmd .dmmmmmmmmd ...ddddddd',
)
draw(
  'pin',
  'coral',
  '....llll ...lwwlllm ..lwwllllmd ..lwl...lmd ..lll...lmd ..lml...mmd ...lmmmmmd ...lmmmmmd ....lmmmd .....lmd ......d',
)

// Rule builder, time, and events.
draw(
  'clock',
  'gold',
  '....lllll ..llwwwwwll .lwllwwwlllm .wlwwkwwwwlm lwlwwkwwwwwlm lwlwwkwwwwwlm lwlwwkkkwwllm lwlwwwwwwwllm .llwwwwwwllm .mllwwwwllmd ..mmllllmmd ....ddddd',
)
draw(
  'hour',
  'sky',
  'lllllllllll mmmmmmmmmmm .l.......m .l.yyyyy.m ..l.yyy.m ...l.y.m ....l.m ...l.y.m ..l..y..m .l..yyy..m .l.yyyyy.m lllllllllll mmmmmmmmmmm',
)
draw(
  'repeat',
  'aqua',
  '...llll..lm ..lwwwwlllml .lwl..lwlllm lwl....llllm lm.....mmmmm lm.......... .m........lm mmmmm.....lm llllm....llm llllmm..llm. lmllllllmm.. m...dddd....',
)
draw(
  'limit',
  'coral',
  '.ll.......ll .lm.......lm wwwwwwwwwwwww llmrrmrrmrrmm mrrmrrmrrmrrm ddddddddddddd .lm.......lm .lm.......lm .lm.......lm llll.....llll mmmm.....mmmm',
)
draw(
  'bolt',
  'gold',
  '.....llll ....lwwl ....lwl ...lwll ..lwwl ..lwwwwllll .lllllllmm .dddmylmd ....llmd ...llmd ...lmd ..lmd ..md',
)
draw('play', 'leaf', '.ll .lwl .lwwll .lwlllm .lwlllllm .lwllllllm .lwlllllm .lwlmml .lmml .mmd .d')
draw(
  'chat',
  'sky',
  '.llllllllll lwwwwwwwwwwm lwlllllllllm lllllllllllm llkllkllkllm llkllkllkllm lllllllllllm lmmmmmmmmmmd .dmlmmddddd ..mmd ..md',
)
draw(
  'command',
  'leaf',
  'lllllllllllll lmddddddddddm ldllddddddddm lddlldddddddm ldddllddddddm lddlldddddddm ldllddllllldm lmddddddddddm mmmmmmmmmmmmd ddddddddddddd',
)
draw(
  'speaker',
  'gold',
  '.......ll ......lwm ....llwlm..l llllwwllm...l lwllllmlm.l.l lwllllmlm.l.l lmmmmmlmm.l.l dddlmmmmm...l ...lmddmm..l ...lm..md ...lm ...dd',
)
draw(
  'spark',
  'aqua',
  '......l .....lwl .y...lwl yyy..lwl .y.llwwwll ..lwwwwwwwl ...llwwwll .....lwl..y .....lwl.yyy .....lwl..y ......l',
)
draw(
  'bell',
  'gold',
  '.....yy ....lyym ..lllllllm ..lwllllmd .lwlmmmmmd .lwlmmmmmd .lwlmmmmmd .llmmmmmmmd llllllllmlmm mmmmmmmmmmmm .....dd .....ll',
)
draw(
  'close',
  'coral',
  '....llll ..llwwwwll .lllllllmml .llwwlmwwmm llmlwwwlmmlm llmllwllmmlm llmlwwwlmmlm .lmwwlmwwmm .lmmmmmmlmd ..lmmmmmmd ....dddd',
)
draw(
  'back',
  'sky',
  '....ll ...lwl ..lwwl .lwwwlllllll lwwwwwwwwwwlm .lllllmmmmmlm ..mlll....mlm ...mll....mlm ....md....mlm ..........md ..........d',
)
draw(
  'arrow',
  'aqua',
  '........l ........ll lllllllllll lwwwwwwwwwwl lllllllllmml mmmmmmmmmm .......mm .......m',
)
draw(
  'split',
  'iris',
  '.........ll .........ll ....llmmmll ....lm...ll ....lm...ll lllllm wwwllm mmmllm ....lm...ll ....lm...ll ....mmmmmll .........ll .........ll',
)
draw(
  'portal',
  'iris',
  '....llll ..llwwwllm .lwlmmmmmlm .lwmmlllmmd lwmml.w.lmmd lwmml..llmmd lwmmll.lmmmd .lwmmlllmmd .lmmlmmmmd ..lmmmmmd ....dddd',
)
draw(
  'cursor',
  'paper',
  '.ww .wlw .wllw .wlllw .wllllw .wlllllw .wllllllw .wlllllllw .wlllwwwww .wlwmlw .ww.mlw .w...mlw .....mmm',
)
draw(
  'flag',
  'coral',
  'wwwwwwll...l lwllllwwllll lwlllllllllm lwllmmmmmmmd lmmmmddddmmd lm........dd lm lm lm lm lm dd',
)
draw(
  'image',
  'leaf',
  'lllllllllllll lwwwwwwwwwwwm lwcccyyyccccm lwcccyyyccccm lwccllccccccm lwcllllccclcm lwlllmllclllm llllmmmlmlllm lllmmmmmmmmlm mmmmmmmmmmmmm',
)
draw(
  'switch',
  'sky',
  '....ll ....ll .lllwwlll .lwwwwwwl .lwlmmwll .lmllmllm .lmmmmllm .dddddddd ....lm ....lm ....md',
)
draw(
  'sign',
  'gold',
  'llllllllllll lwwwwwwwwwwm lmmmmmmlmmmd llldddddllmd lmmmmmmlmmmd llldddllllmd mmmmmmmmmmmm .....lm .....lm .....lm .....dd',
)
draw(
  'trace',
  'sky',
  'll.......lwm lml.....lmd .lm.....md .lm..l..md .lm.lml.md ..mlm.mmmd ...md..md .......dd ..l.....l .lwl...lwl ..m.....m',
)
draw(
  'meter',
  'aqua',
  '........lll ........lwm .....ll.lwm .....lm.lwm ..ll.lm.lwm ..lm.lm.lwm ..lm.lm.lwm ..lm.lm.lwm .ddddddddddd',
)
draw(
  'database',
  'iris',
  '..llllllll .lwwwwwwwwl lllllllllllm lmmmmmmmmmdm .dddddddddd lwmmmmmmmmmd lllmmmmmmmmd .dddddddddd lwmmmmmmmmmd lllmmmmmmmmd .ddmmmmmddd ...ddddd',
)
draw(
  'trash',
  'coral',
  '...llllll .llllllllll mmmmmmmmmmmm .lmmmmmmmmd .lmdmlmmdmd .lmdmlmmdmd .lmdmlmmdmd .lmdmlmmdmd .lmmmmmmmmd ..dddddddd',
)

const roles: Record<string, string> = {
  config: 'settings',
  debug: 'trace',
  editor: 'brush',
  template: 'grid',
  more: 'stack',
  search: 'match',
  favourite: 'heart',
  itemSell: 'sell',
  ui: 'layout',
  item: 'blade',
  language: 'globe',
  random: 'die',
  conditional: 'branch',
  custom: 'tag',
  shared: 'clock',
  price: 'coin',
  stick: 'wand',
  chest: 'crate',
  glyph: 'text',
  other: 'file',
  settings: 'settings',
  items: 'shop',
  buttons: 'cursor',
  'general-configs': 'folder',
  'buy-prices': 'buy',
  'sell-prices': 'sell',
  prices: 'coins',
  products: 'crate',
  'price-mode': 'scale',
  'product-mode': 'stack',
  'display-item': 'image',
  'display-name': 'tag',
  'item-name': 'tag',
  name: 'tag',
  'shop-name': 'sign',
  'menu-settings': 'layout',
  'shop-items': 'grid',
  'menu-visibility': 'match',
  'as-sub-button': 'link',
  theme: 'palette',
  'click-event': 'cursor',
  'click-event-actions': 'bolt',
  'click-type': 'cursor',
  'action-type': 'play',
  'buy-more': 'cart',
  'sell-all': 'bag',
  'price-modifier': 'scale',
  'shared-price': 'coins',
  'shared-use-times': 'link',
  'add-lore': 'scroll',
  lore: 'scroll',
  'buy-more-menu': 'menu',
  amount: 'number',
  'usage-times': 'hour',
  'economy-plugin': 'coin',
  'economy-type': 'coins',
  'match-placeholder': 'match',
  'match-item': 'match',
  'hook-plugin': 'link',
  'hook-item': 'wand',
  'hook-item-type': 'tag',
  'give-item': 'bag',
  take: 'cart',
  material: 'gem',
  flags: 'flag',
  enchants: 'book',
  'stored-enchants': 'book',
  attributes: 'blade',
  skull: 'image',
  glow: 'spark',
  'custom-model-data': 'number',
  component: 'gem',
  'max-stack': 'stack',
  'item-model': 'image',
  'fire-resistant': 'shield',
  unbreakable: 'shield',
  glider: 'arrow',
  'base-effect': 'vial',
  'use-cooldown': 'clock',
  effects: 'vial',
  food: 'heart',
  'config-files': 'folder',
  'give-item-method': 'bag',
  'number-display': 'number',
  'log-transaction': 'scroll',
  'auto-save': 'database',
  'use-times': 'clock',
  math: 'formula',
  placeholder: 'formula',
  'bungeecord-sync': 'link',
  'time-offset': 'clock',
  'sell-stick': 'wand',
  'sell-chest': 'crate',
  'secret-shop-items': 'lock',
  'allow-favourite': 'heart',
  'hide-message': 'chat',
  bedrock: 'tab',
  dialog: 'chat',
  arcmenu: 'layout',
  'custom-command': 'command',
  'shop-menu': 'menu',
  canvas: 'layout',
  'dynamic-layout': 'split',
  size: 'grid',
  header: 'text',
  areas: 'layout',
  pagination: 'tab',
  type: 'list',
  rule: 'scale',
  title: 'sign',
  'main-title': 'sign',
  'sub-title': 'text',
  message: 'chat',
  permission: 'key',
  sound: 'speaker',
  action_bar: 'sign',
  particle: 'spark',
  announcement: 'bell',
  effect: 'vial',
  player_command: 'command',
  console_command: 'command',
  op_command: 'key',
  teleport: 'portal',
  entity_spawn: 'gem',
  mythicmobs_spawn: 'wand',
  open_menu: 'menu',
  shop_menu: 'shop',
  sell_all_menu: 'bag',
  buy_more_menu: 'stack',
  chance: 'die',
  delay: 'hour',
  any: 'split',
  connect: 'link',
  update_title: 'repeat',
  update_gui: 'repeat',
  prompt: 'chat',
  toggle_favourite: 'heart',
  add_favourite: 'star',
  remove_favourite: 'trash',
  add_custom_placeholder: 'formula',
  world: 'globe',
  biome: 'image',
  menu_type: 'layout',
  not: 'close',
  'fail-type': 'close',
  'sell-all-once': 'sell',
  'multi-once': 'stack',
  'open-once': 'menu',
  'java-only': 'tab',
  'bedrock-only': 'tab',
  'start-apply': 'play',
  nbt: 'tag',
  'plugin-enchants': 'book',
  'change-item': 'wand',
  'end-apply': 'limit',
  apply: 'list',
  cost: 'coins',
  'buy-actions': 'buy',
  'sell-actions': 'sell',
  'fail-actions': 'close',
  'open-actions': 'menu',
  'close-actions': 'back',
  'buy-conditions': 'key',
  'sell-conditions': 'shield',
  'display-conditions': 'image',
  'meet-actions': 'check',
  'not-meet-actions': 'close',
  'give-actions': 'bag',
  'take-actions': 'cart',
  'require-conditions': 'lock',
}
const groups: [RegExp, string][] = [
  [/condition/, 'branch'],
  [/actions?/, 'bolt'],
  [/reset|refresh|update/, 'repeat'],
  [/times|duration|delay|interval|time|cooldown/, 'clock'],
  [/limit|max-|min-/, 'limit'],
  [/mode|amount|count|width|height|size|increment|value|weight|speed|level/, 'number'],
  [/price|sell|economy|multiplier/, 'coin'],
  [/color|style|decoration|theme/, 'palette'],
  [/command/, 'command'],
  [/menu|button|page/, 'menu'],
  [/title|name|text|format|description|content|placeholder/, 'text'],
  [/item|tool|product|model|sprite/, 'crate'],
  [/permission|pass|protect/, 'lock'],
  [/world|server|host|sync/, 'globe'],
  [/key|id|tag/, 'tag'],
  [/message|prompt/, 'chat'],
  [/icon|display/, 'image'],
]

function resolve(name: string, type: string) {
  if (Object.hasOwn(roles, name)) return roles[name]
  if (Object.hasOwn(shapes, name)) return name
  const selected = groups.find(([re]) => re.test(name))
  if (selected) return selected[1]
  if (type === 'BOOLEAN' || type === 'boolean') return 'toggle'
  if (['INTEGER', 'DOUBLE', 'number', 'bigint'].includes(type)) return 'number'
  if (type === 'SECTION' || type === 'object') return 'folder'
  if (type.endsWith('_LIST')) return 'list'
  return 'file'
}

const cache = new Map<string, Array<[string, string]>>()

function paint(key: string) {
  const shape = shapes[key]
  const rows = shape.design.split(' ')
  const width = Math.max(...rows.map(row => row.length))
  const [d, m, l, w] = ramps[shape.hue]
  const colors: Record<string, string> = {
    d,
    m,
    l,
    w,
    c: '#69d7ee',
    y: '#ffdb72',
    r: '#ff8b79',
    g: '#8ceca4',
    k: '#18142b',
  }
  const paths: Record<string, string> = {}
  rows.forEach((row, y) =>
    [...row].forEach((t, x) => {
      if (t === '.') return
      const px = x + Math.floor((16 - width) / 2)
      const py = y + Math.floor((16 - rows.length) / 2)
      paths[t] = (paths[t] ?? '') + 'M' + px + ' ' + py + 'h1v1h-1z'
    }),
  )
  return Object.entries(paths).map(([t, path]): [string, string] => [colors[t], path])
}

export function pixels(name: string, type = '') {
  const key = resolve(name, type)
  if (!cache.has(key)) {
    cache.set(key, paint(key))
  }
  return cache.get(key)!
}

export const symbols = Object.keys(shapes)
