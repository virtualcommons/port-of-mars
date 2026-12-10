<!-- vacuum fluorescent display style numbers -->
<template>
  <div class="vfd-number-display" :style="{ fontSize: `${size}rem` }">
    <div class="vfd-text-underlay" aria-hidden="true">
      {{ underlay }}
    </div>
    <div class="vfd-text-glow" :class="`vfd-${variant}`">
      {{ blank ? "" : numberDisplay }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    value?: number | string;
    digits?: number;
    padZeros?: boolean;
    blank?: boolean;
    size?: number | string;
    variant?: "green" | "blue" | "red" | "yellow";
  }>(),
  { value: 0, padZeros: false, size: 3, variant: "green" }
);

const numberDisplay = computed(() => {
  const value = props.value.toString();
  return props.padZeros ? value.padStart(props.digits ?? 0, "0") : value;
});
const underlay = computed(() => "8".repeat(props.digits || numberDisplay.value.length));
</script>

<style scoped>
.vfd-number-display {
  display: grid;
}

.vfd-text-underlay,
.vfd-text-glow {
  grid-area: 1 / 1;
}
</style>
