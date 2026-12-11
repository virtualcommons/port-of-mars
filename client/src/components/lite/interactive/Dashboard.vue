<template>
  <div class="interactive-game p-2">
    <div class="d-flex flex-wrap justify-content-around">
      <div v-for="(player, playerKey, index) in state.players" :key="playerKey">
        <OtherPlayers
          :index="index + 1"
          :isSelf="player.role === state.player.role"
          :player="player"
        />
      </div>
    </div>

    <div class="interactive-layout">
      <div class="interactive-main">
        <div class="d-flex flex-shrink-1 m-2 mt-3">
          <SegmentedBar
            :min="0"
            :max="60"
            :delta="pendingSystemHealthInvestment"
            v-model="state.systemHealth"
            label="System Health"
            class="flex-grow-1"
            variant="green"
            size="md"
            :helpText="systemHealthHelpText"
          />
        </div>
        <div class="interactive-status py-2">
          <div class="d-flex flex-column align-items-center mx-3">
            <h6 class="text-center">Round</h6>
            <div class="d-flex justify-content-center align-items-center">
              <div class="vfd-container p-2">
                <VFDNumberDisplay :digits="2" :value="state.round" variant="red" size="2" />
              </div>
              <h4 v-if="state.treatmentParams.isNumberOfRoundsKnown" class="mx-2">/</h4>
              <div v-if="state.treatmentParams.isNumberOfRoundsKnown" class="vfd-container p-2">
                <VFDNumberDisplay :digits="2" :value="state.maxRound" variant="red" size="2" />
              </div>
            </div>
          </div>
          <div class="d-flex flex-column align-items-center mx-3">
            <span class="badge bg-primary" :style="phaseLabel.style">
              <h6 class="text-center mb-0">{{ phaseLabel.label }}</h6>
            </span>
            <p v-if="state.activeCardId >= 0" class="text-center small text-muted">
              Deal with them before investing
            </p>
            <Clock
              v-if="state.activeCardId < 0 && !state.isRoundReportInProgress"
              :timeRemaining="state.timeRemaining"
              :showBlank="state.activeCardId >= 0"
              @extend="handleExtendTimer()"
              :timeExtensionUsed="state.timeExtensionUsed"
              :showExtendButton="!state.isRoundTransitioning"
            />
          </div>
          <div class="d-flex align-items-center">
            <div class="d-flex flex-column align-items-center">
              <h6 class="text-center"><b-icon-star></b-icon-star> Points</h6>
              <div class="vfd-container p-2">
                <VFDNumberDisplay
                  :digits="2"
                  :value="state.player.points"
                  variant="yellow"
                  size="2"
                />
              </div>
            </div>
            <div class="d-flex flex-column align-items-center ml-3">
              <h6 class="text-center"><b-icon-clock></b-icon-clock> Time Blocks</h6>
              <div class="vfd-container p-2">
                <VFDNumberDisplay
                  :digits="2"
                  :value="state.player.resources"
                  variant="blue"
                  size="2"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="interactive-actions">
          <div class="interactive-action d-flex flex-column">
            <div
              class="flex-grow-1 d-flex flex-column justify-content-center align-items-center"
              style="min-width: 0"
            >
              <div class="p-2">
                <transition
                  name="event-draw"
                  appear
                  mode="out-in"
                  @before-leave="onBeforeEventCardLeave"
                  @after-leave="onAfterEventCardLeave"
                >
                  <RoundReport
                    v-if="state.isRoundReportInProgress"
                    :players="state.players"
                    :lastRoundReport="state.lastRoundReport"
                    :selfPlayer="state.player"
                  />
                  <EventCard
                    v-else-if="state.activeCardId >= 0"
                    :key="`card-${activeCard.deckCardId}`"
                    class="w-100"
                    :event="activeCard"
                    style="max-width: 48rem; margin: 0 auto"
                    :showFlavorText="!state.heroOrPariah"
                  >
                    <div
                      v-if="isVotingEvent && activeCard?.requiresVote && !state.voteOutcomeText"
                      class="mt-2"
                    >
                      <div v-if="getVotingType === 'binary'" class="text-center">
                        <b-button-group size="md" class="w-100">
                          <b-button
                            variant="success"
                            @click="handleBinaryVote(true)"
                            :disabled="hasVoted"
                            :class="{ 'animate-flashing vfd-green': !hasVoted }"
                          >
                            {{ binaryAffirmativeLabel }}
                          </b-button>
                          <b-button
                            variant="danger"
                            @click="handleBinaryVote(false)"
                            :disabled="hasVoted"
                            :class="{ 'animate-flashing vfd-red': !hasVoted }"
                          >
                            {{ binaryNegativeLabel }}
                          </b-button>
                        </b-button-group>
                      </div>
                      <div v-else-if="getVotingType === 'role'" class="text-center">
                        <p v-if="state.heroOrPariah" class="text-muted mb-2">
                          vote for a {{ state.heroOrPariah }}
                        </p>
                        <div class="d-flex flex-wrap justify-content-center">
                          <b-button
                            v-for="role in getAvailableRoles"
                            :key="role"
                            class="m-1"
                            size="sm"
                            variant="primary"
                            @click="handleRoleVote(role)"
                            :disabled="hasVoted"
                            :class="{ 'animate-flashing vfd-yellow': !hasVoted }"
                          >
                            {{ role }}
                          </b-button>
                        </div>
                      </div>
                    </div>
                    <div v-if="state.voteOutcomeText" class="mt-2 text-center">
                      <span class="badge bg-warning">
                        <h6 class="mb-0 text-black text-wrap">{{ state.voteOutcomeText }}</h6>
                      </span>
                    </div>
                    <div
                      v-if="state.eventTimeTotal > 0 && !state.voteOutcomeText"
                      class="event-timer mt-2"
                    >
                      <b-progress
                        :value="state.eventTimeRemaining"
                        :max="state.eventTimeTotal"
                        variant="success"
                        height="0.75rem"
                      />
                    </div>
                  </EventCard>
                </transition>
                <div
                  v-if="!state.isRoundReportInProgress && state.activeCardId < 0 && !isCardLeaving"
                  class="flex-grow-1 d-flex align-items-center justify-content-center"
                >
                  <div class="w-100">
                    <p class="text-muted small mb-3 text-center">
                      Events will happen at the start of the next round
                    </p>
                    <div class="p-1 mb-2 small" style="flex: 0 0 auto">
                      <ThresholdInfo
                        :state="state"
                        :thresholdInformation="state.treatmentParams.thresholdInformation"
                        :normalizeThresholds="false"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="interactive-action d-flex flex-column">
            <div class="d-flex flex-column flex-grow-1 p-2">
              <div class="flex-grow-1">
                <Investment
                  :state="state"
                  v-model="pendingSystemHealthInvestment"
                  @invest="handleInvest"
                  helpText="Contribute time blocks to system health. Left over time blocks are earned as points."
                  buttonText="Invest"
                  :enableKeyboard="false"
                  :shouldFlashEachRound="false"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="interactive-chat">
        <LiteChat
          :messages="state.chatMessages"
          :chatEnabled="state.chatEnabled"
          :reminderText="$parent.shortTreatmentText"
        />
      </div>
    </div>
    <div
      v-if="state.visibleEventCards.length > 0"
      class="d-flex flex-wrap align-items-center cell-shrink"
    >
      <h6 class="mx-2 mb-0">Events this round</h6>
      <div class="d-flex flex-wrap align-items-stretch">
        <div
          v-for="e in state.visibleEventCards"
          :key="e.deckCardId || e.id"
          class="border d-flex align-items-center mr-2 mb-1 px-2 py-1"
          :class="e.expired ? 'border-0 text-muted' : 'border-primary text-primary'"
        >
          <h6 class="mb-0">
            {{ e.displayName }}
          </h6>
          <button
            type="button"
            class="event-help"
            :id="`event-popover-${e.deckCardId || e.id}`"
            :aria-label="`Details for ${e.displayName}`"
          >
            <b-icon-info-circle aria-hidden="true" />
          </button>
          <b-popover
            :target="`event-popover-${e.deckCardId || e.id}`"
            triggers="hover focus"
            placement="top"
          >
            <p class="mb-0 small">{{ e.effectText }}</p>
          </b-popover>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue, Watch } from "vue-property-decorator";
