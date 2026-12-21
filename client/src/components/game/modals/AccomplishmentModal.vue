<template>
  <div class="accomplishment-modal">
    <p class="mb-2 font-weight-bold">{{ modalData.victoryPoints }} victory points</p>
    <p class="mb-2">{{ modalData.flavorText }}</p>
    <div v-if="costToPurchase.length" class="d-flex flex-wrap align-items-center">
      <span class="mr-1 font-weight-bold">Cost</span>
      <AccomplishmentCosts :costs="costToPurchase" expanded />
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "vue";
import { Component, Prop } from "vue-property-decorator";
import AccomplishmentCosts from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCosts.vue";
import type { AccomplishmentCost } from "@port-of-mars/client/types/cards";
import type { AccomplishmentData } from "@port-of-mars/shared/types";

@Component({ components: { AccomplishmentCosts } })
export default class AccomplishmentModal extends Vue {
  @Prop({ required: true }) modalData!: AccomplishmentData;
  @Prop({ required: true }) costToPurchase!: AccomplishmentCost[];
}
</script>

<style scoped lang="scss">
.accomplishment-modal {
  color: var(--light-shade);
}
</style>
