<template>
  <div class="player-hud">
    <div class="self-player">
      <Player />
      <HUDLeftButtons />
    </div>
    <div
      :inert="currentView === view.OtherPlayers ? null : ''"
      class="player-hud-pane tour-players backdrop"
    >
      <OtherPlayers
        v-for="player in otherPlayers"
        :key="player.role"
        :role="player.role"
        :ready="player.ready"
        :victoryPoints="player.victoryPoints"
      ></OtherPlayers>
    </div>
    <div :inert="currentView === view.Inventory ? null : ''" class="player-hud-pane backdrop">
      <Inventory :isSelf="true" :hideCosts="false" />
    </div>
    <div
      :inert="currentView === view.Accomplishments ? null : ''"
      class="player-hud-pane tour-active-accomplishments backdrop"
    >
      <AccomplishmentCard
        v-for="accomplishment in accomplishmentCards"
        :key="accomplishment.id"
        :accomplishment="accomplishment"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component } from "vue-property-decorator";
import Player from "@port-of-mars/client/components/game/static/panels/Player.vue";
import HUDLeftButtons from "@port-of-mars/client/components/game/HUDLeftButtons.vue";
import OtherPlayers from "@port-of-mars/client/components/game/static/panels/OtherPlayers.vue";
import Inventory from "@port-of-mars/client/components/game/Inventory.vue";
import AccomplishmentCard from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCard.vue";
import { HUDLeftView } from "@port-of-mars/shared/game/client/panes";
import { PlayerClientSet } from "@port-of-mars/shared/game/client/state";
import { Role } from "@port-of-mars/shared/types";

@Component({
  components: {
    Player,
    HUDLeftButtons,
    OtherPlayers,
    Inventory,
    AccomplishmentCard,
  },
})
export default class HUDLeft extends Vue {
  get currentView() {
    return this.$tstore.state.userInterface.hudLeftView;
  }

  get view() {
    return HUDLeftView;
  }

  get otherPlayers(): any {
    const otherPlayers: Partial<PlayerClientSet> = this.$tstore.getters.otherPlayers;
    return Object.keys(otherPlayers).reduce((prev, player) => {
      const role: Role = player as Role;
      const ready: boolean = otherPlayers[role]!.ready;
      const victoryPoints: number = otherPlayers[role]!.victoryPoints;
      prev.push({ role, ready, victoryPoints });
      return prev;
    }, [] as Array<{ role: Role; ready: boolean; victoryPoints: number }>);
  }

  get accomplishmentCards(): any {
    const player = this.$tstore.getters.player;
    return player ? player.accomplishments.purchasable : [];
  }
}
</script>

<style scoped>
.player-hud {
  display: grid;
  grid-template-columns: minmax(6.75rem, 2fr) minmax(0, 3fr);
  gap: 0.5rem;
  min-width: 0;
}

.self-player {
  grid-area: 1 / 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

/* Keep every view in the same grid cell so the tallest view sets the row height. */
.player-hud-pane {
  grid-area: 1 / 2;
  min-width: 0;
}

.player-hud-pane[inert] {
  visibility: hidden;
}

.tour-players {
  display: grid;
  align-content: center;
}

.tour-active-accomplishments {
  display: grid;
  grid-auto-rows: 1fr;
  align-content: start;
  gap: 0.25rem;
}
</style>
