// Build inventory icons from Mojang's own client data, never load a user's
// server jar as executable code. The client and intermediate renders stay local.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { unzipSync } from 'fflate'
import { parse } from 'yaml'
import { clientIds } from './languages.mjs'
import {
  FolderResourceManager,
  LayeredResourceManager,
  prepareVersionResources,
  run,
} from '@nodecraft/rendermite'

const version = '1.21.11'
const root = fileURLToPath(new URL('../', import.meta.url))
const cache = join(root, '.cache', 'minecraft')
const output = join(root, '.cache', 'items-' + version)
const packed = join(root, '.cache', 'vanilla.json')
const aliases = join(cache, 'inventory-overrides')
const builtins = join(
  dirname(fileURLToPath(import.meta.resolve('@nodecraft/rendermite'))),
  '..',
  'assets',
)
const minecraft = folder => join(aliases, 'minecraft', folder)

function write(file, data) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, data)
}

async function resource(file, url) {
  if (!existsSync(file)) {
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) })
    if (!response.ok) {
      throw new Error('Minecraft 资源读取失败：' + response.status + ' ' + url)
    }
    const bytes = Buffer.from(await response.arrayBuffer())
    if (!bytes.length) {
      throw new Error('Minecraft 资源为空：' + url)
    }
    write(file, bytes)
  }
  return readFileSync(file)
}

async function json(name, url) {
  return JSON.parse(await resource(join(cache, name), url))
}

async function indexedFile(index, name, filename) {
  const hash = index.objects['minecraft/' + name].hash
  return json(filename, 'https://resources.download.minecraft.net/' + hash.slice(0, 2) + '/' + hash)
}

async function render(release, names) {
  const jar = join(cache, version + '-client.jar')
  const bytes = await resource(jar, release.downloads.client.url)
  if (bytes.length !== release.downloads.client.size) {
    throw new Error('客户端数据不完整：' + jar)
  }
  const files = unzipSync(bytes, {
    filter: f =>
      /^assets\/minecraft\/(items\/[\w]+\.json|textures\/entity\/copper_golem\/\w+\.png)$/.test(
        f.name,
      ),
  })
  const ids = Object.keys(files)
    .filter(path => path.endsWith('.json'))
    .map(path => path.split('/').pop().slice(0, -5))
    .filter(id => id !== 'air')
    .sort()
  // 1.21.11 uses <stage>_copper_golem; the corresponding builtin model
  // references copper_golem_<stage>. Point it to exactly the same texture.
  for (const stage of ['exposed', 'weathered', 'oxidized']) {
    write(
      minecraft('textures/entity/copper_golem/copper_golem_' + stage + '.png'),
      files['assets/minecraft/textures/entity/copper_golem/' + stage + '_copper_golem.png'],
    )
  }
  // Only the two heads in the bundled menu reference remote skins. Imports
  // never cause network requests, even when users supply arbitrary skull data.
  const menu = parse(
    readFileSync(
      join(root, '../plugin/src/main/resources/menus/shop_menu_templates/example-shop-menu.yml'),
      'utf8',
    ),
  )
  const heads = {}
  for (const direction of ['previous', 'next']) {
    const item = Object.values(menu[direction + '-page-item'])[0]['display-item']
    const skin = new URL(JSON.parse(Buffer.from(item.skull, 'base64').toString()).textures.SKIN.url)
    if (
      skin.hostname !== 'textures.minecraft.net' ||
      !/^\/texture\/[a-f0-9]+$/.test(skin.pathname)
    ) {
      throw new Error('不支持的皮肤地址。')
    }
    const id = 'us_' + direction
    await resource(
      minecraft('textures/item/' + id + '.png'),
      'https://textures.minecraft.net' + skin.pathname,
    )
    write(
      minecraft('models/item/' + id + '.json'),
      JSON.stringify({
        parent: 'mobheads:item/base/head_64_64',
        textures: { texture: 'minecraft:item/' + id },
      }),
    )
    write(
      minecraft('items/' + id + '.json'),
      JSON.stringify({ model: { type: 'minecraft:model', model: 'minecraft:item/' + id } }),
    )
    heads[item.skull] = id
  }
  console.log('生成 Minecraft Java ' + version + ' 原版物品栏图标…')
  const vanilla = await prepareVersionResources({
    version,
    jar,
    bedCompat: join(builtins, 'builtin-bed-compat'),
  })
  const resources = new LayeredResourceManager([new FolderResourceManager(aliases), vanilla])
  const result = await run({
    resources,
    builtin: join(builtins, 'builtin'),
    output,
    size: 48,
    quality: 2,
    workers: 3,
    concurrency: 3,
  })
  const rendered = new Set(result.rendered)

  function icon(id) {
    if (!rendered.has('minecraft:' + id) && !rendered.has(id)) {
      throw new Error('未能生成原版图标：' + id)
    }
    return (
      'data:image/webp;base64,' +
      readFileSync(join(output, 'items/minecraft', id + '.webp')).toString('base64')
    )
  }

  const items = ids.map(id => {
    const block = names['block.minecraft.' + id]
    const title = names['item.minecraft.' + id] || block || names['entity.minecraft.' + id]
    return [id.toUpperCase(), title || id, icon(id), !!block]
  })
  for (const key of Object.keys(heads)) {
    heads[key] = icon(heads[key])
  }
  write(packed, JSON.stringify({ version, items, heads }))
  console.log(items.length + ' 件原版物品，' + Object.keys(heads).length + ' 个菜单头颅。')
}

const manifest = await json(
  'launcher.json',
  'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json',
)
const release = await json(
  version + '.json',
  manifest.versions.find(item => item.id === version).url,
)
const index = await json('assets-' + release.assetIndex.id + '.json', release.assetIndex.url)
// English is embedded in the client. Only use language packs present in
// this version's asset index, even when a server defines a custom locale.
for (const id of clientIds) {
  const file = id.toLowerCase() + '.json'
  if (index.objects['minecraft/lang/' + file]) {
    await indexedFile(index, 'lang/' + file, file)
  }
}
const names = JSON.parse(readFileSync(join(cache, 'zh_cn.json'), 'utf8'))
// Only event names and subtitle keys are used. No sound files are needed.
await indexedFile(index, 'sounds.json', version + '-sounds.json')
// The client assets do not include the default components report. Use the matching
// version of the generated report, never the latest snapshot.
await resource(
  join(cache, version + '-item-components.json.gz'),
  'https://raw.githubusercontent.com/misode/mcmeta/' +
    version +
    '-summary/item_components/data.json.gz',
)
if (!existsSync(packed) || JSON.parse(readFileSync(packed, 'utf8')).version !== version) {
  await render(release, names)
}
