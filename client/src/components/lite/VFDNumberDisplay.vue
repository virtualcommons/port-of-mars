<!-- vacuum fluorescent display style numbers -->
<template>
  <div class="d-flex align-items-center position-relative">
    <div class="vfd-text-underlay" :style="textStyle">
      {{ underlay }}
    </div>
    <div
      class="vfd-text-glow d-flex justify-content-end"
      :class="`vfd-${variant}`"
      :style="textStyle"
    >
      {{ numberDisplay }}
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
    size?: number | string;
    variant?: "green" | "blue" | "red" | "yellow";
  }>(),
  { value: 0, padZeros: false, size: 3, variant: "green" }
);

// The display font renders "!" as a blank.
const numberDisplay = computed(() =>
  props.value.toString().padStart(props.digits ?? 0, props.padZeros ? "0" : "!")
);
const underlay = computed(() => "8".repeat(props.digits || numberDisplay.value.length));
const textStyle = computed(() => `font-size: ${props.size}rem;`);
</script>
