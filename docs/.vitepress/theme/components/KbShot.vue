<script setup>
// 开篇效果预览图：src 指向 public/shots 下的截图，自动拼接部署 base
import { withBase } from 'vitepress'
defineProps({
  src: { type: String, required: true },
  caption: { type: String, default: '' },
  alt: { type: String, default: '' },
})
</script>

<template>
  <figure class="kb-shot">
    <img :src="withBase(src)" :alt="alt || caption" loading="lazy" decoding="async" />
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>
