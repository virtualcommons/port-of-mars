<template>
  <main class="backdrop p-2 p-md-3">
    <p v-if="!playerStatItems.length" class="mx-2">No games to display.</p>
    <GameStats v-for="item in playerStatItems" :key="item.time" :playerStatItem="item" />
  </main>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";
import { StatsAPI } from "@port-of-mars/client/api/stats/request";
import { PlayerStatItem } from "@port-of-mars/shared/types";
import GameStats from "@port-of-mars/client/components/stats/GameStats.vue";

@Component({
  components: {
    GameStats,
  },
})
export default class PlayerHistory extends Vue {
  api!: StatsAPI;

  playerStatItems: Array<PlayerStatItem> = [];

  async created() {
    await this.fetchPlayerStats();
  }

  async fetchPlayerStats() {
    this.api = new StatsAPI(this.$store, this.$ajax);
    this.playerStatItems = await this.api.getPlayerHistory();
  }
}
</script>

<style lang="scss" scoped></style>
