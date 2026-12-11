<template>
  <div class="d-flex px-3 vfd-container">
    <VFDNumberDisplay
      :digits="2"
      :value="minutesRemaining"
      :blank="showBlank"
      variant="red"
      :size="size"
    />
    <span :style="{ fontSize: `${size}rem` }" class="vfd-text-glow vfd-red">:</span>
    <VFDNumberDisplay
      :digits="2"
      :value="secondsRemaining"
      :blank="showBlank"
      :padZeros="true"
      variant="red"
      :size="size"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import VFDNumberDisplay from "@port-of-mars/client/components/lite/VFDNumberDisplay.vue";

const props = withDefaults(
  defineProps<{ timeRemaining?: number; size?: number; showBlank?: boolean }>(),
  { timeRemaining: 0, size: 3, showBlank: false }
);

const secondsRemaining = computed(() => props.timeRemaining % 60);
const minutesRemaining = computed(() => Math.floor(props.timeRemaining / 60));
</script>
