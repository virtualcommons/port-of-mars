<template>
  <b-container
    fluid
    :style="cardBorderStyle"
    style="background-color: var(--dark-shade)"
    class="accomplishment-card p-0 mx-0 mb-0"
    v-show="isActive"
  >
    <div class="accomplishment-body p-2">
      <b-button
        v-if="enableModal"
        v-b-modal="accomplishmentModalId"
        :style="cardHeaderStyle"
        :class="{ 'discarded-title': !showCard && type === isDiscardType }"
        class="card-header-title text-center"
        block
        squared
      >
        {{ accomplishment.label }}
      </b-button>
      <h3
        v-else
        :style="cardHeaderStyle"
        :class="{ 'discarded-title': !showCard && type === isDiscardType }"
        class="card-header-title text-center mb-0 p-1"
      >
        {{ accomplishment.label }}
      </h3>

      <div class="accomplishment-details">
        <p class="mb-0">{{ accomplishment.victoryPoints }} points</p>
        <AccomplishmentCosts v-if="costToPurchase.length" :costs="costToPurchase" />
      </div>

      <div v-if="type !== isDefaultType" class="accomplishment-action mt-2">
        <b-button
          v-if="type === isPurchaseType"
          variant="success"
          squared
          block
          :class="{ invisible: !showCard }"
          :disabled="!showCard || !canPurchase || playerReady"
          @click="purchase"
        >
          Purchase Accomplishment
        </b-button>
        <b-button
          v-else-if="isEffortsWasted"
          variant="outline-danger"
          squared
          block
          :class="{ invisible: !showCard }"
          :disabled="!showCard || playerReady"
          @click="discardPurchasedAccomplishment"
        >
          Discard Purchased Accomplishment
        </b-button>
        <b-button
          v-else
          variant="danger"
          squared
          block
          :class="{ invisible: !showCard }"
          :disabled="!showCard || playerReady"
          @click="discard"
        >
          Discard Accomplishment
        </b-button>
        <p class="accomplishment-status mb-0" role="status">
          <template v-if="!showCard">
            {{ type === isDiscardType ? "Discarded" : "Purchased" }}
          </template>
        </p>
      </div>
    </div>
    <template v-if="enableModal">
      <b-modal
        :id="accomplishmentModalId"
        :title="accomplishment.label"
        centered
        scrollable
        no-stacking
        hide-footer
        header-bg-variant="primary"
        header-class="py-2 px-3"
        body-class="p-2 p-sm-3"
        body-bg-variant="dark"
      >
        <AccomplishmentModal
          :modalData="accomplishment"
          :costToPurchase="costToPurchase"
        ></AccomplishmentModal>
      </b-modal>
    </template>
  </b-container>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue, Watch } from "vue-property-decorator";
import { AccomplishmentCardType, AccomplishmentCost } from "@port-of-mars/client/types/cards";
import {
  AccomplishmentData,
  InvestmentData,
  INVESTMENTS,
  Resource,
  ResourceAmountData,
} from "@port-of-mars/shared/types";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import { canPurchaseAccomplishment } from "@port-of-mars/shared/validation";
import AccomplishmentModal from "@port-of-mars/client/components/game/modals/AccomplishmentModal.vue";
import AccomplishmentCosts from "./AccomplishmentCosts.vue";

@Component({
  components: {
    AccomplishmentCosts,
    AccomplishmentModal,
  },
})
export default class AccomplishmentCard extends Vue {
  @Inject() readonly api!: GameRequestAPI;

  @Prop({
    default: () => ({
      id: undefined,
      role: undefined,
      label: undefined,
      flavorText: undefined,
      science: undefined,
      government: undefined,
      legacy: undefined,
      finance: undefined,
      culture: undefined,
      systemHealth: undefined,
      victoryPoints: undefined,
      effect: undefined,
    }),
  })
  accomplishment!: AccomplishmentData;

  // accomplishment type: default, discard, purchase
  @Prop({ default: AccomplishmentCardType.default })
  type!: AccomplishmentCardType;

  // if card has been discarded, showCard = false
  // else showCard = true
  @Prop({ default: true })
  showCard!: boolean;

  @Prop({ default: false })
  enableModal!: boolean;

  isActive = true;
  private hideTimer?: ReturnType<typeof setTimeout>;

