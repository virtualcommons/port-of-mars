<template>
  <div class="chat-report">
    <p class="mb-1 font-weight-bold">Selected chat message</p>
    <div class="m-0">
      <ChatMessage :message="message" :showUsername="showUsername" class="mx-0" />
    </div>
    <div>
      <p class="mt-2 mb-1">
        If you believe this message violates our
        <b-button variant="link" class="px-0" v-b-toggle="'coc-collapse'">
          code of conduct
        </b-button>
        please submit this report to our administrators.
      </p>
      <b-collapse id="coc-collapse" class="p-2 backdrop">
        <ul class="mb-0">
          <li>Abstain from personal attacks or harassment</li>
          <li>
            Abstain from using profanity or offensive language when communicating with your fellow
            participants
          </li>
          <li>Only communicate with other participants via the chat options within the game</li>
        </ul>
      </b-collapse>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Vue, Prop, Inject } from "vue-property-decorator";
import { ChatMessageData } from "@port-of-mars/shared/types";
import { GameRequestAPI } from "@port-of-mars/client/api/pom/game/request";
import ChatMessage from "@port-of-mars/client/components/game/static/chat/ChatMessage.vue";

@Component({
  components: {
    ChatMessage,
  },
})
export default class ReportModal extends Vue {
  @Inject() readonly api!: GameRequestAPI;
  @Prop() message!: ChatMessageData;
  @Prop({ default: false })
  showUsername!: boolean;
}
</script>

<style lang="scss" scoped>
.chat-report {
  color: var(--light-shade);
}

.chat-report :deep(.btn-link) {
  color: var(--light-accent);
  text-decoration: underline;
}

ul {
  list-style: circle !important;
  padding-left: 2rem;
}
</style>
