<template>
  <b-row class="w-100 m-0 tour-invest-action">
    <!-- invest -->
    <b-col cols="12" md="7" class="phase-panel mb-2 px-1">
      <!-- timeblocks header -->
      <div class="d-flex flex-shrink-0 align-items-center phase-heading tour-time-blocks">
        <h2 class="h6 mr-2 mb-0 text-nowrap">Time Blocks</h2>
        <TimeBlockMeter
          :totalTimeBlocks="totalTimeBlocks"
          :remainingTimeBlocks="remainingTimeBlocks"
          class="meter my-auto"
        />
        <span class="ml-2 text-nowrap"
          >{{ remainingTimeBlocks }}
          <b-icon-clock-fill class="mx-2" scale="1.3"></b-icon-clock-fill>
        </span>
      </div>
      <!-- influences -->
      <div class="tour-invest investment-grid mt-2">
        <InvestmentCard
          v-for="investment in investments"
          :key="investment.name"
          v-bind="investment"
          :remainingTimeBlocks="remainingTimeBlocks"
          @update="investTimeBlocks"
          class="w-100"
        />
      </div>
    </b-col>
    <!-- purchasable accomplishments -->
    <b-col cols="12" md="5" class="phase-panel px-1">
      <!-- header -->
      <h2 class="phase-heading">Accomplishments</h2>
      <!-- accomplishments -->
      <p v-if="purchasableAccomplishments.length === 0" class="m-2">
        No accomplishments available.
      </p>
      <div v-else class="accomplishment-list phase-card-list mt-2">
        <AccomplishmentCard
          v-for="accomplishment in purchasableAccomplishments"
          :key="accomplishment.id"
          :accomplishment="accomplishment"
          :enableModal="true"
        />
      </div>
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

<style scoped lang="scss">
.investment-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 8rem), 1fr));
  gap: 0.5rem;
}

.tour-invest-action .accomplishment-list {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
}

@media (max-width: 575px) {
  .tour-invest-action .accomplishment-list {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  }
}

.meter {
  min-width: 0;
  overflow-x: hidden;
}
</style>
