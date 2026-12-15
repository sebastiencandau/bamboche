<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BuntingBar from '@/shared/BuntingBar.vue';
import { type Answer, pairsOf } from '../condorcet';
import { type Duel, loadDraft, saveDraft } from '../draft';
import type { Poll } from '../poll.service';

const DOUBLE_TAP_MS = 350;

const props = defineProps<{ poll: Poll; voter: number; sending: boolean; error: string }>();
const emit = defineEmits<{ submit: [ballot: string]; leave: [] }>();

const name = computed(() => props.poll.voters[props.voter]);

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

// Ordre des duels et côté de chaque choix tirés au sort, pour ne favoriser personne.
const draw = (): Duel[] =>
  shuffle(pairsOf(props.poll.choices.length).map(([first, second], slot) => ({
    slot,
    sides: shuffle<Duel['sides'][number]>([
      { answer: '1', choice: first },
      { answer: '2', choice: second },
    ]),
  })));

const draft = loadDraft(props.poll.id);
const duels = draft?.duels ?? draw();
const answers: Answer[] = draft?.answers ?? [];
const step = ref(draft?.step ?? 0);
const duel = computed(() => duels[step.value]);

let shownAt = 0;
watch(step, value => {
  shownAt = performance.now();
  saveDraft({ pollId: props.poll.id, voter: props.voter, duels, answers, step: value });
}, { immediate: true });

/** Ignore le second appui d'un double appui, qui tomberait sur l'écran suivant. */
function tap(action: () => void) {
  if (performance.now() - shownAt >= DOUBLE_TAP_MS) action();
}

const play = (answer: Answer) => tap(() => {
  answers[duel.value!.slot] = answer;
  step.value++;
});

const back = () => tap(() => (step.value ? step.value-- : emit('leave')));
const submit = () => tap(() => emit('submit', answers.join('')));
</script>

<template>
  <section>
    <BuntingBar :total="duels.length" :lit="step" label="Duels joués" />
    <h1>{{ poll.question }}</h1>

    <template v-if="duel">
      <p class="lead">{{ name }}, duel {{ step + 1 }} sur {{ duels.length }} : lequel préfères-tu ?</p>
      <div :key="step" class="ring">
        <button v-for="side in duel.sides" :key="side.choice" class="side" @click="play(side.answer)">
          {{ poll.choices[side.choice] }}
        </button>
        <span class="versus" aria-hidden="true">ou</span>
      </div>
    </template>
    <p v-else class="lead">{{ name }}, tous tes duels sont joués. On dépose ton bulletin ?</p>

    <div class="actions">
      <button class="btn-link" :disabled="sending" @click="back">{{ step ? 'Duel précédent' : 'Changer de nom' }}</button>
      <button v-if="duel" class="btn-link" @click="play('0')">Sans avis</button>
      <button v-else class="btn" :disabled="sending" @click="submit">Envoyer mon vote</button>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped lang="scss">
// Les deux affiches doivent tenir à l'écran sans défiler : titre plus discret qu'ailleurs.
h1 {
  margin-bottom: 6px;
  font-size: clamp(23px, min(6vw, 6svh), 44px);
}

.lead { margin-bottom: clamp(10px, 2.5svh, 24px); font-size: 17px; }

.actions { margin-top: 10px; }

.ring {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @include phone { grid-template-columns: 1fr; }
}

.side {
  min-height: clamp(130px, 40svh, 280px);
  padding: 16px 40px;
  border: 0;
  border-radius: $radius;
  color: $paper;
  font: 400 clamp(26px, 5vw, 40px)/1.12 $font-display;
  @include long-words;
  transition: transform 0.18s;

  &:nth-child(1) {
    background: $tomato;
    animation: from-left 0.28s ease-out;
    @include hover { transform: rotate(-1.5deg) scale(1.02); }
  }

  &:nth-child(2) {
    background: $blue;
    animation: from-right 0.28s ease-out;
    @include hover { transform: rotate(1.5deg) scale(1.02); }
  }

  @include phone { min-height: clamp(100px, 23svh, 190px); }
}

// Pastille en étoile entre les deux affiches
.versus {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  margin: auto;
  background: $sun;
  clip-path: polygon(50% 0, 61% 14%, 78% 7%, 81% 25%, 98% 29%, 91% 46%, 100% 61%, 85% 69%, 85% 88%, 67% 85%, 55% 100%, 43% 86%, 26% 94%, 22% 76%, 4% 73%, 11% 56%, 0 42%, 15% 33%, 14% 14%, 33% 16%);
  font: 400 23px/1 $font-display;
  pointer-events: none;
}

@keyframes from-left { from { transform: translateX(-40px) rotate(-5deg); opacity: 0; } }
@keyframes from-right { from { transform: translateX(40px) rotate(5deg); opacity: 0; } }
</style>
