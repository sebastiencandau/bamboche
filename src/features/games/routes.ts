import type { RouteRecordRaw } from 'vue-router';

export const gameRoutes: RouteRecordRaw[] = [
  // Lien partagé aux joueurs : à garder court et stable.
  { path: '/j/:id', name: 'table', component: () => import('./TablePage.vue'), props: true, meta: { immersive: true } },
  { path: '/jeux', name: 'my-tables', component: () => import('./MyTablesPage.vue') },
];
