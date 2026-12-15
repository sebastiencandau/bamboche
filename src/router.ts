import { createRouter, createWebHashHistory } from 'vue-router';
import { voteRoutes } from '@/features/vote/routes';

export const router = createRouter({
  // Hash : GitHub Pages ne sait pas rediriger les URL profondes vers index.html.
  history: createWebHashHistory(),
  routes: [
    ...voteRoutes,
    // Le vote est le seul module pour l'instant, il sert donc d'accueil.
    { path: '/:pathMatch(.*)*', redirect: { name: 'my-polls' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
