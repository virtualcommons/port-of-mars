<template>
  <div class="hud-buttons">
    <button
      type="button"
      class="hud-button"
      v-b-tooltip.hover="'Other Players'"
      aria-label="Other Players"
      :aria-pressed="currentView === view.OtherPlayers"
      @click="switchCurrentView(view.OtherPlayers)"
    >
      <b-icon-people-fill aria-hidden="true" />
    </button>
    <button
      type="button"
      class="hud-button"
      v-b-tooltip.hover="'Inventory'"
      aria-label="Inventory"
      :aria-pressed="currentView === view.Inventory"
      @click="switchCurrentView(view.Inventory)"
    >
      <b-icon-briefcase-fill aria-hidden="true" />
    </button>
    <button
      type="button"
      class="hud-button"
      v-b-tooltip.hover="'Accomplishments'"
      aria-label="Accomplishments"
      :aria-pressed="currentView === view.Accomplishments"
      @click="switchCurrentView(view.Accomplishments)"
    >
      <b-icon-star-fill aria-hidden="true" />
    </button>
  </div>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";

import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import { HUDLeftView } from "@port-of-mars/shared/game/client/panes";

@Component({})
export default class HUDLeftButtons extends Vue {
  @Inject() readonly api!: GameRequestAPI;

  get view() {
    return HUDLeftView;
  }

  get currentView() {
    return this.$tstore.state.userInterface.hudLeftView;
  }

  private switchCurrentView(view: HUDLeftView): void {
    this.api.setHUDLeftView(view);
  }
}
</script>

<style lang="scss" scoped>
.hud-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.hud-button {
  display: grid;
  place-items: center;
  width: 2.25rem;
  min-height: 2.25rem;
  padding: 0;
  border: 1px solid var(--light-shade-25);
  border-radius: 50%;
  color: var(--light-shade);
  background: transparent;

  &:hover,
  &[aria-pressed="true"] {
    color: var(--dark-shade);
    background: var(--light-shade);
  }
}
</style>
