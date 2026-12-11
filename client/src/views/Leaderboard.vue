<template>
  <main class="backdrop p-2 p-md-3">
    <div class="leaderboard mx-auto">
      <b-tabs pills content-class="mt-2">
        <b-tab title="Leaderboard" :active="!showSolo">
          <b-form-checkbox v-model="showWithBots" name="check-button" class="mb-2">
            Include games with bots
          </b-form-checkbox>
          <div class="content-container">
            <LeaderboardTable :showWithBots="showWithBots" :limit="50" :pageSize="10" />
          </div>
        </b-tab>
        <b-tab title="Solo High Scores" :active="showSolo">
          <div class="content-container">
            <SoloHighScoresTable :limit="50" :pageSize="10" />
          </div>
        </b-tab>
      </b-tabs>
    </div>
  </main>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-property-decorator";
import LeaderboardTable from "@port-of-mars/client/components/stats/LeaderboardTable.vue";
import SoloHighScoresTable from "@port-of-mars/client/components/stats/SoloHighScoresTable.vue";

@Component({
  components: {
    LeaderboardTable,
    SoloHighScoresTable,
  },
})
export default class Leaderboard extends Vue {
  @Prop({ default: false }) showSolo!: boolean;

  showWithBots = false;
}
</script>

<style scoped>
.leaderboard {
  max-width: 75rem;
}
</style>
