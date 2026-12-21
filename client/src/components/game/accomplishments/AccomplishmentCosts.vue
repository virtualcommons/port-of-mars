<template>
  <div class="accomplishment-cost" :class="{ 'is-expanded': expanded }">
    <span
      v-for="(cost, index) in displayCosts"
      :key="`${cost.influence}-${index}`"
      class="cost"
      :class="{
        'is-unavailable': cost.available === 0,
        'is-short': cost.available < cost.required,
      }"
      :title="costLabel(cost)"
    >
      <img
        :src="$getAssetUrl(`icons/${cost.influence}.svg`)"
        :alt="costLabel(cost)"
        class="cost-icon"
      />
      <span v-if="cost.required > 1" class="cost-count" aria-hidden="true">{{
        cost.required
      }}</span>
    </span>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-property-decorator";
import { INVESTMENT_LABELS } from "@port-of-mars/shared/types";
import type { AccomplishmentCost } from "@port-of-mars/client/types/cards";

@Component
export default class AccomplishmentCosts extends Vue {
  @Prop({ required: true }) costs!: AccomplishmentCost[];
  @Prop({ type: Boolean, default: false }) expanded!: boolean;

  get displayCosts(): AccomplishmentCost[] {
    if (!this.expanded) return this.costs;

    return this.costs.flatMap(({ influence, required, available }) =>
      Array.from({ length: required }, (_, unit) => ({
        influence,
        required: 1,
        available: unit < available ? 1 : 0,
      }))
    );
  }

  costLabel({ influence, required, available }: AccomplishmentCost) {
    const label = `${required} ${INVESTMENT_LABELS[influence]} required`;
    return available < required ? `${label}, ${available} available` : label;
  }
}
</script>

<style scoped>
.accomplishment-cost {
  display: flex;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
  gap: 0.25rem;
}

.cost {
  display: inline-flex;
  flex: none;
  align-items: flex-end;
}

.cost-icon {
  width: 1.125rem;
  height: 1.125rem;
  padding: 0.125rem;
  border-radius: 50%;
  background: var(--light-shade);
}

.is-expanded {
  gap: 0.375rem;
}

.is-expanded .cost-icon {
  width: 1.5rem;
  height: 1.5rem;
  padding: 0.1875rem;
}

.is-unavailable .cost-icon {
  background: var(--light-shade-25);
}

.cost-count {
  position: relative;
  margin-inline-start: -0.25rem;
  min-width: 0.875rem;
  padding-inline: 0.125rem;
  border: 1px solid var(--light-shade-25);
  border-radius: 0.5rem;
  background: var(--dark-shade);
  color: var(--light-shade);
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 1.15;
  text-align: center;
}

.is-short .cost-count {
  background: var(--light-accent);
  color: var(--dark-shade);
}
</style>
