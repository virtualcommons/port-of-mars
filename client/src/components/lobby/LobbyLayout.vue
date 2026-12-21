<template>
  <b-container fluid class="backdrop">
    <main class="mx-auto py-3 lobby-content">
      <div class="lobby-heading">
        <h1 class="mb-0">{{ title }}</h1>
        <b-link :to="manual" target="_blank" rel="noopener">Game Manual</b-link>
      </div>
      <Messages />
      <slot />
      <details class="lobby-help mt-3" :open="helpOpen" @toggle="updateHelpVisibility">
        <summary>How to Play</summary>
        <HelpPanel v-if="helpOpen" />
      </details>
    </main>
  </b-container>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { MANUAL_PAGE } from "@port-of-mars/shared/routes";
import HelpPanel from "./HelpPanel.vue";
import Messages from "@port-of-mars/client/components/global/Messages.vue";

const props = defineProps<{ title: string; helpInitiallyOpen?: boolean }>();
const manual = { name: MANUAL_PAGE };
const helpOpen = ref(props.helpInitiallyOpen);

function updateHelpVisibility(event: Event) {
  helpOpen.value = (event.currentTarget as HTMLDetailsElement).open;
}
</script>

<style lang="scss" scoped>
.lobby-content {
  max-width: 64rem;
  color: var(--light-shade);
}

.lobby-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin-bottom: 1rem;

  h1 {
    font-size: clamp(1.375rem, 3vw, 1.875rem);
    letter-spacing: normal;
  }

  a {
    color: var(--light-accent);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

.lobby-help {
  border-top: 1px solid var(--light-shade-25);
  border-bottom: 1px solid var(--light-shade-25);

  summary {
    padding: 0.625rem 0.25rem;
    font-weight: 700;
    cursor: pointer;
  }
}
</style>
