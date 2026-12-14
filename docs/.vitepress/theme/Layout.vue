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
          <span class="route-guide-title">第一次来，还是回来查？</span>
          <span class="route-guide-sub">选一条路，别在目录里迷路</span>
        </div>
        <div class="route-guide-grid">
          <div class="route-guide-card route-guide-start">
            <div class="route-guide-badge">新手入口</div>
            <p class="route-guide-desc">想系统学会——按顺序读，第一篇就能跑起来</p>
            <div class="route-guide-links">
              <a :href="withBase('/00-学习路径/01 · 7 天学习路线图')">7 天速成路线 <span>→</span></a>
              <a :href="withBase('/01-基础入门/03 · 第一个 3D 场景')">从第一个场景开始 <span>→</span></a>
            </div>
          </div>
          <div class="route-guide-card route-guide-lookup">
            <div class="route-guide-badge">回头查</div>
            <p class="route-guide-desc">已经会写，只想快速定位某个 API 或踩坑解法</p>
            <div class="route-guide-links">
              <a :href="withBase('/00-学习路径/02 · API 速查总表')">API 速查总表 <span>→</span></a>
              <a :href="withBase('/00-学习路径/03 · 常见错误速查')">常见错误速查 <span>→</span></a>
              <a :href="withBase('/00-学习路径/04 · 术语表')">术语表 <span>→</span></a>
              <a :href="withBase('/00-学习路径/05 · 知识关系图')">知识关系图 <span>→</span></a>
            </div>
          </div>
        </div>
      </div>
    </template>
  </Layout>
</template>
