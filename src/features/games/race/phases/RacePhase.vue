<script setup lang="ts">
/**
 * La course en direct. Chaque téléphone l'anime seul à partir de l'heure commune. Le sprint cache la piste, et les
 * chevaux n'avancent ou ne reculent qu'une fois revenus à l'écran : on voit toujours l'effet de ce qu'on vient de faire.
 */
import confetti from 'canvas-confetti';
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { buzz } from '@/shared/buzz';
import { now } from '../../game.service';
import HorseNumber from '../HorseNumber.vue';
import { STABLE } from '../horses';
import { createScene, type Runner } from '../scene';
import SprintScreen from '../SprintScreen.vue';
import { BACK_MS, finishLine, gapAt, homeMs, isPhotoFinish, packAt, READY_MS, SETTLE_MS, SPRINT_MS } from '../track';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const LOST_MS = 4500;
const CATCH_UP = 0.13; // vitesse maximale à laquelle un cheval se recale, pour qu'un retard réseau passe inaperçu
const PLACES = ['1er', '2e', '3e', '4e', '5e'];
const LABELS_MS = 4500;

const mine = computed(() => (props.me ? props.view.bets[props.me]?.horse : undefined));
const sprints = computed(() => props.view.course.sprints);
const judged = computed(() => sprints.value.filter(sprint => sprint.horses).at(-1));

const hud = reactive({ time: now() - props.view.startsAt, lost: false, rank: 0, leader: 0, progress: 0, shout: '', say: '' });
let shoutUntil = 0;
let sayUntil = 0;
const shout = (text: string, ms = 1000) => { hud.shout = text; shoutUntil = performance.now() + ms; };
const say = (text: string, ms = 2400) => { hud.say = text; sayUntil = performance.now() + ms; };
const horseName = (horse: number) => STABLE[horse]!.name;

/** Le sprint en cours, de son annonce jusqu'au retour sur la piste. */
const sprint = computed(() => sprints.value.find(({ at, appliedAt }) =>
  hud.time >= at - READY_MS && (appliedAt === undefined || hud.time < appliedAt - BACK_MS)));
/** Pendant que les chevaux avancent ou reculent, chacun porte son score : on comprend pourquoi. */
const explaining = computed(() => !!judged.value && hud.time > judged.value.appliedAt! - BACK_MS && hud.time < judged.value.appliedAt! + LABELS_MS);

const title = computed(() => {
  if (hud.lost) return props.hosting ? 'Réseau perdu' : 'On attend l\'hôte';
  if (mine.value === undefined) return horseName(hud.leader);
  return hud.time < 0 ? 'Pouces prêts ?' : PLACES[hud.rank]!;
});
const detail = computed(() => {
  if (hud.lost) return `${props.hosting ? 'C\'est ton téléphone qui mène la course' : 'Il a perdu le réseau'}. Ça reprend dès son retour.`;
  if (mine.value === undefined) return hud.time < 0 ? 'Tu regardes cette course' : 'en tête';
  if (!explaining.value) return hud.time < 0 ? `Tu es sur ${horseName(mine.value)}` : horseName(mine.value);
  const { horses } = judged.value!;
  const usual = Math.round(horses!.reduce((sum, score) => sum + score, 0) / horses!.length);
  return `${horses![mine.value]} % au sprint, le peloton à ${usual} %`;
});

const shown: number[] = []; // écarts affichés
function place(time: number, ms: number): Runner[] {
  const { course } = props.view;
  const scores = explaining.value ? judged.value!.horses! : undefined;
  const usual = scores && scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const surging = judged.value && time > judged.value.appliedAt! && time < judged.value.appliedAt! + SETTLE_MS;
  return course.gaps.map((knots, horse) => {
    const goal = gapAt(knots, time);
    const before = shown[horse];
    // Premier affichage ou retour de veille : on se cale d'un coup, il n'y a rien à lisser.
    const gap = before === undefined || ms > 1000 ? goal : before + Math.max(-CATCH_UP * ms, Math.min(CATCH_UP * ms, goal - before));
    shown[horse] = gap;
    return {
      x: packAt(course, time) + gap,
      boosted: !!surging && !!scores && scores[horse]! > usual!,
      label: scores && `${scores[horse]} %`,
    };
  });
}

const LINES = [
  (first: string) => `${first} mène toujours la danse.`,
  (_: string, last: string) => `${last} ferme la marche, courage.`,
  (_: string, last: string) => `${last} semble chercher les toilettes.`,
  (first: string) => `Ça galope sec derrière ${first}.`,
];

const told = new Set<string>();
/** Vrai la première fois seulement : chaque moment de la course ne s'annonce qu'une fois. */
const once = (moment: string) => !told.has(moment) && !!told.add(moment);

