<template>
  <LobbyLayout title="Tournament Lobby" help-initially-open>
    <b-row class="w-100 m-0" no-gutters>
      <b-col cols="12" md="8" class="mb-2 mb-md-0">
        <section
          id="rooms"
          class="content-container mr-md-3"
          aria-labelledby="waiting-room-heading"
        >
          <div class="tournament-queue p-2">
            <div class="d-flex flex-wrap justify-content-between align-items-baseline">
              <h2 id="waiting-room-heading" class="h6 mb-1">Waiting Room</h2>
              <span class="queue-count">
                {{ clients.length }} {{ clients.length === 1 ? "player" : "players" }} waiting
              </span>
            </div>
            <b-progress height="0.375rem" class="mb-2" :max="groupSize">
              <b-progress-bar
                variant="success"
                :value="Math.min(clients.length, groupSize)"
                aria-label="Players waiting for the next match"
              />
            </b-progress>
            <p class="mb-0 small">Matches start automatically in groups of {{ groupSize }}.</p>
          </div>
          <b-table
            dark
            responsive
            small
            show-empty
            class="m-0"
            :fields="clientFields"
            :items="clients"
          >
            <template #empty>No players in the waiting room yet.</template>
            <template #cell(username)="data">
              <b-icon-person-fill class="queue-icon" aria-hidden="true" />
              {{ data.item.username }}
            </template>
          </b-table>
        </section>
      </b-col>
      <b-col cols="12" md="4">
        <section class="tournament-chat content-container" aria-labelledby="room-chat-heading">
          <h2 id="room-chat-heading" class="h6 m-0 p-2">Room Chat</h2>
          <LobbyChat :messages="chatMessages" />
        </section>
      </b-col>
    </b-row>
  </LobbyLayout>
</template>

<script lang="ts">
import { Component, Provide, Inject, Vue } from "vue-property-decorator";
import { Client } from "colyseus.js";
import { applyLobbyResponses } from "@port-of-mars/client/api/lobby/response";
import { TournamentLobbyRequestAPI } from "@port-of-mars/client/api/lobby/request";
import { TOURNAMENT_LOBBY_NAME } from "@port-of-mars/shared/lobby";
import { GAME_PAGE, TOURNAMENT_DASHBOARD_PAGE } from "@port-of-mars/shared/routes";
import LobbyLayout from "@port-of-mars/client/components/lobby/LobbyLayout.vue";
import LobbyChat from "@port-of-mars/client/components/lobby/LobbyChat.vue";

@Component({
  components: {
    LobbyLayout,
    LobbyChat,
  },
})
export default class TournamentLobby extends Vue {
  @Inject() readonly $client!: Client;
  @Provide()
  get api() {
    return new TournamentLobbyRequestAPI(this.$ajax);
  }

  game = { name: GAME_PAGE };
  dashboard = { name: TOURNAMENT_DASHBOARD_PAGE };

  clientFields = [{ key: "username", label: "Player" }];

  get groupSize() {
    return this.$tstore.state.lobby.groupSize;
  }

  get clients() {
    return this.$tstore.state.lobby.clients;
  }

  get chatMessages() {
    return this.$tstore.state.lobby.chat;
  }

  async created() {
    const hasActiveGame = await this.api.hasActiveGame("tournament");
    if (hasActiveGame) {
      this.$router.push(this.game);
      return;
    }
    try {
      const room = await this.$client.joinOrCreate(TOURNAMENT_LOBBY_NAME);
      applyLobbyResponses(room, this, "tournament");
      this.api.connect(room);
    } catch (e) {
      this.$router.push(this.dashboard);
    }
  }

  beforeDestroy() {
    this.api.leave();
    this.$tstore.commit("RESET_LOBBY_STATE");
  }
}
</script>

<style lang="scss" scoped>
.tournament-queue {
  background-color: rgba($success, 0.16);
}

.queue-count {
  color: color-mix(in srgb, var(--green), var(--light-shade) 55%);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
}

.queue-icon,
.tournament-chat h2 {
  color: var(--trade-request-blue);
}

.tournament-chat h2 {
  background-color: rgba(101, 155, 232, 0.1);
}

.tournament-chat :deep(#messages:empty) {
  height: 0;
  padding: 0 !important;
}

.tournament-chat :deep(.form-inline) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem;
}

.tournament-chat :deep(.form-control) {
  width: 100%;
  margin-right: 0 !important;
}

.tournament-chat :deep(a) {
  color: var(--light-accent);
  text-decoration: underline;
}
</style>
