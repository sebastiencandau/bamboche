import type { RouteRecordRaw } from 'vue-router';
import VotePage from './VotePage.vue';

export const voteRoutes: RouteRecordRaw[] = [
  { path: '/vote', component: VotePage },
  { path: '/vote/admin', component: () => import('./VoteAdminPage.vue') },
];
