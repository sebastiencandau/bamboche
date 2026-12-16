<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayerBadges from '../../components/PlayerBadges.vue';
import { listOf, nameIn, penalty, scoreOf, takeIt } from '../../wording';
import { aiming, groupStatus, turnedCard } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const unit = computed(() => props.view.settings.unit);
const mine = computed(() => props.view.target === props.me);
const attackers = computed(() => props.view.players.filter(player => props.view.attackers.includes(player.id)));
const alone = computed(() => attackers.value.length === 1);

const accused = ref<string[]>([]);
const toggle = (id: string) => {
  accused.value = accused.value.includes(id) ? accused.value.filter(other => other !== id) : [...accused.value, id];
};
const rest = computed(() => (attackers.value.length - accused.value.length) * props.view.stakes);
const label = computed(() => {
  const { length } = accused.value;
  return length > 2 ? `J'accuse ${length} menteurs` : `J'accuse ${listOf(accused.value.map(name.value))}`;
});

const { tap } = useTapGuard();
const send = (move: string) => tap(() => emit('play', move));
onMounted(() => { if (mine.value) buzz([80, 50, 80]); });
</script>

<template>
  <GameScreen :status="groupStatus(view)" :score="scoreOf(view, me)">
    <template v-if="mine && alone">
      <h2>{{ name(view.attackers[0]) }} dit avoir {{ turnedCard(view) }}</h2>
      <p class="stakes">{{ view.stakes }}</p>
      <p class="big">{{ penalty(view.stakes, unit).replace(/^\d+ /, '') }} pour toi. Tu y crois ?</p>
    </template>
    <template v-else-if="mine">
      <h2>{{ listOf(attackers.map(player => player.name)) }} te visent</h2>
      <p class="big">Ils disent tous avoir {{ turnedCard(view) }}. Qui ment ?</p>
      <PlayerBadges :players="attackers" :selected="accused" :detail="penalty(view.stakes, unit)" @pick="toggle" />
    </template>
    <template v-else>
      <h2>{{ aiming(view, me) }} {{ name(view.target) }}</h2>
      <p class="big">{{ penalty(view.stakes * attackers.length, unit) }} en jeu, pour {{ turnedCard(view) }}.</p>
      <p class="big">{{ name(view.target) }} réfléchit…</p>
    </template>

    <template v-if="mine" #controls>
      <p><strong>Prends ton temps. Fais{{ alone ? ' parler' : '-les parler' }}.</strong></p>
      <div v-if="alone" class="two">
        <button class="btn giant light" :disabled="!!move" @click="send('ok')">{{ takeIt(unit) }}</button>
        <button class="btn giant" :disabled="!!move" @click="send(view.attackers[0]!)">Menteur !</button>
      </div>
      <button v-else class="btn giant" :disabled="!!move" @click="send(accused.join(',') || 'ok')">
        <template v-if="accused.length">
          {{ label }}<small v-if="rest">et {{ takeIt(unit).toLowerCase() }} {{ penalty(rest, unit) }}</small>
        </template>
        <template v-else>{{ takeIt(unit) }} {{ penalty(rest, unit) }}</template>
      </button>
      <p class="price">{{ alone ? 'Si tu te trompes' : 'Chaque erreur' }} : {{ penalty(view.stakes * 2, unit) }}.</p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.stakes { font: 400 clamp(90px, 30vw, 160px)/0.9 $font-display; }
.price { font-size: 15px; }
</style>
