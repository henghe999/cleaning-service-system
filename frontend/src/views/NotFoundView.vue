<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="container not-found-wrap">
    <div class="nf-card reveal">
      <span class="mono nf-code">404</span>
      <h1 class="serif nf-title">页面不存在</h1>
      <div class="nf-actions">
        <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found-wrap {
  padding: 88px 24px;
  display: flex;
  justify-content: center;
}

.nf-card {
  max-width: 380px;
  width: 100%;
  text-align: center;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-lg);
  padding: 36px 24px;
}

.nf-code {
  font-size: 0.85rem;
  color: var(--ink-muted);
}

.nf-title {
  margin: 8px 0 0;
  font-size: 1.5rem;
}

.nf-actions {
  margin-top: 22px;
}
</style>
