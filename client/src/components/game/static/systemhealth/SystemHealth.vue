<template>
  <div class="tour-system-health health-strip">
    <img :src="$getAssetUrl('icons/systemHealth.svg')" width="24" height="24" alt="" />
    <h2 class="health-label mb-0">System Health</h2>
    <StatusBar
      role="meter"
      aria-label="System Health"
      :aria-valuenow="systemHealth"
      aria-valuemin="0"
      aria-valuemax="100"
      class="health-meter"
      :setWidth="systemHealth"
    />
    <strong class="health-value">{{ systemHealth }}</strong>
  </div>
</template>

<script lang="ts">
import { Vue, Component } from "vue-property-decorator";
import StatusBar from "./StatusBar.vue";

@Component({
  components: {
    StatusBar,
  },
})
export default class SystemHealth extends Vue {
  get systemHealth() {
    return this.$tstore.state.systemHealth;
  }
}
</script>

<style scoped>
.health-strip {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}

.health-label {
  font-size: clamp(0.875rem, 2vw, 1.125rem);
  white-space: nowrap;
}

.health-meter {
  flex: 1;
  min-width: 0;
}

.health-value {
  font-size: 1.125rem;
  font-variant-numeric: tabular-nums;
}
</style>
