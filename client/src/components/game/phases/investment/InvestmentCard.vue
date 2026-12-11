<template>
  <div class="investment-card">
    <div class="investment-label mb-0 text-capitalize">
      <img :src="$getAssetUrl(`icons/${name}.svg`)" width="24" height="24" alt="" />
      <span>{{ label }}</span>
    </div>
    <b-form-spinbutton
      :value="pendingInvestment"
      :readonly="readonly"
      :aria-label="`${label} units`"
      size="sm"
      :min="0"
      :max="maxInfluenceInvestment"
      @input="setInvestmentAmount"
    >
      <template #decrement>
        <b-icon-dash class="text-light" />
      </template>
      <template #increment>
        <b-icon-plus class="text-light" />
      </template>
    </b-form-spinbutton>
    <div v-if="!cannotPurchase" class="investment-cost">
      <b-icon-clock-fill aria-hidden="true" />
      <span>{{ cost }} {{ cost === 1 ? "block" : "blocks" }} each</span>
    </div>
    <b-badge v-else variant="warning" class="align-self-start">Cannot Invest</b-badge>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue } from "vue-property-decorator";
import { Investment, Resource } from "@port-of-mars/shared/types";

@Component({})
export default class InvestmentCard extends Vue {
  @Prop()
  name!: Investment;

  @Prop()
  cost!: number;

  @Prop()
  remainingTimeBlocks!: number;

  @Prop({ default: 0 })
  pendingInvestment!: number;

  // prop to signify that this card is part of a Breakdown of Trust event
  @Prop({ default: false })
  breakdownOfTrust!: boolean;

  get readonly(): boolean {
    const player = this.$tstore.getters.player;
    return (
      player.ready ||
      this.cannotPurchase ||
      (!this.breakdownOfTrust && player.isCompulsivePhilanthropist)
    );
  }

  /**
   * Define if investment is affordable.
   */
  get cannotPurchase(): boolean {
    return this.cost >= this.$settings.MAXIMUM_COST;
  }

  get maxInfluenceInvestment(): number {
    const remaining = Math.max(0, this.remainingTimeBlocks);
    if (this.breakdownOfTrust) {
      const influenceResourceName = this.name as Resource;
      const influence = this.$tstore.getters.player.inventory[influenceResourceName];
      return Math.min(this.pendingInvestment + remaining, influence);
    }
    if (this.cannotPurchase) return this.pendingInvestment;
    return this.pendingInvestment + Math.floor(remaining / this.cost);
  }

  /**
   * Formatted system health label
   */
  get label() {
    return this.name === "systemHealth" ? "System Health" : this.name;
  }

  setInvestmentAmount(units: number): void {
    if (!this.readonly && Number.isInteger(units) && units !== this.pendingInvestment) {
      this.$emit("update", { name: this.name, units });
    }
  }
}
</script>

<style scoped lang="scss">
.investment-card {
  display: grid;
  align-content: center;
  gap: 0.375rem;
  width: 30%;
  min-width: min(100%, 8rem);
  padding: 0.5rem;
  border: 1px solid var(--light-shade-25);
  background: var(--light-shade-05);
}

.investment-label,
.investment-cost {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  line-height: 1.2;
}

.investment-label {
  min-height: 1.5rem;
  font-size: 0.8125rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.investment-label img {
  width: 1.25rem;
  height: 1.25rem;
}

.investment-cost {
  font-size: 0.8125rem;
}

.b-form-spinbutton.disabled,
.b-form-spinbutton.readonly {
  background-color: $dark-shade-75;
}
</style>
