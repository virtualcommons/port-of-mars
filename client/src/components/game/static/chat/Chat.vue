<template>
  <div v-if="isChatAvailable" class="chat">
    <div ref="history" class="chat-history" role="log" aria-label="Chat messages" tabindex="0">
      <div class="chat-messages">
        <p v-if="readOnly && messages.length === 0" class="m-0">No chat history to display.</p>
        <p v-else-if="messages.length === 0" class="m-0">
          Chat is recorded. Follow the
          <a
            target="_blank"
            href="https://github.com/virtualcommons/port-of-mars/wiki/Port-of-Mars-Chat-Code-of-Conduct"
            >Port of Mars Code of Conduct</a
          >. Private messages are unavailable.
        </p>
        <ChatMessage
          v-for="message in messages"
          :key="message.dateCreated"
          :message="message"
          :showUsername="false"
        >
          <ReportButton v-if="reportable" :message="message" :showUsername="false" />
        </ChatMessage>
      </div>
    </div>
    <form v-if="!readOnly" class="chat-composer" @submit.prevent="submitToChat">
      <b-form-input
        v-model="pendingMessage"
        :readonly="isMuted"
        aria-label="Chat message"
        :placeholder="isMuted ? 'You are muted' : 'Message group'"
      />
      <b-button
        type="submit"
        variant="outline-light"
        aria-label="Send chat message"
        :disabled="isMuted || !pendingMessageCleaned"
      >
        <b-icon-cursor aria-hidden="true" />
      </b-button>
    </form>
  </div>
  <p v-else class="p-2 mb-0 text-center">Chat is disabled this round.</p>
</template>

<script lang="ts">
import { Vue, Prop, Component, Inject, Watch } from "vue-property-decorator";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import ChatMessage from "@port-of-mars/client/components/game/static/chat/ChatMessage.vue";
import ReportButton from "@port-of-mars/client/components/game/static/chat/ReportButton.vue";

@Component({
  components: {
    ChatMessage,
    ReportButton,
  },
})
export default class Chat extends Vue {
  @Inject({ default: null }) readonly api!: GameRequestAPI;

  @Prop({ default: false })
  readOnly!: boolean;

  @Prop({ default: true })
  reportable!: boolean;

  @Prop()
  messages!: any;

  pendingMessage: string = "";

  get pendingMessageCleaned(): string {
    return this.pendingMessage.trim().replace(/(\n)/gm, " ");
  }

  get isChatAvailable(): any {
    return this.$store.getters.isChatAvailable;
  }

  get isMuted() {
    return this.$store.getters.player.isMuted;
  }

  mounted() {
    this.scrollToLatest();
  }

  @Watch("messages.length")
  onMessageAdded() {
    const history = this.$refs.history as HTMLElement | undefined;
    if (history && history.scrollHeight - history.scrollTop - history.clientHeight <= 24) {
      this.$nextTick(this.scrollToLatest);
    }
  }

  scrollToLatest() {
    const history = this.$refs.history as HTMLElement | undefined;
    if (history) {
      history.scrollTop = history.scrollHeight;
    }
  }

  async submitToChat() {
    if (!this.isMuted && this.pendingMessageCleaned) {
      await this.api.sendChatMessage(this.pendingMessageCleaned);
      this.pendingMessage = "";
    }
  }
}
</script>

<style lang="scss" scoped>
.chat {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0.5rem;
  gap: 0.5rem;
}

.chat-history {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.chat-messages {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  justify-content: flex-end;
  overflow-wrap: anywhere;

  a {
    color: var(--light-accent);
    text-decoration: underline;
  }
}

.chat-composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.375rem;
}

.chat-composer input,
.chat-composer button {
  min-height: 2.75rem;
}
</style>
