<script setup lang="ts">
/**
 * La course en direct. Chaque téléphone l'anime seul à partir de l'heure commune. Mon cheval réagit tout de suite
 * à mes appuis, sur mon écran seulement ; quand l'hôte a fait la moyenne de l'écurie, tout glisse vers la vraie position.
 */
import confetti from 'canvas-confetti';
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { buzz } from '@/shared/buzz';
import { now } from '../../game.service';
import { nameIn } from '../../wording';
import HorseNumber from '../HorseNumber.vue';
import { STABLE } from '../horses';
import { ridersOf, trialEnd } from '../race';
import { createScene, type Runner } from '../scene';
import {
  finishLine, gainOf, gapAt, homeMs, isPhotoFinish, JUMP, jumpScore, packAt, SETTLE_MS, SPEED, SPRINT_MS, sprintScore, type Trial, USUAL_SPRINT,
} from '../track';
import type { PhaseEmits, PhaseProps } from './props';

const props = defineProps<PhaseProps>();
const emit = defineEmits<PhaseEmits>();

const WARNING_MS = 950; // la jauge de saut s'affiche une seconde avant la haie
const AIR_MS = 620;
const TRIP_MS = 1100;
const LOST_MS = 4500;
const CATCH_UP = 0.13; // vitesse maximale à laquelle un cheval se recale, pour qu'un retard réseau passe inaperçu
const PLACES = ['1er', '2e', '3e', '4e', '5e'];

const mine = computed(() => (props.me ? props.view.bets[props.me]?.horse : undefined));
const trials = computed(() => props.view.course.trials);
const trial = computed(() => (props.view.course.finishAt === undefined ? trials.value.at(-1) : undefined));
const elapsed = () => now() - props.view.startsAt;

/** Ce que j'ai fait à chaque épreuve, avant que l'hôte ne le confirme. */
const played = new Map<number, { taps: number; score?: number; at?: number; sent?: boolean }>();
const myPlay = ({ at }: Trial) => {
  if (!played.has(at)) played.set(at, { taps: 0 });
  return played.get(at)!;
};
// Après un rechargement, mon saut est déjà enregistré : on ne le rejoue pas.
watch(() => props.move, move => {
  if (move === undefined || !trial.value) return;
  const play = myPlay(trial.value);
  play.score ??= Number(move);
  play.sent = true;
});

// ── Ce qui s'affiche autour de la piste ──────────────────────────────────────

const hud = reactive({ mode: 'ready' as 'ready' | 'run' | 'sprint' | 'jump' | 'lost' | 'over', rank: 0, progress: 0, cursor: 0, gauge: 0, hedgeSoon: false, shout: '', say: '' });
let shoutUntil = 0;
const shout = (text: string, ms = 1000) => { hud.shout = text; shoutUntil = performance.now() + ms; };

const name = computed(() => nameIn(props.view));
const horseName = (horse: number) => STABLE[horse]!.name;

/** Les scores de mon écurie à l'épreuve qui vient d'être jugée. */
const recap = computed(() => {
  const last = trials.value.filter(item => item.scores).at(-1);
  if (!last || mine.value === undefined) return undefined;
  const label = (score: number | undefined) => {
    if (score === undefined) return 'absent';
    if (last.kind === 'sprint') return `${score} %`;
    return score === 100 ? 'saut parfait' : score ? 'ça passe' : 'dans la haie';
  };
  const text = ridersOf(props.view.bets, mine.value)
    .map(id => `${id === props.me ? 'Toi' : name.value(id)} : ${label(last.scores![id])}`).join(', ');
  return { text, until: last.appliedAt! + 3500 };
});
const showRecap = ref(false);

const command = computed(() => {
  if (hud.mode === 'lost') return props.hosting ? 'Réseau perdu' : 'On attend l\'hôte';
  if (hud.mode === 'ready') return mine.value === undefined ? 'Ça va partir' : 'Pouce prêt ?';
  if (hud.mode === 'jump') return 'SAUTE !';
  if (hud.mode === 'sprint') return 'TAPE !';
  if (mine.value === undefined) return horseName(leader.value);
  return PLACES[hud.rank]!;
});
const detail = computed(() => {
  if (hud.mode === 'lost') return `${props.hosting ? 'C\'est ton téléphone qui mène la course' : 'Il a perdu le réseau'}. Ça reprend dès son retour.`;
  if (hud.mode === 'jump') return 'Quand le curseur est dans le rouge';
  if (hud.mode === 'sprint') return 'Le plus vite possible';
  if (mine.value === undefined) return hud.mode === 'ready' ? 'Tu regardes cette course' : 'en tête';
  if (showRecap.value) return recap.value!.text;
  return hud.mode === 'ready' ? `Tu es sur ${horseName(mine.value)}` : hud.hedgeSoon ? 'Haie en vue…' : horseName(mine.value);
});
const leader = ref(0);