import { LiteGameRequestAPI } from "@port-of-mars/client/api/pomlite/multiplayer/request";
import { LiteGameClientState, LiteGamePlayerClientState } from "@port-of-mars/shared/lite";
import EventCard from "@port-of-mars/client/components/lite/EventCard.vue";
import LiteChat from "@port-of-mars/client/components/lite/LiteChat.vue";
import PlayerIndicators from "@port-of-mars/client/components/lite/PlayerIndicators.vue";
import SegmentedBar from "@port-of-mars/client/components/lite/SegmentedBar.vue";
import RoundReport from "@port-of-mars/client/components/lite/interactive/RoundReport.vue";
import Investment from "@port-of-mars/client/components/lite/Investment.vue";
import Clock from "@port-of-mars/client/components/lite/interactive/Clock.vue";
import ThresholdInfo from "@port-of-mars/client/components/lite/ThresholdInfo.vue";
import VFDNumberDisplay from "@port-of-mars/client/components/lite/VFDNumberDisplay.vue";
import HealthGained from "@port-of-mars/client/components/lite/HealthGained.vue";
import OtherPlayers from "@port-of-mars/client/components/lite/interactive/OtherPlayers.vue";
import { Role } from "@port-of-mars/shared/types";

@Component({
  components: {
    EventCard,
    LiteChat,
    PlayerIndicators,
    SegmentedBar,
    RoundReport,
    Investment,
    Clock,
    ThresholdInfo,
    VFDNumberDisplay,
    HealthGained,
    OtherPlayers,
  },
})
export default class Dashboard extends Vue {
  @Inject() readonly api!: LiteGameRequestAPI;
  @Prop() state!: LiteGameClientState;

