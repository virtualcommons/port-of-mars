<template>
  <div class="hud-buttons">
    <button
      type="button"
      class="hud-button"
      v-b-tooltip.hover="'Phase Information'"
      aria-label="Phase Information"
      :aria-pressed="currentView === view.PhaseInformation"
      @click="switchCurrentView(view.PhaseInformation)"
    >
      <b-icon-info-lg aria-hidden="true" />
    </button>
    <button
      type="button"
      class="hud-button"
      v-b-tooltip.hover="'Active Events'"
      aria-label="Active Events"
      :aria-pressed="currentView === view.ActiveEvents"
      @click="switchCurrentView(view.ActiveEvents)"
    >
      <b-icon-cloud-lightning-rain aria-hidden="true" />
    </button>
    <b-button
      class="hud-button"
      v-b-tooltip.hover="'Game Manual'"
      aria-label="Game Manual"
      :to="manual"
      target="_blank"
    >
      <b-icon-question-lg aria-hidden="true" />
    </b-button>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Inject } from "vue-property-decorator";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import { HUDRightView } from "@port-of-mars/shared/game/client/panes";
import { MANUAL_PAGE } from "@port-of-mars/shared/routes";

@Component({})
export default class HUDRightButtons extends Vue {
  @Inject() readonly api!: GameRequestAPI;

  get manual() {
    return { name: MANUAL_PAGE };
  }

  get view() {
    return HUDRightView;
  }

  get currentView() {
    return this.$tstore.state.userInterface.hudRightView;
  }

  switchCurrentView(view: HUDRightView) {
    this.api.setHUDRightView(view);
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
