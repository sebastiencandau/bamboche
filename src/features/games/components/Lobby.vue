<script setup lang="ts">
import { computed, ref } from 'vue';
import ShareLink from '@/shared/ShareLink.vue';
import { useAction } from '@/shared/useAction';
import { joinTable, leaveTable, removePlayer, type Table } from '../game.service';
import { MAX_PLAYERS, type Player } from '../pyramid/pyramid';
import HostLobby from './HostLobby.vue';

const props = defineProps<{ table: Table; players: Player[]; me: string; hosting: boolean }>();

const NAME_KEY = 'bamboche.name';
function remembered() {
  try { return localStorage.getItem(NAME_KEY) ?? ''; } catch { return ''; }
}

const { busy, message, run } = useAction();
const name = ref(remembered());
const seated = computed(() => props.players.some(player => player.id === props.me));
const full = computed(() => props.players.length >= MAX_PLAYERS);
const sips = computed(() => props.table.settings.unit === 'sip');

async function join() {
  const wanted = name.value.trim();
  // Le prénom sert à viser quelqu'un : deux joueurs ne peuvent pas porter le même.
  if (props.players.some(player => player.name.localeCompare(wanted, 'fr', { sensitivity: 'accent' }) === 0)) {
    message.value = `Il y a déjà ${wanted} à table. Ajoute une initiale.`;
    return;
  }
  if (!await run(() => joinTable(props.table.id, wanted), 'Impossible de rejoindre. Recharge la page et réessaie.')) return;
  try { localStorage.setItem(NAME_KEY, wanted); } catch { /* prénom à retaper la prochaine fois */ }
}

const leave = () => run(() => leaveTable(props.table.id), 'Impossible de quitter la table. Réessaie.');
const kick = (player: Player) => run(() => removePlayer(props.table.id, player.id), 'Impossible de le retirer. Réessaie.');
</script>

<template>
  <h1>La Pyramide</h1>
  <p v-if="seated && !hosting" class="lead">Tu es à table. La partie démarre dès que l'hôte la lance.</p>
  <p v-else-if="!seated" class="lead">Entre ton prénom pour jouer, ou laisse cette page ouverte pour regarder.</p>

  <form v-if="!seated" class="card join" @submit.prevent="join">
    <label class="field">
      Ton prénom
      <input v-model="name" maxlength="20" autocomplete="given-name" required />
    </label>
    <button class="btn" :disabled="busy || full || !name.trim()">{{ full ? 'La table est pleine' : 'Je joue' }}</button>
  </form>
  <p v-if="message" class="error" role="alert">{{ message }}</p>

  <section class="seats">
    <h2>{{ players.length ? `${players.length} à table` : 'Personne à table' }}</h2>
    <TransitionGroup name="seat" tag="ul">
      <li v-for="player in players" :key="player.id" :class="{ me: player.id === me }">
        {{ player.name }}
        <button v-if="player.id === me" class="out" :disabled="busy" @click="leave">Quitter</button>
        <button v-else-if="hosting" class="out" :disabled="busy" :aria-label="`Retirer ${player.name}`" @click="kick(player)">Retirer</button>
      </li>
    </TransitionGroup>
  </section>

  <HostLobby v-if="hosting" :table="table" :players="players" />
  <ShareLink :to="{ name: 'table', params: { id: table.id } }" title="La Pyramide, rejoins la table" qr />

  <details class="rules" :open="!hosting">
    <summary>Les règles</summary>
    <ol>
      <li><strong>Retiens tes 4 cartes</strong>, dans l'ordre. Elles se cachent au bout de 10 secondes.</li>
      <li>Une carte de la pyramide se retourne. <strong>Tu as 20 secondes</strong> pour dire que tu as la même et viser quelqu'un, ou passer. Tu as le droit de mentir.</li>
      <li><strong>Bim !</strong> La personne visée accepte, ou crie menteur. Aucun chrono : on débat.</li>
      <li>Si on t'accuse, montre la bonne carte de mémoire. <strong>Celui qui a tort prend le double.</strong></li>
      <li>Plus on monte, plus ça vaut cher. À la fin, chacun récite sa main : {{ sips ? '2 gorgées' : '2 points' }} par erreur.</li>
    </ol>
    <p v-if="sips">Chacun boit ce qu'il veut, l'eau compte aussi.</p>
  </details>
</template>

<style scoped lang="scss">
.join { margin-bottom: 8px; }

.seats {
  margin: 24px 0 20px;

  ul { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 0 16px;
    border-radius: 99px;
    background: $paper;
    font-weight: 700;
    @include long-words;

    &.me { background: $ink; color: $paper; }
  }
}

.out { min-height: 44px; padding: 0; border: 0; background: none; font-size: 15px; font-weight: 500; text-decoration: underline; text-underline-offset: 3px; }

.seat-enter-active { transition: transform 0.3s, opacity 0.3s; }
.seat-enter-from { transform: scale(0.5) rotate(-8deg); opacity: 0; }

.rules {
  margin-top: 24px;

  summary { padding: 10px 0; font-weight: 700; cursor: pointer; }
  ol { margin: 0 0 12px; padding-left: 22px; }
  li { margin-bottom: 8px; }
}
</style>
