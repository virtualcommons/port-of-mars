<template>
  <div class="lobby-help-content">
    <div>
      <p>
        Each round of a game consists of multiple phases for investing, trading with other players,
        purchasing accomplishments, and reacting to Mars Events. Your goal is to score victory
        points through accomplishments, while maintaining the vital infrastructure keeping the
        community alive by investing in system health.
      </p>

      <p class="mb-0">
        Individual choices, collective actions, and chance will affect the outcome of the game.
      </p>
    </div>
    <div>
      <b-embed
        id="tutorialVideo"
        type="iframe"
        aspect="16by9"
        title="Port of Mars tutorial video"
        :src="$settings.TUTORIAL_VIDEO_URL"
        allowfullscreen
      ></b-embed>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.lobby-help-content {
  display: grid;
  gap: 0.75rem 1.5rem;
  padding: 0.25rem 0.25rem 1rem;

  @media (min-width: 768px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 22rem);
  }
}
</style>