// ── Appuis ───────────────────────────────────────────────────────────────────

let myX = 0;
function press() {
  if (!trial.value || mine.value === undefined) return;
  const play = myPlay(trial.value);
  if (hud.mode === 'jump' && play.score === undefined) {
    const late = (myX - packAt(props.view.course, trial.value.at)) / SPEED;
    play.score = jumpScore(late);
    play.at = performance.now();
    play.sent = true;
    emit('play', String(play.score));
    shout(play.score === 100 ? 'PARFAIT !' : play.score ? 'ÇA PASSE' : late < 0 ? 'TROP TÔT' : 'TROP TARD');
    buzz(play.score ? 30 : [90, 50, 90]);
  } else if (hud.mode === 'sprint') {
    play.taps++;
    hud.gauge = Math.min(1, hud.gauge + 1 / 4.6);
    buzz(8);
  }
}
function key(event: KeyboardEvent) {
  if (event.code !== 'Space' && event.code !== 'Enter') return;
  event.preventDefault();
  if (!event.repeat) press();
}

// ── Animation ────────────────────────────────────────────────────────────────

const smooth = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };

/** Avance que je me donne sur mon écran, le temps que l'hôte confirme : elle s'efface quand la vraie apparaît. */
function hunch(time: number) {
  return trials.value.reduce((sum, item) => {
    const play = played.get(item.at);
    if (!play) return sum;
    const fade = item.appliedAt === undefined ? 1 : 1 - smooth((time - item.appliedAt) / SETTLE_MS);
    if (!fade) return sum;
    if (item.kind === 'sprint') {
      const progress = Math.max(0, Math.min(1, (time - item.at) / SPRINT_MS));
      return sum + fade * gainOf('sprint', sprintScore(play.taps) + USUAL_SPRINT * (1 - progress));
    }
    return play.score === undefined ? sum : sum + fade * smooth((performance.now() - (play.at ?? 0)) / 1200) * gainOf('hedge', play.score);
  }, 0);
}

const shown: number[] = []; // écarts affichés
const takeoffs = new Map<string, number>(); // début de chaque saut

function place(time: number, ms: number): Runner[] {
  const { course } = props.view;
  const clock = performance.now();
  return course.gaps.map((knots, horse) => {
    const goal = gapAt(knots, time) + (horse === mine.value ? hunch(time) : 0);
    const before = shown[horse];
    // Premier affichage ou retour de veille : on se cale d'un coup, il n'y a rien à lisser.
    const gap = before === undefined || ms > 1000 ? goal : before + Math.max(-CATCH_UP * ms, Math.min(CATCH_UP * ms, goal - before));
    shown[horse] = gap;
    const x = packAt(course, time) + gap;

    const runner: Runner = { x, jump: 0, tripping: false, boosted: false };
    for (const item of trials.value) {
      const play = horse === mine.value ? played.get(item.at) : undefined;
      const since = item.appliedAt === undefined ? -1 : time - item.appliedAt;
      const score = item.horses?.[horse];
      if (item.kind === 'sprint') {
        if (time >= item.at && time < item.at + SPRINT_MS) runner.boosted ||= !play || hud.gauge > 0.45;
        if (since >= 0 && since < 1500 && score! >= 75) runner.boosted = true;
        continue;
      }
      const spot = packAt(course, item.at);
      const id = `${item.at}:${horse}`;
      const gone = play?.at !== undefined || x >= spot;
      if (gone && !takeoffs.has(id) && (horse !== mine.value || play?.score !== undefined) && x - spot < 140) takeoffs.set(id, clock);
      const air = (clock - (takeoffs.get(id) ?? -1e9)) / AIR_MS;
      if (air < 1) runner.jump = Math.max(0.001, air);
      const own = play?.at === undefined ? 1e9 : clock - play.at;
      if (play ? play.score === 0 && own < TRIP_MS : score! <= 25 && since >= 0 && since < TRIP_MS) runner.tripping = true;
      if (play?.score === 100 && own < 1200) runner.boosted = true;
    }
    return runner;
  });
}

