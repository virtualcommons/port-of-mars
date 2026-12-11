<template>
  <div class="game-information">
    <dl class="game-status mb-0">
      <div>
        <dt>Round</dt>
        <dd>{{ roundNumber }}</dd>
      </div>
      <div>
        <dt>Time left</dt>
        <dd :class="countdownStyling">{{ timeRemaining }}</dd>
      </div>
      <div class="phase-status">
        <dt>Phase {{ phaseNumber + 1 }} of 6</dt>
        <dd>{{ phaseText }}</dd>
      </div>
    </dl>
    <b-button
      v-if="!playerReady"
      squared
      variant="light"
      class="tour-ready-to-advance-button"
      @click="submitDone"
    >
      Ready to Advance
    </b-button>
    <b-button v-else squared variant="danger" @click="submitCancel">Cancel Readiness</b-button>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Inject } from "vue-property-decorator";
import { Phase, PHASE_LABELS } from "@port-of-mars/shared/types";
import { AbstractGameAPI } from "@port-of-mars/client/api/pom/game/types";

@Component({
  components: {},
})
export default class GameInformation extends Vue {
  @Inject() private api!: AbstractGameAPI;

  get roundNumber() {
    const { round, systemHealth } = this.$tstore.state;
    if (round > 0 && systemHealth > 0) {
      return round;
    } else if (systemHealth <= 0) {
      return "Over";
    } else {
      return "Pregame";
    }
  }

  get phaseNumber(): Phase {
    const phaseNumber = this.$tstore.state.phase;
    return phaseNumber ? phaseNumber : 0;
  }

  get phaseText() {
    return this.phaseNumber !== Phase.events
      ? PHASE_LABELS[this.phaseNumber]
      : `Event ${this.$tstore.state.marsEventsProcessed + 1}`;
  }

  get playerReady() {
    return this.$tstore.getters.player.ready;
  }

  get timeRemaining() {
    const fromState = this.$tstore.state.timeRemaining;
    const minutesRemaining = Math.floor(fromState / 60);
    const minutesRemainingDisplay = `${minutesRemaining}`.padStart(2, "0");
    const secondsRemainingDisplay = `${fromState - minutesRemaining * 60}`.padStart(2, "0");
    const timeRemaining = `${minutesRemainingDisplay}:${secondsRemainingDisplay}`;
    return timeRemaining ? timeRemaining : "00:00";
  }

  get countdownStyling() {
    return this.$tstore.state.timeRemaining < 60 ? "blink-timer" : "countdown";
  }

  submitDone() {
    let pendingInvestments;

    switch (this.phaseNumber) {
      // FIXME: change to using a queue system where other components can push pending api calls to
      //  queue. Submitting would flush the queue
      /*
      case Phase.events:
        const currentEvent = this.$tstore.getters.currentEvent;
        pendingInvestments = this.$tstore.getters.player.pendingInvestments;
        if (currentEvent && currentEvent.id === "breakdownOfTrust") {
          this.api.saveBreakdownOfTrust(pendingInvestments);
        }
      */
      case Phase.invest:
        pendingInvestments = this.$tstore.getters.player.pendingInvestments;
        this.api.investTimeBlocks(pendingInvestments);
    }
    this.api.setPlayerReadiness(true);
  }

  submitCancel() {
    this.api.setPlayerReadiness(false);
  }
}
</script>

<style lang="scss" scoped>
.game-information {
  display: grid;
  gap: 0.5rem;
  padding: 0.25rem;
  text-align: left;
}

.game-status {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 3.5rem), 1fr));
  gap: 0.25rem 0.5rem;

  dt {
    color: var(--light-accent);
    font-size: 0.75rem;
  }

  dd {
    margin: 0;
    color: var(--light-shade);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
}

.phase-status {
  grid-column: 1 / -1;
}

button {
  font-weight: 700;
  min-height: 2.25rem;
}

.blink-timer {
  color: $status-red !important;
}
</style>
