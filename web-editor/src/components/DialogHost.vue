<script setup lang="ts">
import { t } from '../lib/i18n.ts'
import { computed, ref, watch } from 'vue'
import { useWorkspace } from '../workspace.ts'
import Icon from './Icon.vue'
import ItemArt from './ItemArt.vue'
import DialogShell from './DialogShell.vue'
import ShopDialog from './ShopDialog.vue'
import PickerDialog from './PickerDialog.vue'
import PreviewDialog from './PreviewDialog.vue'
import ImportDialog from './ImportDialog.vue'
import ExportDialog from './ExportDialog.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import FragmentDialog from './FragmentDialog.vue'
import { entryName } from '../lib/inventory.ts'
import Navigator from './Navigator.vue'
import ConfigDialog from './ConfigDialog.vue'
import HierarchyDialog from './HierarchyDialog.vue'

const editor = useWorkspace()
const search = ref('')
const query = computed(() => search.value.trim().toLowerCase())
const entries = computed(() => (editor.inv?.shop ? editor.inv.products : editor.inv?.buttons))
const visibleItems = computed(() =>
  [...(entries.value?.values() ?? [])].filter(
    entry =>
      !query.value ||
      [entry.id, entry.item.id, entryName(entry)].some(s => s.toLowerCase().includes(query.value)),
  ),
)

function close() {
  editor.modal = ''
}

function selectEntry(id: string) {
  editor.focusId(id)
  close()
}

watch(
  () => editor.modal,
  value => {
    search.value = ''
    if (value) {
      editor.toast = ''
    }
  },
)
</script>

<template>
  <ConfigDialog v-if="editor.modal === 'config' || editor.modal === 'manage'" />
  <HierarchyDialog v-if="editor.modal === 'hierarchy'" />
  <ShopDialog v-if="editor.modal === 'new' || editor.modal === 'shop'" />
  <PickerDialog v-if="editor.modal === 'picker'" />
  <PreviewDialog v-if="editor.modal === 'preview'" />
  <ImportDialog v-if="editor.modal === 'import'" />
  <ExportDialog v-if="editor.modal === 'export'" />
  <FragmentDialog v-if="editor.modal === 'fragment'" />
  <ConfirmDialog v-if="editor.modal === 'confirm'" />

  <DialogShell v-if="editor.modal === 'help'" :title="t('使用指南')" @close="close">
    <section class="guide">
      <h3>{{ t('布置商店') }}</h3>
      <p>
        {{
          t(
            '点击空槽可添加物品或按钮，也可从物品库拖入物品。拖动商品可交换位置。商店名称旁的铅笔按钮用于修改名称、文件 ID 和交易选项。',
          )
        }}
      </p>
      <p>
        {{
          t(
            '在「配置文件」中展开「普通菜单」，选择菜单文件，使用「添加下级」新建子菜单、商店或关联已有文件。点击目标文件旁的铅笔可更换上级菜单、图标、槽位或移除入口。',
          )
        }}
      </p>
      <h3>{{ t('编辑配置') }}</h3>
      <p>
        {{
          t(
            '购买价格为玩家购买商品时支付的费用，出售价格为玩家出售商品后获得的奖励。移除对应价格后，该交易方向将关闭。示例商店使用 Vault，需要服务器安装 Vault 和经济插件。',
          )
        }}
      </p>
      <p>
        {{
          t(
            '「功能配置」列出已有字段和可添加的选项，支持排序、复制和类型转换。选择物品、价格、动作或条件可进入相应编辑器。动态条件、占位符和第三方物品以服务器实际结果为准。',
          )
        }}
      </p>
      <h3>{{ t('部署至服务器') }}</h3>
      <p>
        {{ t('请先备份同名配置，再将导出的文件放入') }}
        <code>plugins/UltimateShop/</code>
        {{ t('下的相应目录，依次执行') }}
        <code>/shop reload</code>
        {{ t('和') }}
        <code>{{ t('/shop menu <商店ID>') }}</code>
        {{ t('。') }}
      </p>
      <h3>{{ t('快捷键') }}</h3>
      <dl class="shortcut-list">
        <dt>{{ t('撤销 / 重做') }}</dt>
        <dd>
          <kbd>Ctrl Z</kbd>
          /
          <kbd>Ctrl Shift Z</kbd>
        </dd>
        <dt>{{ t('复制商品') }}</dt>
        <dd><kbd>Ctrl D</kbd></dd>
        <dt>{{ t('移除商品') }}</dt>
        <dd><kbd>Delete</kbd></dd>
        <dt>{{ t('选中 / 移动槽位') }}</dt>
        <dd>
          <kbd>{{ t('方向键') }}</kbd>
          /
          <kbd>{{ t('Shift + 方向键') }}</kbd>
        </dd>
        <dt>{{ t('导出配置') }}</dt>
        <dd><kbd>Ctrl S</kbd></dd>
      </dl>
      <p class="muted">
        {{
          t(
            '草稿仅保存在当前浏览器内，清除浏览数据将移除草稿。建议定期导出 ZIP 备份。打包时将保留配置引用的示例文件。',
          )
        }}
      </p>
    </section>
  </DialogShell>

  <DialogShell v-if="editor.modal === 'files'" :title="t('配置文件')" @close="close">
    <Navigator />
  </DialogShell>

  <DialogShell
    v-if="editor.modal === 'overview' && editor.inv && entries"
    :title="editor.inv.shop ? t('全部商品') : t('全部按钮')"
    @close="close"
  >
    <input
      v-if="entries.size > 8"
      v-model="search"
      type="search"
      class="list-filter"
      :placeholder="t('搜索名称、ID 或材质')"
      :aria-label="t('搜索当前布局')"
    />
    <button v-for="item in visibleItems" :key="item.id" class="file" @click="selectEntry(item.id)">
      <ItemArt :item="item.item" />
      <span class="file-label">
        <strong>{{ entryName(item) }}</strong>
        <small>{{ item.id }}</small>
      </span>
      <small v-if="editor.inv.unplaced.includes(item.id)">{{ t('未放置') }}</small>
      <Icon name="chevron-right" />
    </button>
    <p v-if="!entries.size" class="muted">{{ t('点击空槽添加第一件物品。') }}</p>
    <p v-else-if="!visibleItems.length" class="muted">{{ t('没有匹配的条目') }}</p>
  </DialogShell>
</template>
