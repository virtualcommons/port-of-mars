<template>
  <div class="communications tour-split-chat-log">
    <b-button-group aria-label="Communications view">
      <b-button
        v-for="option in [view.Chat, view.MarsLog, view.Split]"
        :key="option"
        squared
        :aria-pressed="currentView === option"
        @click="switchCurrentView(option)"
      >
        {{ viewLabels[option] }}
      </b-button>
    </b-button-group>
    <div class="communication-panes">
      <div
        v-show="currentView === view.MarsLog || currentView === view.Split"
        class="communication-pane tour-log-view"
      >
        <MarsLog :logs="logs" />
      </div>
      <div
        v-show="currentView === view.Chat || currentView === view.Split"
        class="communication-pane tour-chat"
      >
        <Chat :messages="messages" />
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Inject } from "vue-property-decorator";
import Chat from "@port-of-mars/client/components/game/static/chat/Chat.vue";
import MarsLog from "@port-of-mars/client/components/game/MarsLog.vue";
import { ChatMarsLogView } from "@port-of-mars/shared/game/client/panes";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";

@Component({
  components: {
    Chat,
    MarsLog,
  },
})
export default class ChatMarsLog extends Vue {
  @Inject() readonly api!: GameRequestAPI;

  get currentView() {
    return this.$tstore.state.userInterface.chatMarsLogView;
  }

  get view() {
    return ChatMarsLogView;
  }

  get messages() {
    return this.$tstore.state.messages;
  }

  get logs() {
    return this.$tstore.getters.logs;
  }

  viewLabels = {
    [ChatMarsLogView.Chat]: "Chat",
    [ChatMarsLogView.MarsLog]: "Mars Log",
    [ChatMarsLogView.Split]: "Split",
  };

  switchCurrentView(view: ChatMarsLogView) {
    this.api.setChatMarsLogView(view);
  }
}
</script>

<style scoped lang="scss">
.communications,
.communication-panes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 0;
}

.communications {
  height: 100%;
}

.communication-panes {
  flex: 1;
}

.communication-pane {
  min-height: 0;
  border: 1px solid var(--light-shade-25);
}

@media (max-width: 991px) {
  .communication-pane :deep(.chat-history),
  .communication-pane :deep(.scroll-to-recent) {
    max-height: 20rem;
  }
}

@media (min-width: 992px) {
  .communication-pane {
    flex: 1 1 0;
  }
}

button {
  flex: 1 1 0;
  min-height: 2.75rem;
  padding: 0.375rem;
  background: var(--light-shade-05);
  border-color: var(--light-shade-25);
  color: var(--light-shade);
  font-weight: 700;

  &[aria-pressed="true"] {
    background: var(--light-shade);
    color: var(--dark-shade);
  }
}
</style>
