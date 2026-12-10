<template>
  <div class="player-dossier">
    <div class="dossier-profile">
      <div class="dossier-portrait" :style="indicatorStyle">
        <img :src="roleImage" :style="frameColor" alt="" />
      </div>
      <div>
        <p v-if="isSelf" class="mb-0">Your role</p>
        <p class="mb-0 font-weight-bold">{{ player.victoryPoints }} victory points</p>
      </div>
    </div>
    <div class="dossier-sections">
      <section class="backdrop p-2" aria-label="Inventory">
        <h3 class="dossier-heading dossier-inventory mb-2">Inventory</h3>
        <Inventory v-if="canViewPrivateInfo" :isSelf="false" :role="role" />
        <p v-else class="mb-0">This inventory is private.</p>
      </section>

      <section class="backdrop p-2" aria-label="Accomplishments">
        <h3 class="dossier-heading mb-2">Accomplishments</h3>
        <b-button-group size="sm" class="modal-view-switch w-100 mb-2">
          <b-button
            squared
            :pressed="accomplishmentType === 'purchasable'"
            :variant="accomplishmentType === 'purchasable' ? 'light' : 'outline-light'"
            @click="accomplishmentType = 'purchasable'"
          >
            Available
          </b-button>
          <b-button
            squared
            :pressed="accomplishmentType === 'purchased'"
            :variant="accomplishmentType === 'purchased' ? 'light' : 'outline-light'"
            @click="accomplishmentType = 'purchased'"
          >
            Acquired
          </b-button>
        </b-button-group>
        <p v-if="!canViewPrivateInfo && accomplishmentType === 'purchasable'" class="mb-0">
          Available accomplishments are private.
        </p>
        <p v-else-if="!accomplishmentCards.length" class="mb-0">
          No {{ accomplishmentType === "purchasable" ? "available" : "acquired" }} accomplishments.
        </p>
        <div v-else class="dossier-cards">
          <AccomplishmentCard
            v-for="accomplishment in accomplishmentCards"
            :key="accomplishment.id"
            :accomplishment="accomplishment"
            :acquired="accomplishmentType === 'purchased'"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Vue, Prop } from "vue-property-decorator";
import { Role } from "@port-of-mars/shared/types";
import Inventory from "@port-of-mars/client/components/game/Inventory.vue";
import AccomplishmentCard from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCard.vue";

@Component({
  components: {
    Inventory,
    AccomplishmentCard,
  },
})
export default class PlayerModal extends Vue {
  @Prop() role!: Role;
  accomplishmentType: "purchased" | "purchasable" = "purchased";

  get player() {
    return this.$tstore.state.players[this.role];
  }

  get isSelf() {
    return this.role === this.$tstore.getters.player.role;
  }

  get canViewPrivateInfo() {
    return this.isSelf || this.$tstore.getters.isUnderAudit;
  }

  get roleImage() {
    return this.$getAssetUrl(`characters/${this.role || "Researcher"}.png`);
  }

  get frameColor() {
    return { backgroundColor: `var(--color-${this.role || "Researcher"})` };
  }

  get indicatorStyle() {
    return { borderColor: this.player.ready ? "var(--green)" : `var(--color-${this.role})` };
  }

  get accomplishmentCards() {
    return this.player.accomplishments[this.accomplishmentType];
  }
}
</script>

<style scoped>
.modal-view-switch :deep(.btn.active) {
  color: var(--black);
}

.dossier-profile {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.dossier-portrait {
  flex: 0 0 3.5rem;
  aspect-ratio: 1;
  padding: 0.125rem;
  border: 2px solid;
  border-radius: 50%;
}

.dossier-portrait img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}

.dossier-sections,
.dossier-cards {
  display: grid;
  gap: 0.5rem;
}

.dossier-sections {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  align-items: start;
}

.dossier-cards {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  grid-auto-rows: 1fr;
}

.dossier-heading {
  font-size: 1rem;
  color: var(--light-accent);
}

.dossier-inventory {
  color: var(--trade-request-blue);
}
</style>
