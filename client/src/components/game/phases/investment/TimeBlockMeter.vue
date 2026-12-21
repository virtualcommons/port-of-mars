<template>
  <div
    class="status-o"
    role="meter"
    aria-label="Time blocks remaining"
    aria-valuemin="0"
    :aria-valuemax="totalTimeBlocks"
    :aria-valuenow="remainingTimeBlocks"
  >
    <div
      v-for="n in totalTimeBlocks"
      :key="n"
      class="progress"
      :class="{ spent: n > remainingTimeBlocks }"
    />
  </div>
</template>

<script lang="ts">
import { Vue, Component, Prop } from "vue-property-decorator";

@Component({})
export default class TimeBlockMeter extends Vue {
  @Prop({ default: 0 }) private remainingTimeBlocks!: number;
  @Prop({ default: 10 }) private totalTimeBlocks!: number;
}
</script>

<style lang="scss" scoped>
@import "@port-of-mars/client/stylesheets/game/phases/investment/TimeBlockMeter.scss";
</style>
