<template>
  <form class="trade-request" @submit.prevent="createTrade">
    <fieldset class="tour-send-trade" aria-labelledby="trade-partner-label">
      <legend class="trade-legend trade-partner-legend">
        <span id="trade-partner-label">Trade with</span>
        <b-button
          type="button"
          size="sm"
          variant="outline-light"
          class="trade-help-button"
          aria-label="Trade request help"
          aria-controls="trade-request-help"
          :aria-expanded="showTradeHelp ? 'true' : 'false'"
          @click="showTradeHelp = !showTradeHelp"
        >
          <b-icon-question-lg aria-hidden="true" />
        </b-button>
      </legend>
      <div v-show="showTradeHelp" id="trade-request-help">
        <b-alert show variant="warning" class="mb-2 px-2 py-1 small">
          <strong>Remember!</strong> Select a trade partner first, then enter what you want to offer
          and what you want to ask for.
        </b-alert>
      </div>
      <div class="trade-partners">
        <label
          v-for="player in otherPlayers"
          :key="player"
          :for="`trade-partner-${player}`"
          class="trade-partner"
          :class="{ 'is-selected': selectedTradePartner === player }"
        >
          <input
            :id="`trade-partner-${player}`"
            type="radio"
            class="sr-only"
            name="trade-partner"
            :value="player"
            :checked="selectedTradePartner === player"
            @change="setTradeRecipient(player)"
          />
          <img
            :src="$getAssetUrl(`characters/${player}.png`)"
            :style="{ backgroundColor: `var(--color-${player})` }"
            width="28"
            height="28"
            alt=""
          />
          <span>{{ player }}</span>
        </label>
      </div>
    </fieldset>

    <div class="trade-exchange">
      <fieldset class="backdrop p-2">
        <legend class="trade-legend trade-requested">Ask for</legend>
        <TradeOptions
          :resources="requestedResources"
          mode="incoming"
          @update="handleReceiveResources"
        />
      </fieldset>
      <fieldset class="backdrop p-2">
        <legend class="trade-legend">Your offer</legend>
        <TradeOptions :resources="offeredResources" mode="outgoing" @update="handleSendResources" />
      </fieldset>
    </div>

    <b-button type="submit" block variant="light" :disabled="!validateTrade">
      Send Trade Request
    </b-button>
  </form>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import TradeOptions from "@port-of-mars/client/components/game/phases/trade/TradeOptions.vue";
import { ResourceAmountData, Role, TradeAmountData } from "@port-of-mars/shared/types";
import { isZeroTrade, makeTradeSafe, canPlayerMakeTrade } from "@port-of-mars/shared/validation";
import { SendTradeRequestData } from "@port-of-mars/shared/game";
import { AbstractGameAPI } from "@port-of-mars/client/api/pom/game/types";

const TRADE_HELP_SEEN_KEY = "port-of-mars.trade-request-help-seen";
let tradeHelpSeen = false;

@Component({
  components: {
    TradeOptions,
  },
})
export default class TradeRequest extends Vue {
  @Inject() readonly api!: AbstractGameAPI;

  showTradeHelp = false;

  created() {
    this.api.setTradePlayerName(this.$tstore.getters.player.role);

    if (tradeHelpSeen) return;
    tradeHelpSeen = true;

    try {
      if (window.localStorage.getItem(TRADE_HELP_SEEN_KEY) === "true") return;
      this.showTradeHelp = true;
      window.localStorage.setItem(TRADE_HELP_SEEN_KEY, "true");
    } catch {
      // Keep the first-open behavior for this page when storage is unavailable.
      this.showTradeHelp = true;
    }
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
}
</script>

<style scoped>
.trade-request,
.trade-exchange,
.trade-partners {
  display: grid;
  gap: 0.5rem;
}

.trade-exchange {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12.5rem), 1fr));
}

.trade-partners {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.125rem), 1fr));
}

.trade-legend {
  float: none;
  width: auto;
  margin-bottom: 0.375rem;
  color: var(--light-accent);
  font-size: 0.9375rem;
  font-weight: 700;
}

.trade-partner-legend {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.trade-help-button {
  display: inline-grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border-radius: 50%;
}

.trade-requested {
  color: var(--trade-request-blue);
}

.trade-partner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-height: 2.5rem;
  margin: 0;
  padding: 0.25rem;
  border: 1px solid var(--light-shade-25);
  font-size: 0.875rem;
  text-align: center;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.trade-partner img {
  flex: none;
  border-radius: 50%;
  object-fit: cover;
}

.trade-partner.is-selected {
  border-color: var(--light-accent);
  background-color: var(--light-shade-05);
  color: var(--light-accent);
}

.trade-partner:focus-within {
  outline: 2px solid var(--light-accent);
}
</style>
