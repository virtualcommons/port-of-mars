<template>
  <b-row class="w-100 m-0">
    <b-col cols="12" md="4" class="phase-panel px-1 mb-2">
      <h2 class="phase-heading">Active Events</h2>
      <div class="sort-events tour-event mt-2">
        <p v-if="eventsForTheRound.length === 0" class="m-2">No active events.</p>
        <EventCard
          v-for="(event, index) in eventsForTheRound"
          :key="index"
          :active="eventActive(index)"
          :event="event"
          :visible="eventVisible(index)"
          :currentEventModalId="currentEventModalId"
          :enableModal="true"
        />
      </div>
    </b-col>
    <b-col cols="12" md="8" class="phase-panel px-1">
      <h2 class="phase-heading">{{ eventTitle }}</h2>
      <div v-if="currentEvent" class="mt-2 p-2 backdrop">
        <EventContainer :key="eventNumber" :event="currentEvent" />
      </div>
    </b-col>
  </b-row>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";
import EventCard from "./events/EventCard.vue";
import EventContainer from "./events/events/EventContainer.vue";
import { MarsEventData, Phase } from "@port-of-mars/shared/types";

@Component({
  components: {
    EventCard,
    EventContainer,
  },
})
export default class Events extends Vue {
  get currentEvent(): MarsEventData {
    return this.$store.getters.currentEvent;
  }

  get eventTitle() {
    return this.currentEvent
      ? `Active Event #${this.eventsProcessed + 1}: ${this.currentEvent.name}`
      : `No Active Event`;
  }

  get eventsProcessed(): number {
    return this.$tstore.state.marsEventsProcessed;
  }

  // NOTE :: EVENT SPECIFIC

  get eventNumber(): number {
    return this.$tstore.state.marsEventsProcessed + 1;
  }

  get eventsForTheRound() {
    return this.$tstore.state.marsEvents;
  }

  get currentEventModalId() {
    const event = this.currentEvent;
    return event ? `event-modal-${event.id}-${this.eventNumber}` : "";
  }

  eventVisible(index: number) {
    return this.$tstore.state.phase !== Phase.events || index <= this.eventsProcessed;
  }

  eventActive(index: number) {
    return this.$tstore.state.phase === Phase.events && index === this.eventsProcessed;
  }
}
</script>
