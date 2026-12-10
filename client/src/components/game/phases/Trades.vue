<template>
  <div class="tour-trade tour-active-trades-list">
    <!-- header -->
    <div class="trade-controls phase-heading">
      <h2 class="h6 mb-0 mr-auto">Active Trades</h2>
      <b-form-checkbox v-model="checked" switch>
        <span v-if="checked">Your Trades</span>
        <span v-else>All Trades</span>
      </b-form-checkbox>
      <b-button
        squared
        v-b-modal.trade-request-modal
        class="tour-request-trade"
        :disabled="playerReady"
      >
        Request a Trade
      </b-button>
      <b-modal
        id="trade-request-modal"
        title="Trade Request"
        centered
        scrollable
        no-stacking
        hide-footer
        header-bg-variant="primary"
        header-border-variant="primary"
        body-bg-variant="dark"
        header-class="py-2 px-3"
        body-class="p-2 p-sm-3"
        size="lg"
      >
        <template #default="{ hide }">
          <TradeRequestModal @submitted="hide()" />
        </template>
      </b-modal>
    </div>
    <!-- trade list -->
    <div class="mt-2 backdrop p-2">
      <p v-if="!trades.length" class="mb-0">
        {{ checked ? "You have no active trades." : "No active trades yet." }}
      </p>
      <ActiveTrade
        v-for="trade in trades"
        :key="trade.id"
        v-bind="trade"
        :participant="associatedWithTrade(trade)"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import ActiveTrade from "./trade/ActiveTrade.vue";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import { Phase } from "@port-of-mars/shared/types";
import { HUDLeftView } from "@port-of-mars/shared/game/client/panes";
import TradeRequestModal from "@port-of-mars/client/components/game/modals/TradeRequestModal.vue";

@Component({
  components: {
    ActiveTrade,
    TradeRequestModal,
  },
})
export default class Trades extends Vue {
  @Inject()
  readonly api!: GameRequestAPI;

  get checked() {
    return this.$tstore.getters.toggleYourTrades;
  }

  set checked(checked: boolean) {
    this.$tstore.commit("SET_TOGGLE_YOUR_TRADES", checked);
  }

  /**
   * Check if player is ready.
   */
  get playerReady() {
    return this.$tstore.getters.player.ready;
  }

  /**
   * Trades
   */
  get trades() {
    const tradeSet = this.$tstore.state.tradeSet;

    // map the trades to something we can use
    const trades = Object.keys(tradeSet).map(id => ({
      id,
      sender: tradeSet[id].sender,
      recipient: tradeSet[id].recipient,
      status: tradeSet[id].status,
    }));

    return (
      trades
        // filter the trades by active filter (show all trades vs local player's trades)
        .filter(trade => {
          return !this.checked || this.associatedWithTrade(trade) != -1;
        })

        // sort the trades by association
        // trades sent to local player will be at the top, followed by trades that local player has sent
        .sort((a, b) => {
          return this.associatedWithTrade(b) - this.associatedWithTrade(a);
        })
    );
  }

  /**
   * The role of the local player.
   */
  get myRole() {
    return this.$tstore.getters.player.role;
  }

  created() {
    if (this.$tstore.state.phase === Phase.trade) {
      this.api.setHUDLeftView(HUDLeftView.Accomplishments);
    }
  }

  /**
   * Determine local player's relation to each trade (sender, recipient, N/A).
   * @param trade A trade.
   *
   * 1 : local player is recipient of trade
   * 0 : local player is sender of trade
   * -1: local player is not involved in trade
   */
  associatedWithTrade(trade: any): number {
    return trade.recipient.role == this.myRole ? 1 : trade.sender.role == this.myRole ? 0 : -1;
  }
}
</script>

<style lang="scss" scoped>
.trade-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}

button {
  @include reset-button;
  @include default-transition-base;
  padding: 0.5rem 1rem;
  font-size: $font-med;
  font-weight: $bold !important;
  text-align: center;
  border: solid 0.125rem $dark-accent;
  color: $dark-accent;

  &:hover {
    color: $modal-foreground-default;
    background-color: $dark-accent;
  }

  &:disabled {
    border: solid 0.125rem $light-shade-25;
    color: $light-shade-25;
    background-color: $dark-shade;
    cursor: not-allowed;
    opacity: 90%;
  }
}
</style>
