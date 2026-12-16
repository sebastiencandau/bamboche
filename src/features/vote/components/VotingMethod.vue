<template>
  <aside class="card">
    <h2>Pourquoi voter en duels ?</h2>
    <p>
      Avec un vote classique, on ne donne que son préféré. Deux bonnes idées qui se ressemblent se partagent les voix,
      et celle que la majorité aime le moins peut gagner.
    </p>
    <p>
      Ici, <strong>tout ton avis compte</strong>, pas seulement ton premier choix. Si la majorité préfère un choix à
      chacun des autres, il gagne, toujours. C'est l'idée de Condorcet.
    </p>
    <p>
      Et si aucun choix ne bat tous les autres ? La <strong>méthode Schulze</strong> prend le relais. Elle suit aussi les
      victoires en chaîne (A bat B, qui bat C) et donne plus de poids aux plus larges. C'est ce qui permet de trancher
      en écoutant tout le monde, même quand le groupe n'est pas d'accord.
    </p>
  </aside>
</template>

<style scoped lang="scss">
.card { margin-top: 32px; background: $pink; }
p:last-child { margin: 0; }
</style>