  pendingSystemHealthInvestment = 0;
  systemHealthGained = 0;
  pointsGained = 0;
  votesReceived = 0;

  // inline voting state (moved from modal)
  selectedBinaryVote: boolean | null = null;
  selectedRole: Role | null = null;
  hasVoted = false;
  submittingVote = false;
  isCardLeaving = false;

  get activeCard() {
    return this.state.visibleEventCards.find(card => card.deckCardId === this.state.activeCardId);
  }

  get isProlificBaselineGame() {
    return this.state.type === "prolificBaseline";
  }

  get isVotingEvent() {
    if (!this.activeCard?.requiresVote || !this.state.votingInProgress) {
      return false;
    }
    // if event has affectedRole, only show voting to that role
    if (this.activeCard.affectedRole) {
      return this.state.player.role === this.activeCard.affectedRole;
    }
    // otherwise show voting to all players
    return true;
  }

  get getVotingType(): "binary" | "role" {
    if (this.activeCard?.codeName === "heroOrPariah") {
      // step 1: binary (hero/pariah), step 2: role selection
      return this.state.currentVoteStep === 1 ? "binary" : "role";
    }
    if (this.activeCard?.codeName === "compulsivePhilanthropy") {
      return "role";
    }
    return "binary";
  }

  get getAvailableRoles() {
    return Object.values(this.state.players).map(
      (player: LiteGamePlayerClientState) => player.role
    );
  }

  get binaryAffirmativeLabel() {
    switch (this.activeCard?.codeName) {
      case "heroOrPariah":
        return "Hero (gain)";
      default:
        return "Yes";
    }
  }

  get binaryNegativeLabel() {
    switch (this.activeCard?.codeName) {
      case "heroOrPariah":
        return "Pariah (lose)";
      default:
        return "No";
    }
  }

