<template>
  <div class="player-profile">
    <button v-b-modal="`${role}-modal`" type="button" class="tour-profile">
      <span class="player-portrait" :style="indicatorStyle">
        <img :src="roleImage" :style="frameColor" alt="" />
      </span>
      <span class="d-block text-capitalize">{{ role }}</span>
      <span class="d-block small">Your score: {{ playerScore }}</span>
    </button>
    <!-- modal -->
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
  </div>
</template>

<script lang="ts">
import { Vue, Component, Inject } from "vue-property-decorator";
import { Role } from "@port-of-mars/shared/types";
import { TutorialAPI } from "@port-of-mars/client/api/tutorial/request";
import PlayerModal from "@port-of-mars/client/components/game/modals/PlayerModal.vue";
@Component({
  components: {
    PlayerModal,
  },
})
export default class Player extends Vue {
  @Inject()
  readonly api!: TutorialAPI;

  get role(): Role {
    return this.$tstore.state.role;
  }

  get playerScore(): number {
    return this.role ? this.$tstore.state.players[this.role].victoryPoints : 0;
  }

  get playerReady() {
    return this.$store.getters.player.ready;
  }

  get frameColor(): object {
    return this.role
      ? { backgroundColor: `var(--color-${this.role})` }
      : { backgroundColor: `var(--color-Researcher)` };
  }

  get indicatorStyle() {
    return !this.playerReady
      ? { border: `0.25rem solid var(--color-${this.role})` }
      : { border: `0.25rem solid var(--green)` };
  }

  get roleImage(): any {
    return this.role
      ? this.$getAssetUrl(`characters/${this.role}.png`)
      : this.$getAssetUrl(`characters/Researcher.png`);
  }
}
</script>

<style scoped lang="scss">
.player-profile {
  width: 100%;
}

.tour-profile {
  width: 100%;
  padding: 0.25rem;
  background: transparent;
  border: 0;
  color: inherit;
  line-height: 1.3;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.player-portrait {
  display: block;
  margin: 0 auto 0.25rem;
  width: min(100%, 4.75rem);
  aspect-ratio: 1;
  padding: 0.125rem;
  border-radius: 50%;

  img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: cover;
  }
}
</style>
