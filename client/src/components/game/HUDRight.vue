<template>
  <div class="round-hud">
    <div class="tour-phase">
      <GameInformation />
    </div>
    <div class="phase-help">
      <HUDRightButtons />
      <div v-show="currentView === view.PhaseInformation" class="backdrop">
        <PhaseInstructions />
      </div>
      <div v-show="currentView === view.ActiveEvents" class="active-events backdrop p-2">
        <p v-if="eventsForTheRound.length === 0" class="text-center mb-0">No Active Events</p>
        <EventCard
          v-for="(event, index) in eventsForTheRound"
          :key="index"
          :event="event"
          :active="eventActive(index)"
          :visible="eventVisible(index)"
          :enableModal="false"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component } from "vue-property-decorator";
import HUDRightButtons from "@port-of-mars/client/components/game/HUDRightButtons.vue";
import GameInformation from "./static/panels/GameInformation.vue";
import PhaseInstructions from "./static/panels/PhaseInstructions.vue";
import EventCard from "@port-of-mars/client/components/game/phases/events/EventCard.vue";
import { Phase } from "@port-of-mars/shared/types";
import { HUDRightView } from "@port-of-mars/shared/game/client/panes";

@Component({
  components: {
    HUDRightButtons,
    GameInformation,
    PhaseInstructions,
    EventCard,
  },
})
export default class HUDRight extends Vue {
  get view() {
    return HUDRightView;
  }

  get currentView() {
    return this.$tstore.state.userInterface.hudRightView;
  }

  get eventsForTheRound() {
    return this.$tstore.state.marsEvents;
  }

  get eventsProcessed(): number {
    return this.$tstore.state.marsEventsProcessed;
  }

  private eventActive(index: number) {
    return this.$tstore.state.phase === Phase.events && index === this.eventsProcessed;
  }

  private eventVisible(index: number) {
    return this.$tstore.state.phase !== Phase.events || index <= this.eventsProcessed;
  }
}
</script>

<style scoped>
.round-hud {
  display: grid;
  grid-template-columns: minmax(7rem, 2fr) minmax(0, 3fr);
  gap: 0.5rem;
  min-width: 0;
}

.phase-help {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}
</style>
