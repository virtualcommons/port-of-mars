<template>
  <div class="game-hud">
    <HUDLeft />
    <HUDRight />
  </div>
</template>

<script lang="ts">
import { Vue, Component } from "vue-property-decorator";
import HUDLeft from "@port-of-mars/client/components/game/HUDLeft.vue";
import HUDRight from "@port-of-mars/client/components/game/HUDRight.vue";

@Component({
  components: {
    HUDLeft,
    HUDRight,
  },
})
export default class HUD extends Vue {}
</script>

<style scoped>
.game-hud {
  display: grid;
  align-items: start;
  gap: 0.5rem;
}

@media (min-width: 768px) {
  .game-hud {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
