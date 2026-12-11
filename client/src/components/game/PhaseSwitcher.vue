<template>
  <div class="phase-switcher">
    <transition name="component-fade" mode="out-in">
      <component :is="phase[gamePhase]"></component>
    </transition>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Watch } from "vue-property-decorator";
import Invest from "@port-of-mars/client/components/game/phases/Investments.vue";
import Trade from "@port-of-mars/client/components/game/phases/Trades.vue";
import Purchase from "@port-of-mars/client/components/game/phases/Purchase.vue";
import Discard from "@port-of-mars/client/components/game/phases/Discard.vue";
import Events from "@port-of-mars/client/components/game/phases/Events.vue";
import Default from "@port-of-mars/client/components/game/phases/Default.vue";
import NewRound from "@port-of-mars/client/components/game/phases/NewRound.vue";
import { Phase } from "@port-of-mars/shared/types";

@Component({
  components: {
    NewRound,
    Trade,
    Purchase,
    Discard,
    Events,
    Invest,
    Default,
  },
})
export default class Phases extends Vue {
  get phase() {
    return Phase;
  }

  get gamePhase() {
    return this.$store.state.phase;
  }

  @Watch("gamePhase", { immediate: true })
  hideGameModal() {
    this.$root.$emit("bv::hide::modal", "gameModal");
  }
}
</script>

<style lang="scss" scoped>
:deep(.phase-panel) {
  min-width: 0;
}

:deep(.phase-card-list) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
  grid-auto-rows: 1fr;
  gap: 0.5rem;
}

:deep(.phase-heading) {
  margin: 0;
  padding: 0.5rem;
  background: var(--light-shade-05);
  color: var(--light-shade);
  border-bottom: 1px solid var(--light-shade-25);
  font-size: 1rem;
  font-weight: 700;
}

.component-fade-enter-active {
  animation: fade-in 0.15s ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .component-fade-enter-active {
    animation: none;
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
}
</style>
