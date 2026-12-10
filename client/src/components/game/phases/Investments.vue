<template>
  <b-row class="h-100 w-100 p-0 m-0 tour-invest-action">
    <!-- invest -->
    <b-col cols="8" class="d-flex flex-column h-100 w-100 light-shade-25-partition">
      <!-- timeblocks header -->
      <b-row class="h-auto w-100 mx-auto p-3 tour-time-blocks header">
        <p class="mx-2 my-auto">Time Blocks</p>
        <TimeBlockMeter
          :totalTimeBlocks="totalTimeBlocks"
          :remainingTimeBlocks="remainingTimeBlocks"
          class="meter my-auto"
        />
        <span class="mx-2 my-auto"
          >{{ remainingTimeBlocks }}
          <b-icon-clock-fill class="mx-2" scale="1.3"></b-icon-clock-fill>
        </span>
      </b-row>
      <!-- influences -->
      <!-- Investment cards are not nested in a b-col because we want to
      align cards in a row, not column -->
      <b-row align-h="around" class="flex-grow-1 w-100 mx-auto my-3 p-2 tour-invest backdrop">
        <InvestmentCard
          v-for="investment in investments"
          :key="investment.name"
          v-bind="investment"
          :remainingTimeBlocks="remainingTimeBlocks"
          @update="investTimeBlocks"
          class="my-1"
        ></InvestmentCard>
      </b-row>
    </b-col>
    <!-- purchasable accomplishments -->
    <b-col cols="4" class="d-flex flex-column h-100 w-100">
      <!-- header -->
      <b-row class="h-auto w-100 mx-auto p-3 justify-content-center header">
        <p class="mx-2 my-auto">Accomplishments</p>
      </b-row>
      <!-- accomplishments -->
      <b-row class="flex-grow-1 w-100 mx-auto my-3 p-2 backdrop">
        <b-col>
          <div class="h-100 p-2 scrollable">
            <AccomplishmentCard
              v-for="accomplishment in purchasableAccomplishments"
              :key="accomplishment.id"
              :accomplishment="accomplishment"
              :enableModal="true"
            ></AccomplishmentCard>
          </div>
        </b-col>
      </b-row>
    </b-col>
  </b-row>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue } from "vue-property-decorator";
import {
  AccomplishmentData,
  Investment,
  InvestmentData,
  INVESTMENTS,
  Role,
} from "@port-of-mars/shared/types";
import { AbstractGameAPI } from "@port-of-mars/client/api/pom/game/types";
import TimeBlockMeter from "./investment/TimeBlockMeter.vue";
import InvestmentCard from "./investment/InvestmentCard.vue";
import { canPurchaseAccomplishment } from "@port-of-mars/shared/validation";
import AccomplishmentCard from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCard.vue";
import { PlayerClientData, ROLE_TO_INVESTMENT_DATA } from "@port-of-mars/shared/game/client/state";

@Component({
  components: {
    TimeBlockMeter,
    InvestmentCard,
    AccomplishmentCard,
  },
})
export default class Investments extends Vue {
  @Inject() readonly api!: AbstractGameAPI;

  @Prop() role!: Role;

  /**
   * Get local player's pending investments in
   * system health, science, government, legacy, culture, finance
   */
  get pendingInvestments(): InvestmentData {
    return this.$tstore.getters.player.pendingInvestments;
  }

  /**
   * Get local player.
   */
  get player(): PlayerClientData {
    return this.$tstore.getters.player;
  }

  /**
   * Get local player's available accomplishments for a given round.
   */
  get activeAccomplishments(): Array<AccomplishmentData> {
    return this.$tstore.getters.player.accomplishments.purchasable;
  }

  /**
   * Get local player's costs for influences.
   */
  get investments() {
    return ROLE_TO_INVESTMENT_DATA[this.player.role].map(name => ({
      name,
      cost: this.player.costs[name],
      pendingInvestment: this.pendingInvestments[name],
    }));
  }

  /**
   * Sort available accomplishments by purchasable first.
   */
  get purchasableAccomplishments(): Array<AccomplishmentData> {
    return this.activeAccomplishments
      .slice()
      .sort((a: AccomplishmentData, b: AccomplishmentData) => {
        return (
          Number(canPurchaseAccomplishment(b, this.$tstore.getters.player.inventory)) -
          Number(canPurchaseAccomplishment(a, this.$tstore.getters.player.inventory))
        );
      });
  }

  /**
   * Get local player's total time blocks.
   */
  get totalTimeBlocks(): number {
    return this.$tstore.getters.player.timeBlocks;
  }

  /**
   * Get local player's remaining time blocks after pending investments.
   */
  get remainingTimeBlocks(): number {
    return this.calculateRemainingTimeBlocks(this.pendingInvestments);
  }

  created() {
    this.api.resetPendingInvestments();
    if (this.player.isCompulsivePhilanthropist) {
      const units = Math.floor(this.totalTimeBlocks / this.player.costs.systemHealth);
      this.investTimeBlocks({ name: "systemHealth", units });
    }
  }

  destroyed() {
    this.api.resetPendingInvestments();
  }

  /**
   * Remaining time blocks = (Total time block available) - (Local player's current
   * investments in resources and system health).
   */
  calculateRemainingTimeBlocks(pendingInvestments: InvestmentData): number {
    return (
      this.totalTimeBlocks -
      INVESTMENTS.reduce(
        (total, name) => total + pendingInvestments[name] * this.player.costs[name],
        0
      )
    );
  }

  investTimeBlocks({ name, units }: { name: Investment; units: number }) {
    const pendingInvestments = { ...this.pendingInvestments, [name]: units };
    if (units >= 0 && this.calculateRemainingTimeBlocks(pendingInvestments) >= 0) {
      this.api.investPendingTimeBlocks({
        investment: name,
        units,
        role: this.$tstore.state.role,
      });
    }
  }
}
</script>

<style lang="scss">
.meter {
  flex: 1;
  overflow-x: hidden;
}
</style>
