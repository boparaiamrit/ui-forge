import { createApp, type Component } from 'vue';
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query';
import './styles.css';
import App from './App.vue';
import { APP_SPEC } from './generated/app-spec';
import { COMPILED_ROUTES } from './generated/route-manifest';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: APP_SPEC.defaultRoute },
  ...COMPILED_ROUTES.map((r) => ({
    path: r.path,
    name: r.id,
    component: r.component as () => Promise<Component>,
  })),
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createApp(App).use(router).use(VueQueryPlugin, { queryClient }).mount('#app');
