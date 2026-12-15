<script setup>
import DefaultTheme from 'vitepress/theme'
import { withBase, useData } from 'vitepress'
import { computed } from 'vue'
import ThemeColorPicker from './components/ThemeColorPicker.vue'

const { Layout } = DefaultTheme
const { frontmatter } = useData()

// 页面类型标签：来自 frontmatter.type，让人打开页面先知道「这是教程还是参考」
const TYPE_META = {
  tutorial: { label: '教程', hint: '跟着做，做出结果' },
  reference: { label: '参考', hint: '查参数、签名、返回值' },
  explanation: { label: '解释', hint: '把为什么想明白' },
  guide: { label: '指南', hint: '解决一类问题' }
}
const pageType = computed(() => TYPE_META[frontmatter.value?.type] || null)
const level = computed(() => frontmatter.value?.level || '')
const readingTime = computed(() => frontmatter.value?.readingTime || 0)
</script>

<template>
  <Layout>
    <template #doc-before>
      <div v-if="pageType" class="kb-type">
        <span class="kb-type-label">{{ pageType.label }}</span>
        <span class="kb-type-hint">{{ pageType.hint }}</span>
        <template v-if="level">
          <span class="kb-meta-sep">·</span>
          <span class="kb-meta-item">{{ level }}</span>
        </template>
        <template v-if="readingTime">
          <span class="kb-meta-sep">·</span>
          <span class="kb-meta-item">约 {{ readingTime }} 分钟</span>
        </template>
      </div>
    </template>
    <template #nav-bar-content-after>
      <ThemeColorPicker />
    </template>
    <template #home-features-before>
      <div class="route-guide">
        <div class="route-guide-head">
          <span class="route-guide-title">主线之外，按需直达</span>
          <span class="route-guide-sub">15 站精读主线在左侧栏最上面，按顺序走完；不想系统学，就直接搜或查下面</span>
        </div>
        <div class="route-guide-links">
          <a :href="withBase('/06-API速查手册/API 01 · 全局约定与常量')">API 手册 <span>24 章 · 随手查 →</span></a>
          <a :href="withBase('/07-实战案例集/案例 00 · 怎么用这些例子')">实战案例 <span>可运行 Playground →</span></a>
          <a :href="withBase('/13-原理解释/01 · 为什么用场景图：父子关系与矩阵更新')">原理解释 <span>4 篇 · 把为什么想明白 →</span></a>
          <a :href="withBase('/00-学习路径/05 · 知识关系图')">知识关系图 <span>看概念怎么连起来 →</span></a>
        </div>
      </div>
    </template>
  </Layout>
</template>