const LINES = [
  (first: string) => `${first} mène toujours la danse.`,
  (_: string, last: string) => `${last} ferme la marche, courage.`,
  (_: string, last: string) => `${last} semble chercher les toilettes.`,
  (first: string) => `Ça galope sec derrière ${first}.`,
];
let sayUntil = 0;
const say = (text: string, ms = 2400) => { hud.say = text; sayUntil = performance.now() + ms; };

let arrived = false;
let announced: number | undefined; // épreuve déjà annoncée
function narrate(time: number, runners: Runner[]) {
  const clock = performance.now();
  const { course } = props.view;
  const order = runners.map((_, horse) => horse).sort((a, b) => runners[b]!.x - runners[a]!.x);
  if (mine.value !== undefined) hud.rank = order.indexOf(mine.value);
  const [first, last] = [order[0]!, order.at(-1)!];
  if (clock > shoutUntil) hud.shout = '';

  if (time < 0) {
    const left = Math.ceil(-time / 1000);
    hud.say = 'Les chevaux sont sous les ordres…';
    if (left <= 3 && hud.shout !== String(left)) { shout(String(left), 1100); buzz(20); }
  } else if (time < 400 && hud.shout !== 'PARTEZ !') {
    shout('PARTEZ !');
    say('Et c\'est parti !');
  }

  const current = trial.value;
  if (current?.kind === 'sprint' && time >= current.at && time < trialEnd(current) && announced !== current.at) {
    announced = current.at;
    shout('SPRINT !');
    say('C\'est le sprint, réveillez vos pouces !');
    buzz([60, 40, 60]);
  }

  const line = finishLine(course);
  if (line !== undefined) {
    if (time > course.finishAt! && isPhotoFinish(course) && announced !== -1) { announced = -1; shout('PHOTO !', 1600); }
    if (!arrived && runners[first]!.x >= line) {
      arrived = true;
      shout(first === mine.value ? 'GAGNÉ !' : 'ARRIVÉE !', 2200);
      say(`${horseName(first)} l'emporte !`, 9000);
      if (first === mine.value) {
        buzz(120);
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.35 }, disableForReducedMotion: true, colors: ['#dd3226', '#2346d6', '#ffb3d1', '#fffdf8'] });
      }
    }
  }
  if (time > 400 && !arrived && clock > sayUntil) {
    const close = runners[first]!.x - runners[order[1]!]!.x < 22;
    if (first !== leader.value) say(`${horseName(first)} prend la tête !`);
    else if (close) say(`${horseName(first)} et ${horseName(order[1]!)} au coude à coude !`);
    else say(LINES[Math.floor(time / 2400) % LINES.length]!(horseName(first), horseName(last)));
  }
  leader.value = first;
}

/** Choisit l'écran du pouce, et conclut les épreuves que je n'ai pas jouées. */
function judge(time: number) {
  const current = trial.value;
  const { course } = props.view;
  const doneBy = current ? trialEnd(current) : course.finishAt! + homeMs(course);
  const from = trials.value.filter(item => item.appliedAt !== undefined).at(-1)?.appliedAt ?? 0;
  const past = trials.value.filter(item => item.scores).length;
  hud.progress = Math.max(0, (past + Math.min(1, Math.max(0, (time - from) / (doneBy - from)))) / 5);
  showRecap.value = !!recap.value && time < recap.value.until;
  hud.hedgeSoon = false;
  hud.mode = time < 0 ? 'ready' : time > doneBy + LOST_MS ? 'lost' : 'run';
  if (!current || mine.value === undefined || time < 0) return;

  const play = myPlay(current);
  if (current.kind === 'sprint') {
    if (time >= current.at && time < current.at + SPRINT_MS) hud.mode = 'sprint';
    // Un téléphone réveillé trop tard n'envoie rien : son score compterait pour l'épreuve suivante.
    else if (time >= current.at + SPRINT_MS && play.taps && !play.sent && time < current.at + SPRINT_MS + 1500) {
      play.sent = true;
      emit('play', String(sprintScore(play.taps)));
    }
    return;
  }
  const left = (packAt(course, current.at) - myX) / SPEED;
  hud.hedgeSoon = left < 3500 && left > 0;
  if (play.score !== undefined || time > doneBy + 500) return;
  if (left < -JUMP.fine) {
    play.score = 0;
    play.at = performance.now();
    shout('TROP TARD');
    buzz([90, 50, 90]);
  } else if (left < WARNING_MS) {
    hud.mode = 'jump';
    hud.cursor = Math.max(0, Math.min(100, 70 - left / 10)); // une seconde sur toute la jauge, la haie à 70 %
  }
}

