<template>
  <div class="inventory">
    <b-button
      v-if="!hideCosts"
      block
      squared
      variant="outline-light"
      class="mb-1"
      :aria-pressed="costsVisible"
      @click="toggleCosts"
    >
      {{ costsVisible ? "Hide Costs" : "Show Costs" }}
    </b-button>
    <ul class="p-0 m-0">
      <li v-for="investment in investments" :key="investment.name">
        <img :src="$getAssetUrl(`icons/${investment.name}.svg`)" width="24" height="24" alt="" />
        <span class="text-capitalize">{{ investment.name }}</span>
        <span v-if="!hideCosts && costsVisible" class="inventory-cost">
          <b-icon-clock-fill aria-hidden="true" />
          <span class="sr-only">Time Block cost:</span>
          {{ canInvest(investment.cost) ? investment.cost : "N/A" }}
        </span>
        <span class="inventory-amount">
          <b-icon-bag-fill aria-hidden="true" />
          <span class="sr-only">Inventory amount:</span>
          {{ investment.units }}
        </span>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop } from "vue-property-decorator";
import { Role, RESEARCHER } from "@port-of-mars/shared/types";
import { RESOURCES } from "@port-of-mars/shared/types";

@Component({
  components: {},
})
export default class Inventory extends Vue {
  @Prop({ default: true }) isSelf!: boolean;
  @Prop({ default: RESEARCHER }) role!: Role;
  @Prop({ default: false }) hideCosts!: boolean;
  get costsVisible() {
    return this.$tstore.state.userInterface.toggleResourceCost;
  }

  get playerData() {
    return this.isSelf ? this.$tstore.getters.player : this.$tstore.state.players[this.role];
  }

  get investments() {
    const p = this.playerData;
    const inventory = p.inventory;
    const costs = p.costs;
    return RESOURCES.map(name => ({
      name,
      units: inventory[name],
      cost: costs[name],
    }));
  }

  canInvest(cost: number): boolean {
    return cost < this.$settings.MAXIMUM_COST;
  }

  toggleCosts() {
    this.$tstore.commit("SET_RESOURCE_COSTS_VISIBLE", !this.costsVisible);
  }
}
</script>

<style scoped>
.inventory {
  padding: 0.375rem;
}

.inventory li {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem;
  border-bottom: 1px solid var(--light-shade-25);
  font-size: 0.875rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.inventory li:last-child {
  border-bottom: 0;
}

.inventory img {
  flex: none;
}

.inventory-cost,
.inventory-amount {
  flex-shrink: 0;
  white-space: nowrap;
}

.inventory-amount {
  margin-left: auto;
}
</style>
