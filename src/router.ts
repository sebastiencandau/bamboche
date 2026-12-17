import { createRouter, createWebHashHistory } from 'vue-router';
import { gameRoutes } from '@/features/games/routes';
import { partyRoutes } from '@/features/party/routes';
import { voteRoutes } from '@/features/vote/routes';

export const router = createRouter({
  // Hash : GitHub Pages ne sait pas rediriger les URL profondes vers index.html.
  history: createWebHashHistory(),
  routes: [
    ...partyRoutes,
    ...voteRoutes,
    ...gameRoutes,
    { path: '/', name: 'home', component: () => import('@/features/home/HomePage.vue') },
    { path: '/:pathMatch(.*)*', redirect: { name: 'home' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