function narrate(time: number, runners: Runner[]) {
  const clock = performance.now();
  const { course } = props.view;
  const order = runners.map((_, horse) => horse).sort((a, b) => runners[b]!.x - runners[a]!.x);
  const [first, second, last] = [order[0]!, order[1]!, order.at(-1)!];
  if (mine.value !== undefined) hud.rank = order.indexOf(mine.value);
  if (clock > shoutUntil) hud.shout = '';

  if (time < 0) {
    const left = Math.ceil(-time / 1000);
    hud.say = 'Les chevaux sont sous les ordres…';
    if (left <= 3 && once(`départ ${left}`)) { shout(String(left), 1100); buzz(20); }
  } else if (time < 400 && once('départ')) {
    shout('PARTEZ !');
    say('Et c\'est parti !');
  }

  // Seuls ceux qui regardent voient encore la piste à ce moment-là.
  if (sprint.value && mine.value === undefined && once(`sprint ${sprint.value.at}`)) {
    shout('SPRINT !', 2000);
    say('Les joueurs tapent comme des sourds…', 8000);
  }
  if (explaining.value && once(`résultat ${judged.value!.at}`)) {
    const { horses } = judged.value!;
    const top = Math.max(...horses!);
    say(`${horseName(horses!.indexOf(top))} signe le meilleur sprint : ${top} % !`, 4000);
  }

  const line = finishLine(course);
  if (line !== undefined) {
    if (time > course.finishAt! && isPhotoFinish(course) && once('photo')) shout('PHOTO !', 1600);
    if (runners[first]!.x >= line && once('arrivée')) {
      shout(first === mine.value ? 'GAGNÉ !' : 'ARRIVÉE !', 2200);
      say(`${horseName(first)} l'emporte !`, 9000);
      if (first === mine.value) {
        buzz(120);
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.35 }, disableForReducedMotion: true, colors: ['#dd3226', '#2346d6', '#ffb3d1', '#fffdf8'] });
      }
    }
  }
  if (time > 400 && clock > sayUntil) {
    if (first !== hud.leader) say(`${horseName(first)} prend la tête !`);
    else if (runners[first]!.x - runners[second]!.x < 22) say(`${horseName(first)} et ${horseName(second)} au coude à coude !`);
    else say(LINES[Math.floor(time / 2400) % LINES.length]!(horseName(first), horseName(last)));
  }
  hud.leader = first;
}

function follow(time: number) {
  const { course } = props.view;
  const from = judged.value?.appliedAt ?? 0;
  const past = sprints.value.filter(({ horses }) => horses).length;
  const until = course.finishAt === undefined ? sprints.value.at(-1)!.at + SPRINT_MS : course.finishAt + homeMs(course);
  hud.time = time;
  hud.lost = time > until + LOST_MS;
  hud.progress = (past + Math.min(1, Math.max(0, (time - from) / (until - from)))) / 4;
}

const canvas = ref<HTMLCanvasElement>();
let frame = 0;
onMounted(() => {
  const draw = createScene(canvas.value!.getContext('2d')!);
  let last = performance.now();
  const loop = (clock: number) => {
    const ms = Math.max(0, clock - last);
    last = clock;
    const time = now() - props.view.startsAt;
    follow(time);
    const runners = place(time, ms);
    narrate(time, runners);
    // Inutile de dessiner une piste que le sprint recouvre.
    if (!sprint.value || mine.value === undefined) {
      draw({ runners, mine: mine.value, lively: time > 0, finish: finishLine(props.view.course) }, Math.min(0.05, ms / 1000));
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
});
onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
  <div class="race">
    <div class="progress" aria-hidden="true">
      <i v-for="n in 4" :key="n" :style="{ left: `${n * 25}%` }" />
      <HorseNumber class="spot" :horse="mine ?? hud.leader" :style="{ left: `${hud.progress * 100}%` }" />
    </div>
    <p class="say" role="status">{{ hud.say }}</p>
    <div class="track">
      <canvas ref="canvas" aria-label="La course" />
      <p v-if="hud.shout" :key="hud.shout" class="shout">{{ hud.shout }}</p>
    </div>
    <p class="place">{{ title }}<small>{{ detail }}</small></p>
    <SprintScreen
      v-if="sprint && me && mine !== undefined" :key="sprint.at" :view="view" :me="me" :move="move"
      :sprint="sprint" :time="hud.time" :lost="hud.lost" :hosting="hosting" @score="score => emit('play', String(score))"
    />
  </div>
</template>

<style scoped lang="scss">
.race {
  display: flex;
  flex: 1;
  flex-direction: column;
  margin-top: -14px;

  // Sur téléphone, la piste va d'un bord à l'autre.
  @include phone { margin-inline: -$gutter; }
}

.progress {
  position: relative;
  flex: none;
  height: 40px;
  margin: 4px 24px 0;

  &::before { content: ''; position: absolute; inset: 18px 0 auto; height: 4px; border-radius: 9px; background: $ink; }
  i { position: absolute; top: 10px; width: 4px; height: 20px; margin-left: -2px; border-radius: 9px; background: $ink; }
}

.spot { position: absolute; top: 5px; margin-left: -15px; border-radius: 99px; }

.say {
  display: grid;
  flex: none;
  place-items: center;
  height: 48px;
  margin: 0;
  padding: 0 $gutter 6px;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  text-wrap: balance;
}

.track { position: relative; flex: 1; min-height: 230px; }
canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }

.shout {
  position: absolute;
  inset: 6% 0 auto;
  margin: 0;
  color: $paper;
  font: 400 clamp(40px, 13vw, 78px)/1.05 $font-display;
  text-align: center;
  -webkit-text-stroke: 10px $ink;
  paint-order: stroke fill;
  pointer-events: none;
  animation: pop 0.35s;
}

@keyframes pop {
  from { transform: scale(0.4) rotate(-9deg); }
  60% { transform: scale(1.15) rotate(3deg); }
}

.place {
  flex: none;
  margin: 0;
  padding: 16px $gutter;
  background: $ink;
  color: $paper;
  font: 400 clamp(28px, 9vw, 44px)/1.05 $font-display;
  text-align: center;

  small { display: block; margin-top: 4px; font: 600 16px/1.3 $font-body; @include long-words; }
}
</style>
