<template>
  <fieldset class="vote-yes-no">
    <legend>Cast your vote</legend>
    <div class="vote-options">
      <label
        v-for="option in options"
        :key="option.text"
        :class="{ 'is-selected': playerVote === option.value }"
      >
        <input
          v-model="playerVote"
          class="sr-only"
          type="radio"
          name="personal-gain-vote"
          :value="option.value"
          @change="vote(option.value)"
        />
        {{ option.text }}
      </label>
    </div>
    <p class="mb-0" role="status">
      <template v-if="playerVote !== null">
        Selected: <strong>{{ playerVote ? "Yes" : "No" }}</strong>
      </template>
    </p>
  </fieldset>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";

@Component({})
export default class VoteYesNo extends Vue {
  @Inject() api!: GameRequestAPI;
  playerVote: boolean | null = null;

  options = [
    { text: "Yes", value: true },
    { text: "No", value: false },
  ];

  vote(value: boolean) {
    this.api.savePersonalGainVote(value);
  }
}
</script>

<style lang="scss" scoped>
@import "@port-of-mars/client/stylesheets/game/phases/events/events/views/VoteYesNo.scss";
</style>
