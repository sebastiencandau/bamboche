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
    { path: '/:pathMatch(.*)*', redirect: { name: 'my-parties' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
