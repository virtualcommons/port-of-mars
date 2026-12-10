<template>
  <b-row class="w-100 m-0 report tour-report">
    <!-- system health information -->
    <b-col cols="12" md="6" class="phase-panel px-1 mb-2 tour-report-hint">
      <!-- header -->
      <h2 class="phase-heading">System Health Summary</h2>
      <!-- text info -->
      <div class="mt-2 p-2 backdrop">
        <template v-if="isFirstRound">
          <h3 class="my-2">
            System Health
            <b-badge :variant="systemHealthBadgeVariant(nextRoundSystemHealth)">{{
              nextRoundSystemHealth
            }}</b-badge>
          </h3>
          <p class="my-2 lead tour-wear-tear">
            Welcome to Mars! Each round, System Health degrades by
            <b-badge variant="danger">{{ systemHealthMaintenanceCost }}</b-badge>
            due to standard wear and tear.
          </p>
          <p>
            System Health at the start of this round was
            <b-badge variant="success">100</b-badge>. After the costs of standard wear and tear,
            current System Health is <b-badge variant="success">{{ nextRoundSystemHealth }}</b-badge
            >.
          </p>
        </template>
        <template v-else>
          <h3 class="my-2">
            System Health
            <b-badge :variant="systemHealthBadgeVariant(nextRoundSystemHealth)">
              {{ nextRoundSystemHealth }}
            </b-badge>
          </h3>
          <ul class="pl-0 mb-2">
            <li>
              In the previous round you invested
              <b class="highlighted-number">{{ yourSystemHealthContributions }} System Health</b>.
            </li>
            <li>
              The rest of your group invested
              <b class="highlighted-number">
                {{ otherPlayerSystemHealthContributions }} System Health</b
              >.
            </li>
            <li>
              Total contributions:
              <b class="highlighted-number"
                >{{ totalSystemHealthGroupContributions }} System Health</b
              >
            </li>
            <li>
              Average contributions:
              <b class="highlighted-number">{{ averageContribution }} System Health</b>
            </li>
            <li v-if="systemHealthAccomplishmentPurchasesCost < 0">
              Purchased Accomplishments last round cost:
              <b class="highlighted-number"
                >{{ systemHealthAccomplishmentPurchasesCost }} System Health</b
              >.
            </li>
            <li v-if="systemHealthMarsEventsCost < 0">
              Mars Events cost:
              <b class="highlighted-number">{{ systemHealthMarsEventsCost }} System Health</b>
            </li>
            <li>
              Standard Wear and Tear cost:
              <b class="highlighted-number">{{ systemHealthMaintenanceCost }} System Health</b>.
            </li>
          </ul>
          <h4>Upcoming System Health</h4>
          <h4>
            <b-badge class="health-calculation" :variant="systemHealthBadgeVariant(systemHealth)">
              {{ upcomingSystemHealthCalculation }}
            </b-badge>
          </h4>
        </template>
      </div>
    </b-col>
    <!-- system health report -->
    <b-col cols="12" md="6" class="phase-panel px-1 tour-contribute">
      <!-- header -->
      <h2 class="phase-heading">System Health Report</h2>
      <div class="mt-2 backdrop">
        <b-table-lite
          :fields="tabularContributionFields"
          :items="tabularContributions"
          table-class="contribution-table"
          fixed
          small
          bordered
          dark
          striped
          responsive
        />
        <b-table-lite
          v-if="purchases.length > 0"
          :fields="purchaseFields"
          :items="purchases"
          table-class="purchase-table"
          fixed
          small
          bordered
          dark
          striped
          responsive
        />
      </div>
    </b-col>
  </b-row>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";
import _ from "lodash";

@Component
export default class NewRound extends Vue {
  systemHealthBadgeVariant(systemHealth: number) {
    if (systemHealth >= 65) {
      return "success";
    } else if (systemHealth >= 35) {
      return "warning";
    } else {
      return "danger";
    }
  }

  get currentRound() {
    return this.$tstore.state.round;
  }

  get systemHealthMaintenanceCost(): number {
    return this.roundIntroduction.systemHealthMaintenanceCost;
  }

  get roundIntroduction() {
    return this.$tstore.state.roundIntroduction;
  }

  get priorSystemHealth() {
    return this.roundIntroduction.systemHealthAtStartOfRound;
  }

  get systemHealth() {
    return this.$tstore.getters.systemHealth;
  }

  get role() {
    return this.$tstore.getters.player.role;
  }

