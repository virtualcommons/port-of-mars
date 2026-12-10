<template>
  <b-container class="h-100 p-0 m-0 bg" fluid>
    <b-row no-gutters class="h-100 w-100">
      <Navbar v-if="showNav"></Navbar>
      <router-view :class="bodyClass" :key="topLevelPath"></router-view>
    </b-row>
  </b-container>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import Navbar from "@port-of-mars/client/components/global/Navbar.vue";
import {
  GAME_PAGE,
  MANUAL_PAGE,
  HOME_PAGE,
  ABOUT_PAGE,
  PRIVACY_PAGE,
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
const scrollablePages = new Set([HOME_PAGE, ABOUT_PAGE, MANUAL_PAGE, PRIVACY_PAGE]);

const topLevelPath = computed(() => route.path.split("/")[1]);
const showNav = computed(() => !fullScreenPages.has(String(route.name)));
const isScrollable = computed(() => scrollablePages.has(String(route.name)));
const bodyClass = computed(() => ({
  "h-100": !isScrollable.value,
  "d-flex": !isScrollable.value,
  "flex-grow-1": !isScrollable.value,
  "h-auto": isScrollable.value,
  "body-content": showNav.value,
}));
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

.body-content {
  padding-top: 85px !important;
}

.bg {
  background-color: var(--dark-shade);
  background-size: cover;
}
</style>
