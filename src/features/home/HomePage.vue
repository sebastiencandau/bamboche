<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { account } from '@/features/account/account';
import AuthForm from '@/features/account/AuthForm.vue';
import GameCards from '@/features/games/components/GameCards.vue';
import RaceTeaser from '@/features/games/race/RaceTeaser.vue';
import PartyTiles from '@/features/party/components/PartyTiles.vue';
import BuntingBar from '@/shared/BuntingBar.vue';
import DuelTeaser from './DuelTeaser.vue';
import { exampleTiles } from './example';

const router = useRouter();
// Connecté, on n'a plus besoin de la visite : direct à ses fêtes.
watch(account, value => { if (value) router.replace({ name: 'my-parties' }); }, { immediate: true });

const tiles = exampleTiles();
const creating = ref(true); // ici on s'adresse à qui découvre l'app ; ailleurs, la connexion s'affiche d'abord
const form = useTemplateRef('form');

async function open(signup: boolean) {
  creating.value = signup;
  await nextTick();
  form.value!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  form.value!.querySelector('input')!.focus({ preventScroll: true });
}
</script>

<template>
  <div v-if="account === null" class="home">
    <section class="hero">
      <BuntingBar :total="9" :lit="9" />
      <h1>La fête, sans la prise de tête</h1>
      <p class="lead">
        Organise une grosse fête toi-même : le lieu, les invités, le repas, les courses et le budget au même endroit.
        Fais voter tes potes, puis joue avec eux.
      </p>
      <div class="start">
        <button class="btn" @click="open(true)">Créer ma fête</button>
        <button class="btn-link" @click="open(false)">J'ai déjà un compte</button>
      </div>
      <p>Tu es invité ? Pas besoin de compte : ouvre le lien qu'on t'a envoyé.</p>
    </section>

    <section>
      <h2>Ta fête, case par case</h2>
      <p class="lead">
        Commence avec juste un nom. Remplis le reste quand tu sais, dans l'ordre que tu veux : les cases s'allument, et
        l'app te dit toujours quoi faire ensuite.
      </p>
      <PartyTiles :tiles="tiles" />
      <p class="caption">Une fête d'exemple. Les quantités et le budget se calculent tout seuls.</p>
    </section>

    <section class="band votes">
      <h2>Pas d'accord ? Faites des duels</h2>
      <p class="lead">
        Envoie un lien, chacun choisit entre deux idées à la fois. L'app trouve celle qui met le plus de monde d'accord,
        pas celle qui crie le plus fort.
      </p>
      <DuelTeaser />
    </section>

    <section class="band games">
      <h2>Et une fois tout le monde là</h2>
      <p class="lead">Un QR code sur la table, et vos téléphones deviennent le jeu. Avec des gorgées ou des points, et l'eau compte aussi.</p>
      <RaceTeaser />
      <GameCards />
    </section>

    <section ref="form" class="join">
      <h2>On la fait, cette fête ?</h2>
      <AuthForm v-model:creating="creating" />
    </section>
  </div>
</template>

<style scoped lang="scss">
.home > section { padding: 0 0 56px; }
.home h2 { margin-bottom: 10px; }
.home > section > h2 { font-size: clamp(30px, 8vw, 46px); line-height: 1.08; text-wrap: balance; }
.hero h1 { font-size: clamp(42px, 13vw, 84px); line-height: 1; text-wrap: balance; }

.start { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; margin-bottom: 16px; }
.caption { margin: 12px 0 0; font-size: 15px; }

// Un aplat d'un bord à l'autre de l'écran, sans faire déborder la page.
.home > .band {
  margin-bottom: 56px;
  padding-top: 44px;
  clip-path: inset(0 -100vmax);

  &.votes { background: $pink; box-shadow: 0 0 0 100vmax $pink; margin-bottom: 0; }
  &.games { background: $ink; box-shadow: 0 0 0 100vmax $ink; color: $paper; }
}

.join { scroll-margin-top: 12px; }
</style>
