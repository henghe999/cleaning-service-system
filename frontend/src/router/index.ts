import { createRouter, createWebHistory } from 'vue-router'
import CatalogHomeView from '@/views/CatalogHomeView.vue'
import ServiceDetailView from '@/views/ServiceDetailView.vue'
import VerificationLabView from '@/views/VerificationLabView.vue'
import NotFoundView from '@/views/NotFoundView.vue'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0, behavior: 'smooth' }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: CatalogHomeView,
      meta: { title: '服务目录 · 净居清筑家政保洁系统' }
    },
    {
      path: '/services/:code',
      name: 'service-detail',
      component: ServiceDetailView,
      meta: { title: '服务详情 · 净居清筑家政保洁系统' }
    },
    {
      path: '/verification',
      name: 'verification',
      component: VerificationLabView,
      meta: { title: '联调验收台 · 净居清筑家政保洁系统' }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { title: '页面未找到 · 净居清筑家政保洁系统' }
    }
  ]
})

router.afterEach((to) => {
  const title = to.meta?.title
  if (typeof title === 'string') {
    document.title = title
  }
})

export default router
