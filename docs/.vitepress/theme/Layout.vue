<script setup>
import DefaultTheme from 'vitepress/theme'
import { withBase } from 'vitepress'
import ThemeColorPicker from './components/ThemeColorPicker.vue'

const { Layout } = DefaultTheme
</script>

<template>
  <Layout>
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
          <a :href="withBase('/00-学习路径/05 · 知识关系图')">知识关系图 <span>看概念怎么连起来 →</span></a>
        </div>
      </div>
    </template>
  </Layout>
</template>
