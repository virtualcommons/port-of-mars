<template>
  <div class="event-no-change">
    <p class="mb-0">{{ eventNoChangeText }}</p>
    <b-button squared size="sm" variant="light" @click="setReadiness">Continue</b-button>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop, Inject } from "vue-property-decorator";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";

@Component({})
export default class EventNoChange extends Vue {
  @Inject() readonly api!: GameRequestAPI;
  @Prop({ default: "" }) private eventView!: string;

  get eventNoChangeText(): string {
    switch (this.eventView) {
      case "NO_CHANGE":
        return "This event requires no interaction.";
      case "AUDIT":
        return "Click a player in the Player Scores area to view an overview of their investment inventory.";
      case "DISABLE_CHAT":
        return "This event requires no interaction.";
      case "EFFORTS_WASTED_NO_ACCOMPLISHMENTS":
        return "No Purchased Accomplishments. Select 'Continue' to proceed.";
      default:
        return "This event requires no interaction.";
    }
  }

  setReadiness(): void {
    this.api.setPlayerReadiness(true);
  }
}
</script>

<style lang="scss" scoped>
@import "@port-of-mars/client/stylesheets/game/phases/events/events/EventNoChange.scss";
</style>
