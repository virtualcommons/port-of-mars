<template>
  <b-container
    style="
      width: 30%;
      background-color: var(--dark-shade);
      border: 0.2rem solid var(--light-shade-25);
    "
  >
    <b-row align-h="center" class="h-100">
      <b-col align-self="start" style="color: var(--dark-shade)">
        <p
          class="text-capitalize text-center my-2 p-1"
          style="background-color: var(--light-shade)"
        >
          {{ label }}
        </p>
      </b-col>
      <!-- create equal-width cols that span multiple lines by inserting <div class="w-100" /> to break new line after
           a col https://bootstrap-vue.org/docs/components/layout#columns-b-col -->
      <div class="w-100"></div>
      <b-col align-self="center">
        <b-img v-bind="icon" right :src="$getAssetUrl(`icons/${name}.svg`)" :alt="name"> </b-img>
      </b-col>
      <b-col align-self="center">
        <!-- FIXME:  adjustment for large screens?  offset-lg="3" lg="6" -->
        <!-- <b-col style="background-color:blue"> -->
        <b-form-spinbutton
          :value="pendingInvestment"
          @input="setInvestmentAmount"
          :readonly="readonly"
          :aria-label="`${label} units`"
          min="0"
          :max="maxInfluenceInvestment"
          vertical
        >
          <template #decrement>
            <b-icon-dash scale="1.25" color="white"></b-icon-dash>
          </template>
          <template #increment>
            <b-icon-plus scale="1.25" color="white"></b-icon-plus>
          </template>
        </b-form-spinbutton>
      </b-col>
      <div class="w-100"></div>
      <b-col v-if="!cannotPurchase" align-self="end" class="text-left mx-3 mb-1 p-0">
        <!-- cost -->
        <b-icon-clock-fill scale="1.2"></b-icon-clock-fill>
        <span class="mx-2">{{ cost }}</span>
      </b-col>
      <b-col v-else align-self="end" class="text-left mx-1 p-1">
        <b-badge variant="warning">Cannot Invest</b-badge>
      </b-col>
    </b-row>
  </b-container>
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

  icon = {
    center: true,
    fluid: true,
    blankColor: "#bbb",
    width: 75,
    height: 75,
  };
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
.b-form-spinbutton.disabled,
.b-form-spinbutton.readonly {
  background-color: $dark-shade-75;
}
</style>
