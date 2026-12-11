<template>
  <div class="event-details">
    <div class="d-flex flex-wrap align-items-center mb-2">
      <h3 class="event-title mb-0 mr-2">{{ modalData.name }}</h3>
      <b-badge v-if="showActiveIndicator" variant="success">Active</b-badge>
    </div>
    <p class="mb-2">{{ modalData.effect || "No special effect" }}</p>
    <p v-if="modalData.flavorText" class="mb-2 font-italic">{{ modalData.flavorText }}</p>
    <p class="mb-0 font-weight-bold">
      Duration:
      <template v-if="modalData.duration > 1 && modalData.elapsed != null"
        >{{ modalData.elapsed }} of</template
      >
      {{ modalData.duration }} {{ modalData.duration === 1 ? "round" : "rounds" }}
    </p>
  </div>
</template>

<script lang="ts">
import { Component, Vue, Prop } from "vue-property-decorator";
import { MarsEventData } from "@port-of-mars/shared/types";

@Component
export default class EventModal extends Vue {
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
  modalData!: MarsEventData & { elapsed?: number };
  @Prop({ default: false }) showActiveIndicator!: boolean;
}
</script>

<style scoped>
.event-details {
  color: var(--light-shade);
}

.event-title {
  color: var(--light-accent);
  font-size: 1.125rem;
}
</style>
