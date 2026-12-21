<template>
  <div class="vfd-container px-3 pt-3">
    <div v-if="label">
      <h4 class="mb-0">{{ label }}</h4>
    </div>
    <div class="d-flex align-items-center flex-row">
      <button
        v-if="asInput"
        type="button"
        aria-label="Decrease investment"
        :disabled="disabled || localValue <= min"
        class="vfd-button segment-button mr-2"
        @click="localValue--"
      >
        <b-icon icon="dash-lg" scale="1.2" />
      </button>
      <div class="segment-track d-flex flex-grow-1">
        <div v-for="index in max" :key="index" :class="getSegmentClass(index)" aria-hidden="true" />
        <input
          v-if="asInput"
          v-model.number="localValue"
          class="segment-input"
          type="range"
          :aria-label="label || 'System Health investment'"
          :min="min"
          :max="max"
          :disabled="disabled"
        />
      </div>
      <button
        v-if="asInput"
        type="button"
        aria-label="Increase investment"
        :disabled="disabled || localValue >= max"
        class="vfd-button segment-button ml-2"
        @click="localValue++"
      >
        <b-icon icon="plus-lg" scale="1.2" />
      </button>
      <VFDNumberDisplay
        :value="customTextDisplay || value"
        :digits="2"
        class="ml-2"
        :size="numberSize"
        :variant="variant"
      />
    </div>
    <p v-if="helpText" class="text-muted small mb-0 py-2">{{ helpText }}</p>
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop } from "vue-property-decorator";
import VFDNumberDisplay from "@port-of-mars/client/components/lite/VFDNumberDisplay.vue";

@Component({
  components: {
    VFDNumberDisplay,
  },
})
export default class SegmentedBar extends Vue {
  @Prop({ default: 0 }) min!: number;
  @Prop() max!: number;
  @Prop({ default: false }) asInput!: boolean;
  @Prop({ default: false }) disabled!: boolean; // keep input mode but temporarily disable
  @Prop({ default: 0 }) readonly value!: number;
  @Prop({ default: 0 }) delta!: number;
  @Prop({ default: "" }) segmentClass!: string;
  @Prop({ default: "" }) label!: string;
  @Prop({ default: "lg" }) size!: "sm" | "md" | "lg";
  @Prop({ default: "green" }) variant!: "green" | "blue" | "red" | "yellow";
  @Prop({ default: "" }) customTextDisplay!: string;
  @Prop({ default: "" }) helpText!: string;

  get localValue(): number {
    return this.value;
  }

  set localValue(value: number) {
    if (!this.disabled && value >= this.min && value <= this.max) {
      this.$emit("input", value);
    }
  }

  sizeMap = {
    sm: 1,
    md: 2,
    lg: 3,
  };

  get numberSize(): number {
    return this.sizeMap[this.size] || 3;
  }

  getSegmentClass(index: number): string[] {
    return [
      "segment",
      `vfd-${this.variant}`,
      this.size,
      this.segmentClass,
      this.getGlowClass(index),
    ];
  }

  getGlowClass(index: number): string {
    const dimStart = this.value + this.delta;
    const minDim = Math.min(this.value, dimStart);
    const maxDim = Math.max(this.value, dimStart);
    if (index <= minDim) {
      return "vfd-bg-glow";
    } else if (index <= maxDim) {
      return "vfd-bg-glow-dim";
    } else {
      return "vfd-bg-underlay";
    }
  }
}
</script>

<style lang="scss" scoped>
.segment-track {
  position: relative;
  min-width: 0;

  &:focus-within {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
}

.segment-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
  touch-action: pan-y;

  &:disabled {
    cursor: default;
  }
}

.segment-button {
  flex: 0 0 2.75rem;
  min-height: 2.75rem;

  &:disabled {
    opacity: 0.45;
  }
}

.segment {
  flex: 1;
  min-width: 0;
  border-radius: 1px;
  &.sm {
    height: 1rem;
    margin: 0.1rem;
  }
  &.md {
    height: 2rem;
    margin: 0.15rem;
  }

  &.lg {
    height: 3rem;
    margin: 0.2rem;
  }
}
@media (max-width: 575px) {
  .segment.md,
  .segment.lg {
    margin-inline: 0.05rem;
  }
}
</style>
