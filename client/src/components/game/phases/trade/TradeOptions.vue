<template>
  <div>
    <p v-if="!visibleResources.length" class="mb-0 small">No resources to offer.</p>
    <div v-for="resource in visibleResources" :key="resource" class="trade-option">
      <span class="trade-resource text-capitalize">
        <img :src="$getAssetUrl(`icons/${resource}.svg`)" width="20" height="20" alt="" />
        <span>{{ resource }}</span>
      </span>
      <b-form-spinbutton
        :value="resources[resource]"
        :aria-label="`${resource.charAt(0).toUpperCase() + resource.slice(1)} ${
          isOffer ? 'offered' : 'requested'
        }`"
        size="sm"
        inline
        :disabled="!selectedPlayer"
        :min="0"
        :max="isOffer ? playerInventory[resource] : 999"
        class="trade-stepper"
        @input="setAmount(resource, $event)"
      >
        <template #decrement><b-icon-dash class="text-light" /></template>
        <template #increment><b-icon-plus class="text-light" /></template>
      </b-form-spinbutton>
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop } from "vue-property-decorator";
import { Resource, ResourceAmountData } from "@port-of-mars/shared/types";

@Component({})
export default class TradeOptions extends Vue {
  @Prop({ required: true }) mode!: "incoming" | "outgoing";
  @Prop({ required: true }) resources!: ResourceAmountData;

  get isOffer() {
    return this.mode === "outgoing";
  }

  get visibleResources() {
    const resources = Object.keys(this.resources) as Resource[];
    return this.isOffer
      ? resources.filter(resource => this.playerInventory[resource] > 0)
      : resources;
  }

  get selectedPlayer() {
    return this.$tstore.state.ui.tradeData.recipient.role;
  }

  get playerInventory() {
    return this.$tstore.getters.player.inventory;
  }

  setAmount(resource: Resource, units: number) {
    if (this.selectedPlayer && Number.isInteger(units) && units !== this.resources[resource]) {
      this.$emit("update", { ...this.resources, [resource]: units });
    }
  }
}
</script>
<style scoped>
.trade-option,
.trade-resource {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.trade-option {
  justify-content: space-between;
  padding-block: 0.25rem;
  border-bottom: 1px solid var(--light-shade-25);
}

.trade-option:last-child {
  border-bottom: 0;
}

.trade-resource {
  min-width: 0;
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}

.trade-resource img {
  flex: none;
}

.trade-stepper {
  flex: 0 0 5.25rem;
}

.trade-stepper :deep(button) {
  flex: 0 0 1.5rem;
  padding-inline: 0;
}

.trade-stepper :deep(output) {
  min-width: 2rem;
}

.trade-stepper.disabled {
  background-color: var(--dark-shade);
}
</style>
