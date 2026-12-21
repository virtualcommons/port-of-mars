<template>
  <LobbyLayout title="Free Play">
    <router-view
      @createRoom="createRoom"
      @joinRoom="joinRoom"
      @startSoloWithBots="startSoloWithBots"
    />
  </LobbyLayout>
</template>

<script lang="ts">
import { Component, Provide, Inject, Vue } from "vue-property-decorator";
import { Client, Room } from "colyseus.js";
import { applyLobbyResponses } from "@port-of-mars/client/api/lobby/response";
import { FreePlayLobbyRequestAPI } from "@port-of-mars/client/api/lobby/request";
import { AccountAPI } from "@port-of-mars/client/api/account/request";
import { FREE_PLAY_LOBBY_NAME } from "@port-of-mars/shared/lobby";
import { GAME_PAGE, CONSENT_PAGE } from "@port-of-mars/shared/routes";
import LobbyLayout from "@port-of-mars/client/components/lobby/LobbyLayout.vue";

@Component({
  components: {
    LobbyLayout,
  },
})
export default class FreePlayLobby extends Vue {
  @Inject() readonly $client!: Client;
  @Provide()
  get api() {
    return new FreePlayLobbyRequestAPI(this.$ajax);
  }
  accountApi!: AccountAPI;

  game = { name: GAME_PAGE };
  consent = { name: CONSENT_PAGE };

  async created() {
    this.accountApi = new AccountAPI(this.$store, this.$ajax);
    await this.checkCanPlay();
    const hasActiveGame = await this.api.hasActiveGame("freeplay");
    if (hasActiveGame) {
      this.$router.push(this.game);
    }
  }

  async checkCanPlay() {
    const data = await this.accountApi.authenticate();
    if (data) {
      if (!data.isVerified || !data.dateConsented) {
        this.$router.push(this.consent);
      }
    }
  }

  async createRoom() {
    const room = await this.$client.create(FREE_PLAY_LOBBY_NAME);
    await this.connectAndRedirect(room);
  }

  async joinRoom(roomId: string) {
    const room = await this.$client.joinById(roomId);
    await this.connectAndRedirect(room);
  }

  async startSoloWithBots() {
    await this.createRoom();
    this.api.startSoloWithBots();
  }

  async connectAndRedirect(room: Room) {
    this.$router.push({ name: "FreePlayLobbyRoom", params: { id: room.id } });
    applyLobbyResponses(room, this, "freeplay");
    this.api.connect(room);
  }
}
</script>
