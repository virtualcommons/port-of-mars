<template>
  <div class="gameboard bg-dark">
    <b-modal
      body-bg-variant="dark"
      body-text-variant="warning"
      centered
      no-close-on-backdrop
      no-close-on-esc
      no-enforce-focus
      header-bg-variant="dark"
      header-border-variant="dark"
      header-text-variant="warning"
      hide-footer
      hide-header-close
      title="Timeout Warning: Impending Bot Takeover"
      v-model="botWarning"
      variant="outline-warning"
    >
      <p>
        You have been inactive for at least four minutes. After five minutes a bot will takeover
        your player.
      </p>
      <b-button @click="resetBotWarning" block variant="warning">OK</b-button>
    </b-modal>
    <div class="gameboard-header">
      <ProfileMenu />
      <SystemHealth />
    </div>
    <div class="gameboard-content">
      <main class="gameboard-main">
        <section class="gameboard-panel p-2" aria-label="Players and round status">
          <HUD />
        </section>
        <section class="gameboard-phase gameboard-panel p-2" aria-label="Current phase">
          <PhaseSwitcher />
        </section>
      </main>
      <aside class="gameboard-communications" aria-label="Communications">
        <ChatMarsLog />
      </aside>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Inject, Vue } from "vue-property-decorator";
import HUD from "@port-of-mars/client/components/game/HUD.vue";
import PhaseSwitcher from "@port-of-mars/client/components/game/PhaseSwitcher.vue";
import ProfileMenu from "@port-of-mars/client/components/game/static/popups/ProfileMenu.vue";
import SystemHealth from "@port-of-mars/client/components/game/static/systemhealth/SystemHealth.vue";
import ChatMarsLog from "@port-of-mars/client/components/game/ChatMarsLog.vue";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";

@Component({
  components: {
    HUD,
    PhaseSwitcher,
    ProfileMenu,
    SystemHealth,
    ChatMarsLog,
  },
})
export default class GameboardContainer extends Vue {
  @Inject()
  api!: GameRequestAPI;

  get botWarning() {
    return this.$tstore.getters.player.botWarning;
  }

  resetBotWarning() {
    this.api.resetBotWarning();
  }
}
</script>

<style scoped>
.gameboard {
  min-height: 100vh;
  padding: 0.5rem clamp(0.5rem, 1.25vw, 1.25rem);
}

.gameboard-header,
.gameboard-main,
.gameboard-communications {
  min-width: 0;
}

.gameboard-header,
.gameboard-content,
.gameboard-main {
  display: grid;
  gap: 0.5rem;
}

.gameboard-header {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  margin-bottom: 0.5rem;
}

.gameboard-panel {
  border: 1px solid var(--light-shade-25);
}

.gameboard-phase {
  min-height: 12rem;
}

@media (min-width: 992px) {
  .gameboard-content {
    grid-template-columns: minmax(0, 1fr) minmax(14rem, 24%);
    align-items: start;
  }

  .gameboard-communications {
    position: sticky;
    top: 0.5rem;
    height: max(22rem, calc(100dvh - 4.5rem));
  }
}
</style>

<style lang="scss">
.border {
  border: 0.5rem solid $light-shade-25;
}

body {
  color: $light-shade;
}
</style>
