<script setup lang="ts">
import { RouterLink } from 'vue-router'
import BrandLogo from '@/components/BrandLogo.vue'
</script>

<template>
  <footer class="site-footer">
    <div class="container footer-inner">
      <span class="footer-brand">
        <BrandLogo :size="24" />
        <span class="serif footer-title">净居清筑 · 家政保洁服务</span>
      </span>
      <div class="footer-links">
        <RouterLink to="/">服务目录</RouterLink>
        <RouterLink to="/services/DAILY">日常保洁</RouterLink>
        <RouterLink to="/services/DEEP">深度保洁</RouterLink>
        <RouterLink to="/services/MOVE_IN">新房开荒</RouterLink>
        <RouterLink to="/verification">联调自检</RouterLink>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  margin-top: 64px;
  border-top: 1px solid var(--border-hairline);
  padding: 26px 0 32px;
}

.footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.footer-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.footer-title {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--ink-secondary);
}

.footer-links {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
  font-size: 0.83rem;
  color: var(--ink-muted);
}

.footer-links a:hover {
  color: var(--sage-600);
}
</style>
