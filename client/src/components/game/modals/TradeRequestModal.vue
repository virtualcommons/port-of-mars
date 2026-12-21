<template>
  <div class="trade-dialog">
    <TradeRequest @submitted="$emit('submitted')" />
    <aside aria-label="Trade reference">
      <b-button-group size="sm" class="modal-view-switch w-100 mb-2">
        <b-button
          squared
          :pressed="!showInventory"
          :variant="showInventory ? 'outline-light' : 'light'"
          @click="showInventory = false"
        >
          Accomplishments
        </b-button>
        <b-button
          squared
          :pressed="showInventory"
          :variant="showInventory ? 'light' : 'outline-light'"
          @click="showInventory = true"
        >
          Inventory
        </b-button>
      </b-button-group>
      <div v-if="showInventory" class="backdrop">
        <Inventory :isSelf="true" />
      </div>
      <p v-else-if="!activeAccomplishments.length" class="mb-0 p-2 backdrop">
        No available accomplishments.
      </p>
      <div v-else class="trade-reference-cards">
        <AccomplishmentCard
          v-for="accomplishment in activeAccomplishments"
          :key="accomplishment.id"
          :accomplishment="accomplishment"
        />
      </div>
    </aside>
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";
import TradeRequest from "@port-of-mars/client/components/game/phases/trade/TradeRequest.vue";
import Inventory from "@port-of-mars/client/components/game/Inventory.vue";
import AccomplishmentCard from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCard.vue";

@Component({
  components: {
    TradeRequest,
    Inventory,
    AccomplishmentCard,
  },
})
export default class TradeRequestModal extends Vue {
  showInventory = false;

  get activeAccomplishments() {
    return this.$tstore.getters.player.accomplishments.purchasable;
  }
}
</script>

<style scoped>
.modal-view-switch :deep(.btn.active) {
  color: var(--black);
}

.trade-dialog,
.trade-reference-cards {
  display: grid;
  gap: 0.5rem;
}

.trade-dialog {
  gap: 0.75rem;
  align-items: start;
}

.trade-dialog > * {
  min-width: 0;
}

.trade-reference-cards {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  grid-auto-rows: 1fr;
}

@media (min-width: 992px) {
  .trade-dialog {
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  }
}
</style>
