<template>
  <carousel-3d
    :perspective="35"
    :border="0"
    :width="250"
    :height="400"
    :autoplay="true"
    :autoplay-timeout="3000"
  >
    <slide :index="0">
      <img :src="$getAssetUrl(`images/character-Curator.png`)" alt="Curator" />
    </slide>
    <slide :index="1">
      <img :src="$getAssetUrl(`images/character-Entreprenuer.png`)" alt="Entrepreneur" />
    </slide>
    <slide :index="2">
      <img :src="$getAssetUrl(`images/character-Pioneer.png`)" alt="Pioneer" />
    </slide>
    <slide :index="3">
      <img :src="$getAssetUrl(`images/character-Politician.png`)" alt="Politician" />
    </slide>
    <slide :index="4">
      <img :src="$getAssetUrl(`images/character-Researcher.png`)" alt="Researcher" />
    </slide>
  </carousel-3d>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";
import { Carousel3d, Slide } from "vue-carousel-3d";

@Component({
  components: {
    Carousel3d,
    Slide,
  },
})
export default class Home extends Vue {}
</script>

<style lang="scss" scoped>
img {
  width: 250px;
  height: auto;
}

.carousel-3d-slide {
  background: transparent;
}
</style>