  @Watch("showCard", { immediate: true })
  shouldShowCard(showCard: boolean): void {
    clearTimeout(this.hideTimer);
    this.isActive = true;
    if (!showCard) {
      this.hideTimer = setTimeout(() => (this.isActive = false), 5000);
    }
  }

  beforeUnmount() {
    clearTimeout(this.hideTimer);
  }

  get accomplishmentModalId() {
    return `accomplishment-modal-${this.accomplishment.id}`;
  }

  get isPurchaseType(): AccomplishmentCardType {
    return AccomplishmentCardType.purchase;
  }

  get isDiscardType(): AccomplishmentCardType {
    return AccomplishmentCardType.discard;
  }

  get isDefaultType(): AccomplishmentCardType {
    return AccomplishmentCardType.default;
  }

  // local player's readiness
  get playerReady() {
    return this.$tstore.getters.ready;
  }

  get isEffortsWasted() {
    return this.$tstore.getters.isEffortsWastedActive;
  }

  // local player's pending investments
  get pendingInvestments(): InvestmentData {
    return this.$tstore.getters.player.pendingInvestments;
  }

  // local player's inventory
  get inventory(): ResourceAmountData {
    return this.$tstore.getters.player.inventory;
  }

  get costToPurchase(): AccomplishmentCost[] {
    const inventory = this.playerInventory;

    return INVESTMENTS.flatMap(influence => {
      const required = Math.abs(this.accomplishment[influence]);
      if (!required) return [];

      const available =
        influence === "systemHealth"
          ? required
          : Math.max(0, Math.min(required, inventory[influence]));
      return [{ influence, required, available }];
    });
  }

  // local player's inventory
  get playerInventory() {
    const pendingInventory = { ...this.pendingInvestments };
    const inventory = this.inventory;

    Object.keys(inventory).forEach(resource => {
      inventory[resource as Resource] += pendingInventory[resource as Resource];
    });

    return inventory;
  }

  // determine if local player can purchase accomplishment by comparing
  // accomplishment cost to inventory
  get canPurchase(): boolean {
    const inventory = this.playerInventory;
    const accomplishment = this.accomplishment;
    return canPurchaseAccomplishment(accomplishment, inventory);
  }

  get cardHeaderStyle(): { backgroundColor: string; borderColor: string } {
    let color = this.canPurchase ? "var(--light-accent)" : "var(--light-shade)";
    if (!this.showCard && this.type === this.isPurchaseType) {
      color = "var(--green)";
    } else if (!this.showCard && this.type === this.isDiscardType) {
      color = "var(--red)";
    }
    return { backgroundColor: color, borderColor: color };
  }

  get cardBorderStyle(): string {
    switch (this.type) {
      case this.isPurchaseType:
        if (this.showCard) {
          return this.canPurchase
            ? "border:  0.125rem solid var(--light-accent)"
            : "border:  0.125rem solid var(--light-shade)";
        } else {
          return "border:  0.125rem solid var(--green)";
        }
      case this.isDiscardType:
        if (this.showCard) {
          return this.canPurchase
            ? "border:  0.125rem solid var(--light-accent)"
            : "border:  0.125rem solid var(--light-shade)";
        } else {
          return "border:  0.125rem solid var(--red)";
        }
      case this.isDefaultType:
        return this.canPurchase
          ? "border:  0.125rem solid var(--light-accent)"
          : "border:  0.125rem solid var(--light-shade)";
      default:
        return "border:  0.125rem solid var(--light-shade)";
    }
  }

  // purchase accomplishment
  purchase() {
    if (this.canPurchase) this.$emit("purchased", this.accomplishment);
  }

  // discard accomplishment
  discard(): void {
    this.$emit("discarded", this.accomplishment.id);
  }

  discardPurchasedAccomplishment(): void {
    this.$emit("discardPurchased", this.accomplishment.id);
  }
}
</script>

<style lang="scss" scoped>
@import "@port-of-mars/client/stylesheets/game/accomplishments/AccomplishmentCard.scss";

.accomplishment-card {
  min-width: 0;
}

.accomplishment-body {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.card-header-title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.discarded-title {
  color: var(--white) !important;
}

button.card-header-title {
  padding: 0.375rem;
}

.accomplishment-action {
  position: relative;
}

.accomplishment-status {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
  font-size: 0.875rem;
  font-weight: 700;
  pointer-events: none;
}

.accomplishment-details {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 0.375rem;
  margin-bottom: auto;
  padding-top: 0.375rem;
  font-size: 0.8125rem;
}
</style>
