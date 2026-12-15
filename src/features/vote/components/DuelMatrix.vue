<script setup lang="ts">
import type { Tally } from '../condorcet';

defineProps<{ choices: string[]; tally: Tally }>();
</script>

<template>
  <details>
    <summary>Détail des duels</summary>
    <div class="scroll card">
      <table>
        <thead>
          <tr>
            <th scope="col">Voix pour / contre</th>
            <th v-for="col in tally.ranking" :key="col.choice" scope="col">{{ choices[col.choice] }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="{ choice: row } in tally.ranking" :key="row">
            <th scope="row">{{ choices[row] }}</th>
            <td
              v-for="{ choice: col } in tally.ranking"
              :key="col"
              :class="{ won: tally.wins[row]![col]! > tally.wins[col]![row]! }"
            >
              {{ row === col ? '–' : `${tally.wins[row]![col]} / ${tally.wins[col]![row]}` }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </details>
</template>

<style scoped lang="scss">
summary { padding: 10px 0; font-weight: 700; cursor: pointer; }

.scroll { overflow-x: auto; padding: 8px; }

table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }

th, td { padding: 10px 12px; text-align: right; white-space: nowrap; }
th:first-child { text-align: left; }
thead th { font-size: 14px; }
tbody tr { border-top: 1px solid rgba($ink, 0.15); }

.won { color: $blue; font-weight: 800; }
</style>
