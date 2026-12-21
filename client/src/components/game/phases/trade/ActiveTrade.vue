<template>
  <article v-show="show" class="active-trade" :style="{ '--trade-color': statusColor }">
    <h3 class="trade-status mb-0">
      <span role="status">{{ active ? "New Trade Request" : `Trade ${status}` }}</span>
    </h3>

    <div class="trade-exchange">
      <section v-for="side in tradeSides" :key="side.title" class="trade-side" :class="side.class">
        <div class="trade-side-heading">
          <img
            :src="$getAssetUrl(`characters/${side.role}.png`)"
            :style="{ backgroundColor: `var(--color-${side.role})` }"
            width="28"
            height="28"
            alt=""
          />
          <div>
            <h4 class="trade-side-title mb-0">{{ side.title }}</h4>
            <p class="trade-role mb-0">{{ side.role }}</p>
          </div>
        </div>
        <ul v-if="side.resources.length" class="trade-resources m-0 p-0">
          <li v-for="[resource, amount] in side.resources" :key="resource">
            <img :src="$getAssetUrl(`icons/${resource}.svg`)" width="18" height="18" alt="" />
            <span
              ><strong>{{ amount }}</strong> {{ resource }}</span
            >
          </li>
        </ul>
        <p v-else class="trade-empty mb-0">None</p>
      </section>
    </div>

    <div
      v-if="
        active &&
        sender.role !== recipient.role &&
        (role === sender.role || role === recipient.role)
      "
      class="trade-actions"
    >
      <template v-if="role === recipient.role">
        <b-button
          squared
          size="sm"
          variant="success"
          class="trade-accept"
          :disabled="!hasSufficientResources || playerReady"
          @click="handleAcceptTrade"
        >
          Accept
        </b-button>
        <b-button
          squared
          size="sm"
          variant="danger"
          :disabled="playerReady"
          @click="handleTradeReject"
        >
          Reject
        </b-button>
      </template>
      <b-button
        v-else-if="role === sender.role"
        squared
        size="sm"
        variant="danger"
        :disabled="playerReady"
        @click="handleTradeCancel"
      >
        Cancel
      </b-button>
    </div>
  </article>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue, Watch } from "vue-property-decorator";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import { TradeAmountData, TradeStatus } from "@port-of-mars/shared/types";
import { canPlayerMakeTrade } from "@port-of-mars/shared/validation";

@Component({})
export default class ActiveTrade extends Vue {
  @Inject() api!: GameRequestAPI;
  @Prop() sender!: TradeAmountData;
  @Prop() recipient!: TradeAmountData;
  @Prop() id!: string;
  @Prop() status!: TradeStatus;
  @Prop() participant!: number;

  show = true;
  private hideTimer?: ReturnType<typeof setTimeout>;

  get role() {
    return this.$tstore.state.role;
  }

  get playerReady() {
    return this.$tstore.getters.player.ready;
  }

  get active() {
    return this.status === "Active";
  }

  get hasSufficientResources() {
    return (
      this.role === this.recipient.role &&
      canPlayerMakeTrade(this.recipient.resourceAmount, this.$tstore.getters.player.inventory)
    );
  }

  get tradeSides() {
    return [
      { title: "Offer", class: "trade-offered", ...this.sender },
      { title: "Request", class: "trade-requested", ...this.recipient },
    ].map(side => ({
      title: side.title,
      class: side.class,
      role: side.role,
      resources: Object.entries(side.resourceAmount).filter(([, amount]) => amount !== 0),
    }));
  }

  get statusColor() {
    if (this.status === "Accepted") {
      return "var(--green)";
    }
    if (this.status === "Cancelled" || this.status === "Rejected") {
      return "var(--red)";
    }
    return this.participant === 0 || this.participant === 1
      ? "var(--light-accent)"
      : "var(--light-shade)";
  }

  created() {
    this.show = this.active;
  }

  @Watch("status")
  watchTrade() {
    clearTimeout(this.hideTimer);
    if (this.active) {
      this.show = true;
    } else if (this.show) {
      this.hideTimer = setTimeout(() => (this.show = false), 5000);
    }
  }

  beforeUnmount() {
    clearTimeout(this.hideTimer);
  }

  handleAcceptTrade() {
    if (this.hasSufficientResources) {
      this.api.acceptTradeRequest(this.id);
    }
  }

  handleTradeReject() {
    this.api.rejectTradeRequest(this.id);
  }

  handleTradeCancel() {
    this.api.cancelTradeRequest(this.id);
  }
}
</script>

<style scoped>
.active-trade {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  padding: 0.5rem;
  border: 1px solid var(--trade-color);
  background: var(--dark-shade);
  color: var(--light-shade);
}

.active-trade:last-child {
  margin-bottom: 0;
}

.trade-status {
  grid-column: 1;
  font-size: 0.875rem;
  font-weight: 700;
  color: color-mix(in srgb, var(--trade-color), var(--light-shade) 52%);
}

.trade-exchange {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.trade-side {
  padding: 0.5rem;
  background: color-mix(in srgb, var(--side-accent) 10%, var(--dark-shade));
  overflow-wrap: anywhere;
}

.trade-offered {
  --side-accent: var(--light-accent);
}

.trade-requested {
  --side-accent: var(--trade-request-blue);
}

.trade-side-heading {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.375rem;
}

.trade-side-heading img {
  flex: none;
  border-radius: 50%;
  object-fit: cover;
}

.trade-side-title {
  color: var(--side-accent);
  font-size: 0.75rem;
  line-height: 1.2;
}

.trade-role {
  font-size: 0.875rem;
  line-height: 1.2;
}

.trade-resources {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.trade-resources li {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  max-width: 100%;
  padding: 0.125rem 0.25rem;
  background: var(--light-shade-05);
  font-size: 0.8125rem;
  line-height: 1.25;
  text-transform: capitalize;
}

.trade-resources img {
  flex: none;
}

.trade-empty {
  font-size: 0.8125rem;
}

.trade-actions {
  grid-column: 2;
  grid-row: 1;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.25rem;
}

.trade-actions button {
  min-height: 2rem;
}

.trade-accept {
  color: var(--black);
}
</style>