  get phaseLabel() {
    let label = "";
    let color = "";
    if (this.state.isRoundTransitioning) {
      label = "New round in";
      color = "var(--secondary)";
    } else if (this.state.activeCardId >= 0) {
      label = "Events active";
      color = "var(--warning)";
    } else if (this.state.isRoundReportInProgress) {
      label = "System Health Report";
      color = "var(--success)";
    } else {
      label = "Make an investment";
      color = "var(--primary)";
    }
    return {
      label,
      style: `background-color: ${color} !important; color: var(--dark) !important; margin-top: -5px; margin-bottom: 5px`,
    };
  }

  get systemHealthHelpText() {
    if (this.state.sandstormRoundsRemaining > 0) {
      return "[SANDSTORM ACTIVE] Forecasted system health loss: 25";
    }
    return "Forecasted system health loss: 15";
  }

  handleInvest(investment: number) {
    this.pointsGained = this.state.player.resources - investment;
    this.systemHealthGained = investment;
    this.api.invest(investment);
  }

  handleBinaryVote(vote: boolean) {
    if (!this.hasVoted) {
      this.selectedBinaryVote = vote;
      this.submitVote();
    }
  }

  handleExtendTimer(seconds = 10) {
    this.api.extendTimer();
  }

  handleRoleVote(role: Role) {
    if (!this.hasVoted) {
      this.selectedRole = role;
      this.submitVote();
    }
  }

  async submitVote() {
    if (this.submittingVote || this.hasVoted) return;
    this.submittingVote = true;
    try {
      if (this.getVotingType === "binary" && this.selectedBinaryVote !== null) {
        await this.api.submitVote({ binaryVote: this.selectedBinaryVote });
      } else if (this.getVotingType === "role" && this.selectedRole) {
        await this.api.submitVote({ roleVote: this.selectedRole });
      }
      this.hasVoted = true;
    } catch (error) {
      console.error("Vote submission error:", error);
    } finally {
      this.submittingVote = false;
    }
  }

  resetVotingState() {
    this.selectedBinaryVote = null;
    this.selectedRole = null;
    this.hasVoted = false;
    this.submittingVote = false;
  }

  @Watch("state.activeCardId")
  onActiveCardChanged() {
    this.resetVotingState();
  }

  @Watch("state.currentVoteStep")
  onVoteStepChanged() {
    // reset local voting state between steps so buttons enable correctly
    this.resetVotingState();
  }

  onBeforeEventCardLeave() {
    // avoid showing placeholder during leave animation
    this.isCardLeaving = true;
  }

  onAfterEventCardLeave() {
    this.isCardLeaving = false;
  }
}
</script>

<style lang="scss" scoped>
.interactive-layout,
.interactive-actions,
.interactive-status {
  display: grid;
  gap: 0.5rem;
}

.interactive-status {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  align-items: center;
  justify-items: center;
}

.interactive-main,
.interactive-action,
.interactive-chat {
  min-width: 0;
}

.interactive-action,
.interactive-chat {
  padding: 0.5rem;
  background: var(--light-shade-05);
}

.interactive-chat {
  height: clamp(18rem, 55dvh, 30rem);
}

.event-help {
  padding: 0.25rem;
  color: inherit;
  background: transparent;
  border: 0;
  min-width: 1.5rem;
  min-height: 1.5rem;
}

@media (min-width: 768px) {
  .interactive-actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 992px) {
  .interactive-layout {
    grid-template-columns: minmax(0, 3fr) minmax(14rem, 1fr);
  }
}

.event-timer .progress {
  background-color: transparent;
}

// card flip animation
.event-draw-enter-active,
.event-draw-leave-active {
  transition: transform 600ms ease;
  transform-style: preserve-3d;
}
.event-draw-enter {
  transform-origin: 50% 100%;
  transform: perspective(800px) rotateX(-90deg);
}
.event-draw-enter-to {
  transform: perspective(800px) rotateX(0deg);
}
.event-draw-leave-to {
  transform-origin: 50% 100%;
  transform: perspective(800px) rotateX(90deg);
}
@media (prefers-reduced-motion: reduce) {
  .event-draw-enter-active,
  .event-draw-leave-active {
    transition: none;
    transform: none;
  }
}
</style>
