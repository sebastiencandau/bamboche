<script setup lang="ts">
import { computed, ref } from 'vue';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayerBadges from '../../components/PlayerBadges.vue';
import { listOf, nameIn, penalty, scoreOf } from '../../wording';
import ArrivalList from '../ArrivalList.vue';
import { budgets, targetsOf } from '../race';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const budget = computed(() => (props.me ? budgets(props.view)[props.me] ?? 0 : 0));
const targets = computed(() => (props.me ? targetsOf(props.view, props.me) : []));
const givers = computed(() => listOf(Object.keys(budgets(props.view)).map(nameIn(props.view))));

const gifts = ref<Record<string, number>>({});
const left = computed(() => budget.value - Object.values(gifts.value).reduce((sum, count) => sum + count, 0));
const choosing = computed(() => budget.value && props.move === undefined);

const { tap } = useTapGuard();
const give = (id: string) => { if (left.value) gifts.value = { ...gifts.value, [id]: (gifts.value[id] ?? 0) + 1 }; };
const send = () => tap(() => emit('play', Object.entries(gifts.value).map(gift => gift.join(':')).join(',')));
</script>

<template>
  <GameScreen :status="`Course ${view.round} sur ${view.settings.races}`" :score="scoreOf(view, me)">
    <template v-if="choosing">
      <h2>{{ left ? `Encore ${penalty(left, view.settings.unit)} à donner` : 'Tout est distribué' }}</h2>
      <p>Touche un prénom pour lui en mettre une.</p>
      <PlayerBadges :players="targets" :selected="Object.keys(gifts)" :detail="id => (gifts[id] ? `+${gifts[id]}` : 'épargné')" @pick="give" />
    </template>
    <template v-else>
      <h2>{{ budget ? 'C\'est envoyé' : 'L\'arrivée' }}</h2>
      <ArrivalList :view="view" :me="me" />
    </template>

    <template #controls>
      <template v-if="choosing">
        <button class="btn" :disabled="left > 0" @click="send">C'est cadeau</button>
        <button class="btn-link" :disabled="left === budget" @click="gifts = {}">Tout reprendre</button>
      </template>
      <p v-else>{{ givers }} {{ view.players.length && givers.includes(' et ') ? 'choisissent leurs' : 'choisit ses' }} victimes…</p>
    </template>
  </GameScreen>
</template>
