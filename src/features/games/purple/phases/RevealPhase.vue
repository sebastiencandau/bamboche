<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { useTapGuard } from '@/shared/useTapGuard';
import GameScreen from '../../components/GameScreen.vue';
import PlayingCard from '../../components/PlayingCard.vue';
import { nameIn, penalty, scoreOf } from '../../wording';
import { GUESSES, reminder } from '../wording';
import type { PhaseEmits, PhaseProps } from './props';

const SUSPENSE_MS = 900;
const SECOND_MS = 1100;

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const name = computed(() => nameIn(props.view)(props.view.current));
const mine = computed(() => props.view.current === props.me);
const unit = computed(() => props.view.settings.unit);
const compared = computed(() => ['plus', 'minus', 'inter', 'exter'].includes(props.view.guess!));

// Tant que la dernière carte n'est pas retournée, rien ne doit trahir le résultat.
const turned = ref(0);
const over = ref(false);
onMounted(() => {
  props.view.drawn.forEach((_, i) => setTimeout(() => { turned.value = i + 1; buzz(40); }, SUSPENSE_MS + i * SECOND_MS));
  setTimeout(() => {
    over.value = true;
    if (props.view.won) return;
    emit('tone', 'hit');
    if (mine.value) buzz([80, 50, 200]);
  }, SUSPENSE_MS + (props.view.drawn.length - 1) * SECOND_MS + 450);
});

const capped = computed(() => !props.view.won && props.view.settings.cap > 0 && props.view.fine === props.view.settings.cap);
const { tap } = useTapGuard();
</script>

<template>
  <GameScreen :status="mine ? 'Ton annonce' : `Annonce de ${name}`">
    <h2 class="guess">{{ mine ? 'Tu dis' : `${name} dit` }} {{ GUESSES[view.guess!] }}</h2>
    <p v-if="compared" class="big">{{ reminder(view.guess!, view.basis) }}</p>
    <div class="drawn">
      <PlayingCard v-for="(card, i) in view.drawn" :key="i" :card="card" :up="turned > i" />
    </div>
    <div class="result" :class="{ hidden: !over }" aria-live="polite">
      <template v-if="over && view.won">
        <p class="word">Passé !</p>
        <p class="big">{{ view.pile.length }} carte{{ view.pile.length > 1 ? 's' : '' }} au tas</p>
      </template>
      <template v-else-if="over">
        <p class="word">{{ penalty(view.fine, unit) }}</p>
        <p class="big">{{ mine ? 'Raté, c\'est pour toi.' : `Raté, c'est pour ${name}.` }}<template v-if="capped"> Plafond atteint.</template></p>
      </template>
    </div>

    <template #controls>
      <button v-if="mine && !view.won" class="btn" :class="{ hidden: !over }" :disabled="!!move" @click="tap(() => emit('play', 'go'))">
        {{ unit === 'sip' ? 'C\'est bu, je recommence' : 'C\'est noté, je recommence' }}
      </button>
      <p v-else-if="!view.won" :class="{ hidden: !over }">On attend que {{ name }} ait {{ unit === 'sip' ? 'bu' : 'encaissé' }}.</p>
    </template>
  </GameScreen>
</template>

<style scoped lang="scss">
.guess { font-size: clamp(32px, 10vw, 60px) !important; }
.drawn { --w: clamp(92px, min(32vw, 24svh), 190px); display: flex; justify-content: center; gap: 14px; }
.result { display: grid; gap: 4px; min-height: 92px; }
.word { color: $sun; font: 400 clamp(36px, 12vw, 64px)/1.05 $font-display; }
.hidden { visibility: hidden; }
</style>
