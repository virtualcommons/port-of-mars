<template>
  <b-row class="w-100 m-0 tour-purchase-action">
    <!-- inventory -->
    <b-col cols="12" md="4" class="phase-panel px-1 mb-2 tour-inventory">
      <h2 class="phase-heading">Inventory</h2>
      <div class="mt-2 backdrop">
        <Inventory :isSelf="true" :hideCosts="true" />
      </div>
    </b-col>

    <!-- purchasable accomplishments -->
    <b-col cols="12" md="8" class="phase-panel px-1 tour-purchase">
      <h2 class="phase-heading">Purchasable Accomplishments</h2>
      <p v-if="sortedAccomplishments.length === 0" class="m-2">No accomplishments available.</p>
      <div v-else class="phase-card-list mt-2">
        <AccomplishmentCard
          v-for="accomplishment in sortedAccomplishments"
          :key="accomplishment.id"
          :accomplishment="accomplishment"
          :showCard="wasPurchased(accomplishment.id)"
          :enableModal="true"
          :type="cardType"
          @purchased="purchase(accomplishment)"
        />
      </div>
    </b-col>
  </b-row>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import AccomplishmentCard from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCard.vue";
import Inventory from "@port-of-mars/client/components/game/Inventory.vue";
import { AccomplishmentCardType } from "@port-of-mars/client/types/cards";
import { AccomplishmentData } from "@port-of-mars/shared/types";
import { canPurchaseAccomplishment } from "@port-of-mars/shared/validation";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";

@Component({
  components: {
    AccomplishmentCard,
    Inventory,
  },
})
export default class Purchase extends Vue {
  @Inject() readonly api!: GameRequestAPI;

  private sortedAccomplishments: AccomplishmentData[] = [];

  created() {
    const { accomplishments, inventory } = this.$tstore.getters.player;
    this.sortedAccomplishments = accomplishments.purchasable
      .slice()
      .sort(
        (a, b) =>
          Number(canPurchaseAccomplishment(b, inventory)) -
          Number(canPurchaseAccomplishment(a, inventory))
      );
  }

  /**
   * Get card type: default (0), purchase (1), discard (2)
   */
  get cardType(): AccomplishmentCardType {
    return AccomplishmentCardType.purchase;
  }

  /**
   * Asynchronously change accomplishment status to purchased.
   * @param id The ID number of an accomplishment.
   * > Hide accomplishments on client side when status changes
   * > Filter accomplishments by ID - if ID is not in the array, card has been purchased
   */
  wasPurchased(id: number): boolean {
    return Boolean(
      (this.$tstore.getters.player.accomplishments.purchasable as Array<AccomplishmentData>)
        .slice()
        .filter(accomplishment => accomplishment.id == id).length > 0
    );
  }

  purchase(accomplishment: AccomplishmentData) {
    this.api.purchaseAccomplishment(accomplishment);
  }
}
</script>
