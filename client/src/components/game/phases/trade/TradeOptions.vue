<template>
  <b-container no-gutters fluid class="h-100">
    <b-row align-v="stretch" align-h="center" class="h-100 w-100 text-center">
      <b-col
        v-for="resource in visibleResources"
        :key="resource"
        class="m-1 px-2 light-shade-05-border backdrop"
        style="border: 0.2rem solid var(--light-shade-25)"
        cols="3"
      >
        <b-col class="w-100 m-0 p-0" style="color: var(--dark-shade)">
          <p class="text-capitalize my-2" style="background-color: var(--light-shade)">
            {{ resource }}
          </p>
        </b-col>

        <b-row class="pb-2 pr-2">
          <b-img
            v-bind="mainProps"
            rounded="circle"
            :src="$getAssetUrl(`icons/${resource}.svg`)"
            :alt="resource"
            class="m-3"
          />
          <b-form-spinbutton
            :value="resources[resource]"
            :aria-label="resource"
            vertical
            size="sm"
            :disabled="!selectedPlayer"
            min="0"
            :max="isOffer ? playerInventory[resource] : 999"
            @input="setAmount(resource, $event)"
            class="mr-2"
          >
            <template #decrement>
              <b-icon-dash scale="1.00" color="white"></b-icon-dash>
            </template>
            <template #increment>
              <b-icon-plus scale="1.00" color="white"></b-icon-plus>
            </template>
          </b-form-spinbutton>
        </b-row>
      </b-col>
    </b-row>
  </b-container>
</template>

<script lang="ts">
import { Vue, Component, Prop } from "vue-property-decorator";
import { Resource, ResourceAmountData } from "@port-of-mars/shared/types";

@Component({})
export default class TradeOptions extends Vue {
  @Prop({ required: true }) mode!: "incoming" | "outgoing";
  @Prop({ required: true }) resources!: ResourceAmountData;

  mainProps = {
    center: true,
    fluid: true,
    blankColor: "#bbb",
    width: 50,
    height: 50,
  };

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
<style lang="scss" scoped>
.b-form-spinbutton.disabled,
.b-form-spinbutton.readonly {
  background-color: $dark-shade-75;
}
</style>
