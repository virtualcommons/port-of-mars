<template>
  <article v-if="visible" class="event-card" :class="{ 'is-current': showActiveIndicator }">
    <header class="event-card-heading">
      <h3 class="event-card-title mb-0">{{ event.name }}</h3>
      <span class="event-duration">
        <b-icon-clock aria-hidden="true" />
        <span><span class="sr-only">Duration: </span>{{ durationLabel }}</span>
      </span>
    </header>

    <p class="event-effect mb-0">
      <strong>Effect</strong> {{ event.effect || "No special effect" }}
    </p>

    <div v-if="showActiveIndicator" class="event-card-actions">
      <span class="event-state" :class="{ 'needs-action': needsAction }">
        {{ needsAction ? "Action required" : "Current" }}
      </span>
      <b-button
        v-if="activeModalId"
        v-b-modal="activeModalId"
        squared
        size="sm"
        variant="outline-light"
        :aria-label="`Review ${event.name}`"
      >
        Review
      </b-button>
    </div>

    <b-modal
      v-if="activeModalId"
      :key="activeModalId"
      :id="activeModalId"
      v-model="showModal"
      centered
      scrollable
      no-stacking
      hide-header
      hide-footer
      body-bg-variant="dark"
      body-class="p-2 p-sm-3"
      :aria-label="event.name"
    >
      <template #default="{ hide }">
        <EventModal :modalData="event" :showActiveIndicator="showActiveIndicator" />
        <div class="mt-3 text-right">
          <b-button squared @click="readyUp(hide)" variant="light">
            {{ playerReady ? "Close" : requiresInteraction ? "Interact" : "Continue" }}
          </b-button>
        </div>
      </template>
    </b-modal>
  </article>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue, Watch } from "vue-property-decorator";
import { EventClientView, MarsEventData, Phase } from "@port-of-mars/shared/types";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import EventModal from "@port-of-mars/client/components/game/modals/EventModal.vue";

@Component({
  components: { EventModal },
})
export default class EventCard extends Vue {
  @Inject() readonly api!: GameRequestAPI;

  @Prop({
    default: () => ({
      id: undefined,
      duration: undefined,
      elapsed: undefined,
      name: undefined,
      flavorText: undefined,
      effect: undefined,
    }),
  })
  event!: MarsEventData & { elapsed?: number };

  @Prop({ default: false })
  visible!: boolean;

  @Prop({ default: false })
  active!: boolean;

  @Prop({ default: false })
  enableModal!: boolean;

  @Prop()
  currentEventModalId!: string;

  //determining which type of events require which interactions
  eventNoChangeViews: Array<EventClientView> = ["NO_CHANGE", "AUDIT", "DISABLE_CHAT"];
  showModal = false;

  get activeModalId() {
    return this.enableModal && this.showActiveIndicator ? this.currentEventModalId : "";
  }

  @Watch("activeModalId", { immediate: true })
  showActiveModal() {
    this.showModal = Boolean(this.activeModalId);
  }

  get showActiveIndicator() {
    return this.visible && this.active && this.$tstore.state.phase === Phase.events;
  }

  get playerReady() {
    return this.$tstore.getters.player.ready;
  }

  get durationLabel() {
    const { duration, elapsed } = this.event;
    const rounds = `${duration} ${duration === 1 ? "round" : "rounds"}`;
    return duration > 1 && elapsed != null ? `${elapsed} of ${rounds}` : rounds;
  }

  get needsAction() {
    return this.showActiveIndicator && this.requiresInteraction && !this.playerReady;
  }

  get requiresInteraction() {
    return !this.eventNoChangeViews.includes(this.event.clientViewHandler);
  }

  readyUp(hide: () => void) {
    if (!this.requiresInteraction && !this.playerReady) {
      this.api.setPlayerReadiness(true);
    }
    hide();
  }
}
</script>

<style lang="scss" scoped>
@import "@port-of-mars/client/stylesheets/game/phases/events/EventCard.scss";
</style>