const canvas = ref<HTMLCanvasElement>();
let frame = 0;
onMounted(() => {
  const draw = createScene(canvas.value!.getContext('2d')!);
  let last = performance.now();
  const loop = (clock: number) => {
    const ms = Math.max(0, clock - last);
    last = clock;
    const time = elapsed();
    hud.gauge *= Math.exp(-ms * 0.0016);
    const runners = place(time, ms);
    if (mine.value !== undefined) myX = runners[mine.value]!.x;
    judge(time);
    narrate(time, runners);
    draw({
      runners,
      mine: mine.value,
      lively: time > 0,
      finish: finishLine(props.view.course),
      hedges: trials.value.filter(item => item.kind === 'hedge').map(item => ({
        x: packAt(props.view.course, item.at),
        open: item === trial.value && played.get(item.at)?.score === undefined,
        down: runners.flatMap((_, horse) => {
          const score = horse === mine.value ? played.get(item.at)?.score : item.horses?.[horse];
          return score !== undefined && score <= 25 ? [horse] : [];
        }),
      })),
    }, Math.min(0.05, ms / 1000));
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
});
onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
  <div class="race">
    <div class="progress" aria-hidden="true">
      <i v-for="n in 5" :key="n" :style="{ left: `${n * 20}%` }" />
      <HorseNumber class="spot" :horse="mine ?? leader" :style="{ left: `${hud.progress * 100}%` }" />
    </div>
    <p class="say" role="status">{{ hud.say }}</p>
    <div class="track">
      <canvas ref="canvas" aria-label="La course" />
      <p v-if="hud.shout" :key="hud.shout" class="shout">{{ hud.shout }}</p>
    </div>
    <component
      :is="mine === undefined ? 'div' : 'button'" class="pad" :class="hud.mode"
      @pointerdown.prevent="press" @keydown="key" @contextmenu.prevent
    >
      <span v-if="hud.mode === 'sprint'" class="gauge" :style="{ transform: `scaleY(${hud.gauge})` }" />
      <span v-if="hud.mode === 'jump'" class="aim"><i :style="{ left: `${hud.cursor}%` }" /></span>
      <span class="command">{{ command }}<small>{{ detail }}</small></span>
    </component>
  </div>
</template>

<style scoped lang="scss">
// Un pouce qui tape vite déborde sur les commandes de l'hôte, juste en dessous.
:global(.table:has(.pad.sprint, .pad.jump) > .host) { opacity: 0.4; pointer-events: none; }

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

.pad {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 100%;
  height: clamp(128px, 25svh, 200px);
  padding: 30px 14px 10px;
  overflow: hidden;
  border: 0;
  background: $ink;
  color: $paper;
  text-align: center;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;

  &.sprint { background: $tomato-dark; }
  &.jump { background: $blue; }
  &.sprint:active .command { transform: scale(0.94); }
}

.command {
  position: relative;
  font: 400 clamp(28px, 9vw, 44px)/1.05 $font-display;

  small { display: block; margin-top: 6px; font: 600 16px/1.3 $font-body; @include long-words; }
}

.gauge { position: absolute; inset: 0; background: $tomato; transform-origin: bottom; }

.aim {
  position: absolute;
  inset: 14px 5% auto;
  height: 20px;
  border-radius: 9px;
  background:
    linear-gradient(90deg, transparent 61%, $tomato 61% 79%, transparent 79%),
    linear-gradient(90deg, $paper 48%, $sun 48% 92%, $paper 92%);

  i { position: absolute; top: -6px; width: 8px; height: 32px; margin-left: -4px; border: 0; border-radius: 9px; outline: 3px solid $paper; background: $ink; }
}
</style>
