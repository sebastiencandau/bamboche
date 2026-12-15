import { createRouter, createWebHashHistory } from 'vue-router';
import { partyRoutes } from '@/features/party/routes';
import { voteRoutes } from '@/features/vote/routes';

export const router = createRouter({
  // Hash : GitHub Pages ne sait pas rediriger les URL profondes vers index.html.
  history: createWebHashHistory(),
  routes: [
    ...partyRoutes,
    ...voteRoutes,
    { path: '/:pathMatch(.*)*', redirect: { name: 'my-parties' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
});
