<template>
  <b-container fluid class="px-0">
    <button
      v-b-modal="`${role}-modal`"
      type="button"
      class="player-score w-100 d-flex align-items-center px-2 py-1 text-left font-weight-bold"
    >
      <span class="player-portrait" :style="indicatorStyle">
        <img :src="playerRoleImage" :style="frameColor" alt="" class="d-block w-100 h-100" />
      </span>
      <span class="player-details">
        <span class="player-role d-block">{{ role }}</span>
        <span class="d-block">Score: {{ victoryPoints }}</span>
      </span>
    </button>
    <b-modal
      :id="`${role}-modal`"
      :title="`CONFIDENTIAL: ${role} Dossier`"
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
      <PlayerModal :role="role"></PlayerModal>
    </b-modal>
  </b-container>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue } from "vue-property-decorator";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import { Role } from "@port-of-mars/shared/types";
import PlayerModal from "@port-of-mars/client/components/game/modals/PlayerModal.vue";

@Component({
  components: {
    PlayerModal,
  },
})
export default class OtherPlayers extends Vue {
  @Inject() readonly api!: GameRequestAPI;
  @Prop() role!: Role;
  @Prop() ready!: boolean;
  @Prop() victoryPoints!: number;

  get frameColor(): object {
    return this.role
      ? { backgroundColor: `var(--color-${this.role})` }
      : { backgroundColor: `var(--color-Researcher)` };
  }

  get indicatorStyle() {
    return !this.ready
      ? { border: `0.125rem solid var(--color-${this.role})` }
      : { border: `0.125rem solid var(--green)` };
  }

  get playerRoleImage(): any {
    return this.role
      ? this.$getAssetUrl(`characters/${this.role}.png`)
      : this.$getAssetUrl(`characters/Researcher.png`);
  }
}
</script>

<style scoped lang="scss">
.player-score {
  gap: 0.5rem;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: $ruda;
  line-height: 1.25;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }
}

.player-portrait {
  flex: 0 0 2.125rem;
  padding: 0.125rem;
  aspect-ratio: 1;
  border-radius: 50%;

  img {
    border-radius: inherit;
    object-fit: cover;
  }
}

.player-details {
  min-width: 0;
  overflow-wrap: anywhere;
}

.player-role {
  font-size: 0.9375rem;
}

.player-details > :last-child {
  font-size: 0.8125rem;
}
</style>
