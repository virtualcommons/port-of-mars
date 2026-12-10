<template>
  <b-container fluid no-gutters class="h-100">
    <b-form @submit.stop.prevent="createTrade">
      <!-- select trade partner -->
      <b-form-group class="w-100 p-2 tour-send-trade">
        <h4>Trade with:</h4>
        <div
          v-for="player in otherPlayers"
          :key="player"
          class="btn-group-toggle d-inline-block mx-2 trade-partner"
          :style="{ border: borderStyle(player) }"
        >
          <label class="btn btn-transparent">
            <input
              type="radio"
              name="trade-partner"
              :value="player"
              :checked="selectedTradePartner === player"
              @change="setTradeRecipient(player)"
            />
            <b-img
              v-bind="mainProps"
              :src="$getAssetUrl(`characters/${player}.png`)"
              alt=""
              :style="{ backgroundColor: frameStyle(player) }"
            />
            <span class="d-block text-capitalize font-weight-bold mt-2 text-light">{{
              player
            }}</span>
          </label>
        </div>
      </b-form-group>
      <div class="w-75 my-3 light-shade-05-border"></div>
      <!-- request -->
      <b-form-group>
        <h4>Ask For:</h4>
        <TradeOptions
          :resources="requestedResources"
          mode="incoming"
          @update="handleReceiveResources"
        />
      </b-form-group>

      <div class="w-75 my-3 light-shade-05-border"></div>

      <!-- offer -->
      <b-form-group>
        <h4>Your Offer:</h4>
        <TradeOptions :resources="offeredResources" mode="outgoing" @update="handleSendResources" />
      </b-form-group>

      <!-- send trade request -->
      <b-button type="submit" block variant="light" :disabled="!validateTrade" class="text-center">
        <p class="text-bold my-auto">Send Trade Request</p>
      </b-button>
    </b-form>
  </b-container>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import TradeOptions from "@port-of-mars/client/components/game/phases/trade/TradeOptions.vue";
import { ResourceAmountData, Role, TradeAmountData } from "@port-of-mars/shared/types";
import { isZeroTrade, makeTradeSafe, canPlayerMakeTrade } from "@port-of-mars/shared/validation";
import { SendTradeRequestData } from "@port-of-mars/shared/game";
import { AbstractGameAPI } from "@port-of-mars/client/api/pom/game/types";

@Component({
  components: {
    TradeOptions,
  },
})
export default class TradeRequest extends Vue {
  @Inject() readonly api!: AbstractGameAPI;
  mainProps = {
    center: true,
    fluid: true,
    blankColor: "#bbb",
    width: 110,
    height: 110,
  };

  created() {
    this.api.setTradePlayerName(this.$tstore.getters.player.role);
  }

  destroyed() {
    this.api.resetTradeModal();
  }

  get selectedTradePartner() {
    return this.$tstore.state.ui.tradeData.recipient.role;
  }

  get offeredResources() {
    return this.$tstore.state.ui.tradeData.recipient.resourceAmount;
  }

  get requestedResources() {
    return this.$tstore.state.ui.tradeData.sender.resourceAmount;
  }

  get otherPlayers() {
    return Object.keys(this.$tstore.getters.otherPlayers);
  }

  get validateTrade(): boolean {
    const inventory = this.$tstore.getters.player.inventory;
    return (
      this.selectedTradePartner != "" &&
      canPlayerMakeTrade(this.offeredResources, inventory) &&
      !isZeroTrade(this.offeredResources, this.requestedResources)
    );
  }

  handleSendResources(resources: ResourceAmountData) {
    this.api.setTradeGiveResources(resources);
  }

  handleReceiveResources(resources: ResourceAmountData) {
    this.api.setTradeGetResources(resources);
  }

  setTradeRecipient(name: string) {
    this.api.setTradePartnerName(name);
  }

  createTrade() {
    if (this.validateTrade) {
      const senderPackage: TradeAmountData = {
        role: this.$tstore.state.role,
        resourceAmount: makeTradeSafe({ ...this.offeredResources }),
      };
      const recipientPackage: TradeAmountData = {
        role: this.selectedTradePartner as Role,
        resourceAmount: makeTradeSafe({ ...this.requestedResources }),
      };
      const tradeDataPackage: SendTradeRequestData["trade"] = {
        sender: senderPackage,
        recipient: recipientPackage,
        status: "Active",
      };
      this.api.sendTradeRequest(tradeDataPackage);
      this.api.resetTradeModal();
      this.$emit("submitted");
    }
  }

  borderStyle(role: string) {
    return (role as Role) === this.selectedTradePartner
      ? `0.125rem solid var(--light-accent)`
      : `0.125rem solid var(--color-${role})`;
  }

  frameStyle(role: string) {
    return (role as Role) === this.selectedTradePartner
      ? `var(--light-accent)`
      : `var(--color-${role})`;
  }
}
</script>

<style scoped>
.trade-partner:focus-within {
  outline: 2px solid var(--light-accent);
}
</style>
