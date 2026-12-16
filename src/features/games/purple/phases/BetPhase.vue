<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayerBadges from '../../components/PlayerBadges.vue';
import { nameIn, scoreOf } from '../../wording';
import CardPile from '../CardPile.vue';
import { guessesFor } from '../purple';
import { GUESSES, reminder } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view));
const mine = computed(() => props.view.current === props.me);
const guesses = computed(() => guessesFor(props.view.settings.mode, props.view.pile));
const missing = computed(() => Math.max(0, props.view.settings.goal - props.view.laid));
const status = computed(() => `Tour ${Math.min(props.view.settings.rounds, props.view.turns[props.view.current]! + 1)} sur ${props.view.settings.rounds}`);

const picking = ref(false);
const { tap, reset } = useTapGuard();
const say = (move: string) => tap(() => emit('play', move));
const open = (value: boolean) => tap(() => { picking.value = value; reset(); });

const heirs = computed(() => props.view.players.filter(player => props.view.next.includes(player.id)));
const turnsLeft = (id: string) => {
  const left = props.view.settings.rounds - props.view.turns[id]!;
  return `${left} tour${left > 1 ? 's' : ''}`;
};

// Nouveau tour : le joueur doit lever la tête de son verre.
onMounted(() => { if (mine.value && !props.view.laid) buzz([60, 40, 60]); });
</script>

<template>
  <GameScreen :status="status" :score="scoreOf(view, me)">
    <h2>{{ mine ? 'À toi' : `Au tour de ${name(view.current)}` }}</h2>
    <CardPile :pile="view.pile" />
    <p v-if="missing">Encore <strong>{{ missing }}</strong> carte{{ missing > 1 ? 's' : '' }} à poser pour pouvoir passer.</p>
    <p v-else-if="!mine">Passage possible, ou faire grossir le tas.</p>
    <p v-if="!mine" class="big">{{ name(view.current) }} hésite… Mets la pression.</p>

    <template v-if="mine" #controls>
      <template v-if="picking">
        <p class="who">À qui tu laisses {{ view.pile.length }} carte{{ view.pile.length > 1 ? 's' : '' }} ?</p>
        <PlayerBadges :players="heirs" :selected="[]" :detail="turnsLeft" @pick="id => say(`pass:${id}`)" />
        <button class="btn-link" @click="open(false)">Finalement, je continue</button>
      </template>
      <template v-else>
        <button v-if="!missing" class="btn" :disabled="!!move" @click="view.settings.next === 'pick' && heirs.length > 1 ? open(true) : say('pass')">
          {{ view.next.length ? 'Je passe la main' : 'Je termine la partie' }}
        </button>
        <div class="guesses">
          <button
            v-for="{ guess, possible } in guesses" :key="guess" class="btn giant" :class="guess"
            :disabled="!possible || !!move" @click="say(guess)"
          >
            {{ GUESSES[guess] }}<small>{{ reminder(guess, view.pile) }}</small>
          </button>
        </div>
      </template>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.who { font: 400 24px/1.1 $font-display; }

.guesses {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;

  .giant { min-height: clamp(58px, 11svh, 92px); padding: 8px 4px; font-size: 22px; cursor: pointer; }
  small { margin-top: 2px; font-size: 13px; }

  .red, .black, .purple { grid-column: span 2; }
  .plus, .minus, .inter, .exter { grid-column: span 3; min-height: clamp(52px, 9svh, 76px); background: $blue; }
  .inter, .exter { background: $paper; color: $ink; }
  .red { background: $tomato; }
  .black { background: $ink; }
  .purple { background: $purple; }

  :disabled { opacity: 0.4; cursor: not-allowed; }
}
</style>
