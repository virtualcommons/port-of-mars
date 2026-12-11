<template>
  <b-container fluid class="h-100 m-0 p-0">
    <b-row align-v="stretch" align-h="center" class="h-75 my-5">
      <!--
      ----------------------------------------------
         Event instructions | # of timeblocks left
      ----------------------------------------------
              Investment cards that represent
              available resources in player's
              inventory
      ----------------------------------------------
      -->

      <b-col v-if="investments.length > 0" cols="auto">
        <h5 v-if="remainingTimeBlocks > 0">
          Save up to {{ totalAvailableTimeBlocks }} Influence Resources from your current inventory.
        </h5>
        <h5 v-else>You have saved {{ totalAvailableTimeBlocks }} Influence Resource.</h5>
      </b-col>
      <div class="w-100"></div>
      <b-col cols="auto" v-if="investments.length > 0">
        <!-- 0 units saved -->
        <b-icon-bag v-if="remainingTimeBlocks == 2" scale="2"></b-icon-bag>
        <!-- 1 unit saved -->
        <b-icon-bag-plus v-else-if="remainingTimeBlocks == 1" scale="2"></b-icon-bag-plus>
        <!-- 2 units saved -->
        <b-icon-bag-check-fill
          v-else-if="remainingTimeBlocks == 0"
          scale="2"
        ></b-icon-bag-check-fill>
      </b-col>
      <b-col cols="auto" v-if="investments.length > 0">
        <h5>{{ remainingTimeBlocks }} / {{ totalAvailableTimeBlocks }}</h5>
      </b-col>

      <div class="w-100"></div>

      <b-row class="w-100" align-h="around" v-if="investments.length > 0">
        <InvestmentCard
          v-for="investment in investments"
          :key="investment.name"
          v-bind="investment"
          :breakdownOfTrust="true"
          :remainingTimeBlocks="remainingTimeBlocks"
          @update="setInvestmentAmount"
        >
        </InvestmentCard>
      </b-row>
      <b-col v-else class="text-center">
        <b-alert show variant="secondary" class="text-center">
          <h5>
            Because you have nothing in your inventory, Ready to Advance was automatically set.
          </h5>
        </b-alert>
      </b-col>
      <div class="w-100"></div>
      <b-button
        squared
        variant="light"
        class="my-2"
        :disabled="playerReady"
        @click="submitSelection"
      >
        Done
      </b-button>
    </b-row>
  </b-container>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import {
  Resource,
  ResourceAmountData,
  InvestmentData,
  RESOURCES,
} from "@port-of-mars/shared/types";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import InvestmentCard from "@port-of-mars/client/components/game/phases/investment/InvestmentCard.vue";
import * as _ from "lodash";

/**
 * This component handles the Breakdown of Trust event that
 * forces each player to select up to 2 of any influence resources that
 * they already possess.
 *
 * Their choices are stored in the player's pendingInventory state and
 * should not be applied to their actual inventory until the event
 * has completely finalized, otherwise they couldn't go back and cancel
 * their readiness and redo their selection.
 */
@Component({
  components: {
    InvestmentCard,
  },
})
export default class InfluencesSelect extends Vue {
  @Inject() readonly api!: GameRequestAPI;
  mounted() {
    if (!this.investments.length && !this.playerReady) {
      this.api.setPlayerReadiness(true);
    }
  }

  get playerReady(): boolean {
    return this.$tstore.getters.player.ready;
  }

  get investments() {
    return RESOURCES.filter(resource => this.currentInventory[resource] !== 0).map(resource => {
      return {
        name: resource,
        cost: 1,
        pendingInvestment: this.pendingInvestments[resource],
      };
    });
  }

  get maxInfluencesToSave(): number {
    return _.sum(Object.values(this.currentInventory));
  }

  get currentInventory(): ResourceAmountData {
    return this.$tstore.getters.player.inventory;
  }

  get pendingInvestments(): InvestmentData {
    return this.$tstore.getters.player.pendingInvestments;
  }

  get remainingTimeBlocks() {
    return this.getRemainingTimeBlocks(this.pendingInvestments);
  }

  get totalAvailableTimeBlocks() {
    const tb = Math.min(this.maxInfluencesToSave, this.$tstore.getters.player.timeBlocks);
    return tb;
  }

  submitSelection() {
    if (!this.playerReady) {
      // The server marks the player ready when it accepts the selection.
      this.api.saveBreakdownOfTrust({ ...this.pendingInvestments });
    }
  }

  getRemainingTimeBlocks(pendingInvestment: ResourceAmountData) {
    return this.totalAvailableTimeBlocks - _.sum(Object.values(pendingInvestment));
  }

  setInvestmentAmount(data: { name: Resource; units: number }) {
    const pendingInventory = { ...this.pendingInvestments, [data.name]: data.units };
    const remaining = this.getRemainingTimeBlocks(pendingInventory);
    if (
      this.playerReady ||
      !Number.isInteger(data.units) ||
      data.units < 0 ||
      data.units > this.currentInventory[data.name] ||
      remaining < 0
    ) {
      return;
    }

    this.api.investPendingTimeBlocks({
      investment: data.name,
      units: data.units,
      role: this.$tstore.state.role,
    });
    if (remaining === 0) {
      this.submitSelection();
    }
  }
}
</script>
