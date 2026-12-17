<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import BuntingBar from '@/shared/BuntingBar.vue';
import DuelRing from './DuelRing.vue';
import { useTapGuard } from '@/shared/useTapGuard';
import { type Answer, pairsOf } from '../condorcet';
import { type Duel, loadDraft, saveDraft } from '../draft';
import type { Poll } from '../poll.service';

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

const { tap, reset } = useTapGuard();
watch(step, value => {
  reset();
  saveDraft(props.poll.id, { voter: props.voter, duels, answers, step: value });
}, { immediate: true });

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
      <DuelRing :key="step" :sides="duel.sides.map(side => poll.choices[side.choice]!)" @pick="index => play(duel!.sides[index]!.answer)" />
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
</style>
