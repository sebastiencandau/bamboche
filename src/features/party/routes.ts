import type { RouteRecordRaw } from 'vue-router';

export const partyRoutes: RouteRecordRaw[] = [
  { path: '/fetes', name: 'my-parties', component: () => import('./MyPartiesPage.vue') },
  {
    path: '/fetes/:id',
    component: () => import('./PartyPage.vue'),
    props: true,
    children: [
      { path: '', name: 'party', component: () => import('./sections/OverviewSection.vue') },
      { path: 'quand', name: 'party-when', component: () => import('./sections/WhenSection.vue') },
      { path: 'lieu', name: 'party-place', component: () => import('./sections/OptionsSection.vue'), props: { category: 'place' } },
      { path: 'invites', name: 'party-guests', component: () => import('./sections/GuestsSection.vue') },
      { path: 'repas', name: 'party-food', component: () => import('./sections/OptionsSection.vue'), props: { category: 'food' } },
      { path: 'budget', name: 'party-budget', component: () => import('./sections/BudgetSection.vue') },
      { path: 'courses', name: 'party-shopping', component: () => import('./sections/ShoppingSection.vue') },
      { path: 'extras', name: 'party-extras', component: () => import('./sections/OptionsSection.vue'), props: { category: 'extra' } },
    ],
  },
];
