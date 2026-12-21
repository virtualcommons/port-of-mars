<template>
  <div class="app-shell bg">
    <Navbar v-if="showNav" />
    <router-view class="app-page" :key="topLevelPath" />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import Navbar from "@port-of-mars/client/components/global/Navbar.vue";
import {
  GAME_PAGE,
  PROLIFIC_SOLO_STUDY_PAGE,
  PROLIFIC_MULTIPLAYER_STUDY_PAGE,
  PROLIFIC_INTERACTIVE_STUDY_PAGE,
} from "@port-of-mars/shared/routes";

const route = useRoute();
const fullScreenPages = new Set([
  GAME_PAGE,
  PROLIFIC_SOLO_STUDY_PAGE,
  PROLIFIC_MULTIPLAYER_STUDY_PAGE,
  PROLIFIC_INTERACTIVE_STUDY_PAGE,
]);
const topLevelPath = computed(() => route.path.split("/")[1]);
const showNav = computed(() => !fullScreenPages.has(String(route.name)));
</script>

<style lang="scss">
/* IMPORT BOOTSTRAP */
@import "./stylesheets/bootstrap-customize";
@import "~/bootstrap/scss/bootstrap";
@import "~/bootstrap-vue/src/index";

/* IMPORT ANIMATE.CSS (BASE) */
@import "~/animate.css/source/_base.css";

/* IMPORT SCSS */
@import "./stylesheets/main.scss";

#app {
  height: 100%;
}

.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-page {
  flex: 1 0 auto;
  width: 100%;
  min-width: 0;
}

.app-shell :where(a, button, input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--light-accent);
  outline-offset: 2px;
}

.bg {
  background-color: var(--dark-shade);
  background-size: cover;
}
</style>
