<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import CountDown from '../../components/CountDown.vue';
import GameScreen from '../../components/GameScreen.vue';
import PlayerBadges from '../../components/PlayerBadges.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import PyramidCards from '../PyramidCards.vue';
import { valueOf } from '../../cards';
import { penalty, scoreOf } from '../../wording';
import { cardStatus, oneOf, turnedCard } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const card = computed(() => props.view.rows.flat()[props.view.position]!);
const one = computed(() => oneOf(valueOf(card.value)));
const worth = computed(() => penalty(props.view.stakes, props.view.settings.unit));
const others = computed(() => props.view.players.filter(player => player.id !== props.me));

const turned = ref(false);
onMounted(() => setTimeout(() => { turned.value = true; buzz(30); }, 500));

const { tap, reset } = useTapGuard();
const aiming = ref(false); // a dit « j'en ai un », vrai ou faux, et cherche qui viser
const target = computed(() => (props.move && props.move !== 'pass' ? props.move : undefined));
const screen = computed(() => (aiming.value || target.value ? 'aim' : props.move === 'pass' ? 'passed' : 'ask'));

const claim = () => tap(() => { aiming.value = true; reset(); });
const pass = () => tap(() => { aiming.value = false; emit('play', 'pass'); reset(); });
const aim = (id: string) => tap(() => emit('play', id));
</script>

<template>
  <GameScreen :status="cardStatus(view)" :score="scoreOf(view, me)">
    <div class="cards">
      <PyramidCards :view="view" :pending="!turned" />
      <PlayingCard class="turned" :card="card" :up="turned" />
    </div>
    <h2 :class="{ hidden: !turned }">C'est {{ turnedCard(view) }}<template v-if="me"> : tu en as {{ one }} ?</template></h2>

    <template #controls>
      <CountDown v-if="view.endsAt" :ends-at="view.endsAt" :seconds="20" />
      <p class="count">{{ view.done }} sur {{ view.players.length }} ont choisi</p>
      <template v-if="me && turned">
        <template v-if="screen === 'ask'">
          <div class="two">
            <button class="btn giant yes" @click="claim">J'en ai {{ one }}</button>
            <button class="btn giant light" @click="pass">Je passe</button>
          </div>
          <p class="count">Vaut {{ worth }}. Personne ne voit ta réponse.</p>
        </template>
        <template v-else-if="screen === 'aim'">
          <p class="who">Pour qui, {{ worth }} ?</p>
          <PlayerBadges :players="others" :selected="target ? [target] : []" @pick="aim" />
          <button class="btn-link" @click="pass">Finalement, je passe</button>
        </template>
        <template v-else>
          <p><strong>Tu passes.</strong> Bonne planque.</p>
          <button class="btn-link" @click="claim">Changer d'avis</button>
        </template>
      </template>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.cards { display: flex; align-items: center; justify-content: center; gap: clamp(14px, 5vw, 32px); }
.turned { --w: clamp(72px, min(27vw, 19svh), 150px); }
.hidden { visibility: hidden; }
.count { font-size: 15px; }
.who { font: 400 24px/1.1 $font-display; }
.yes { background: $blue; }
</style>