  get nextRoundSystemHealth() {
    // FIXME: figure out a way to make this clearer
    return _.clamp(this.systemHealth + this.systemHealthMaintenanceCost, 0, 100);
  }

  get isFirstRound() {
    return this.$tstore.getters.isFirstRound;
  }

  get averageContribution() {
    return this.totalSystemHealthGroupContributions / 5;
  }

  get yourSystemHealthContributions() {
    return this.systemHealthGroupContributions.get(this.role) ?? 0;
  }

  get otherPlayerSystemHealthContributions() {
    return this.totalSystemHealthGroupContributions - this.yourSystemHealthContributions;
  }

  get totalSystemHealthGroupContributions() {
    return _.sum(Array.from(this.systemHealthGroupContributions.values()));
  }

  get systemHealthGroupContributions() {
    return this.roundIntroduction.systemHealthGroupContributions;
  }

  get purchaseFields() {
    return [
      { key: "name", label: "Purchased Accomplishment" },
      { key: "victoryPoints" },
      { key: "systemHealthModification", label: "System Health" },
    ];
  }

  get purchases() {
    return this.roundIntroduction.accomplishmentPurchases;
  }

  get systemHealthAccomplishmentPurchasesCost() {
    return _.sum(this.purchases.map(p => p.systemHealthModification));
  }

  get upcomingSystemHealthCalculation() {
    let calculation = `${this.priorSystemHealth} + ${this.totalSystemHealthGroupContributions}`;
    if (this.systemHealthAccomplishmentPurchasesCost < 0) {
      calculation = calculation.concat(
        ` - ${Math.abs(this.systemHealthAccomplishmentPurchasesCost)}`
      );
    }
    if (this.systemHealthMarsEventsCost < 0) {
      calculation = calculation.concat(` - ${Math.abs(this.systemHealthMarsEventsCost)}`);
    }
    return calculation.concat(
      ` = ${this.systemHealth} - ${Math.abs(this.systemHealthMaintenanceCost)} = ${
        this.nextRoundSystemHealth
      }`
    );
  }

  get tabularContributionFields() {
    return [
      { key: "role", label: "Source" },
      { key: "label", label: "Description" },
      { key: "value", label: "System Health", class: "text-right" },
    ];
  }

  get tabularContributions() {
    const items = [
      {
        label: "Prior System Health",
        role: "System",
        value: this.priorSystemHealth,
      },
      {
        label: "Group Contributions",
        role: "Players",
        value: this.totalSystemHealthGroupContributions,
      },
    ];
    if (this.systemHealthAccomplishmentPurchasesCost !== 0) {
      items.push({
        role: "Players",
        label: "Accomplishments that cost System Health",
        value: this.systemHealthAccomplishmentPurchasesCost,
      });
    }
    items.push(...this.systemHealthMarsEvents);
    items.push({
      role: "System",
      label: "Wear and Tear",
      value: this.systemHealthMaintenanceCost,
    });
    items.push({
      label: "Upcoming System Health",
      role: "System",
      value: this.nextRoundSystemHealth,
    });
    const isUnderAudit = this.$tstore.getters.isUnderAudit;
    if (isUnderAudit) {
      items.splice(2, 0, ...this.playerContributionAuditInfo());
    }
    // Next Round System Health = Previous System Health + Group Contributions - Wear and Tear
    return items;
  }

  get systemHealthMarsEvents() {
    return this.roundIntroduction.systemHealthMarsEvents.map(
      ({ label, systemHealthModification }) => ({
        label,
        role: "Mars Event",
        value: systemHealthModification,
      })
    );
  }

  get systemHealthMarsEventsCost() {
    return _.sum(this.systemHealthMarsEvents.map(e => e.value));
  }

  playerContributionAuditInfo(): Array<{ label: string; role: string; value: number }> {
    const contributions: ReturnType<typeof this.playerContributionAuditInfo> = [];
    this.systemHealthGroupContributions.forEach((investment: number, role: string) => {
      contributions.push({
        label: "System Health",
        role,
        value: investment,
      });
    });
    return contributions;
  }
}
</script>

<style lang="scss" scoped>
.report {
  color: white;
}

.report h3 {
  font-size: 1.375rem;
}

.report h4 {
  font-size: 1rem;
}

.highlighted-number {
  color: var(--light-accent);
}

.health-calculation {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}

.tour-contribute :deep(table) {
  overflow-wrap: anywhere;
}

.tour-contribute :deep(th:last-child) {
  width: 25%;
}

:deep(.contribution-table th:first-child) {
  width: 30%;
}

:deep(.purchase-table th:first-child) {
  width: 50%;
}
</style>
