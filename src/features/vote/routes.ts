import type { RouteRecordRaw } from 'vue-router';
import VotePage from './VotePage.vue';

export const voteRoutes: RouteRecordRaw[] = [
  // Lien partagé aux participants : à garder court et stable.
  { path: '/v/:id', name: 'vote', component: VotePage, props: true },

  // Côté organisateur
  { path: '/votes', name: 'my-polls', component: () => import('./MyPollsPage.vue') },
  { path: '/votes/nouveau', name: 'new-poll', component: () => import('./NewPollPage.vue') },
  { path: '/votes/:id', name: 'manage-poll', component: () => import('./ManagePollPage.vue'), props: true },
];
