<template>
  <div class="admin-layout">
    <!-- admin sidebar -->
    <b-nav pills class="sidebar" aria-label="Admin navigation">
      <b-nav-item class="nav-link" active-class="active" to="/admin/overview">
        Overview
      </b-nav-item>
      <b-nav-item class="nav-link" active-class="active" to="/admin/games"> Games </b-nav-item>
      <b-nav-item class="nav-link" active-class="active" to="/admin/rooms"> Activity </b-nav-item>
      <b-nav-item class="nav-link" active-class="active" to="/admin/reports"> Reports </b-nav-item>
      <b-nav-item class="nav-link" active-class="active" to="/admin/settings">
        Settings
      </b-nav-item>
      <b-nav-item class="nav-link" active-class="active" to="/admin/studies"> Studies </b-nav-item>
    </b-nav>
    <router-view class="admin-content backdrop" />
  </div>
</template>

<script lang="ts">
import { Component, Vue } from "vue-property-decorator";

@Component({})
export default class Admin extends Vue {}
</script>

<style lang="scss" scoped>
.admin-layout {
  display: grid;
  align-content: start;
  gap: 0.5rem;
}

.admin-content {
  min-width: 0;
}

.sidebar {
  align-content: start;
  padding: 0.5rem;

  .nav-link {
    color: var(--light-shade);
  }
}

@media (min-width: 768px) {
  .admin-layout {
    grid-template-columns: 9rem minmax(0, 1fr);
  }

  .sidebar {
    flex-direction: column;
  }
}
</style>
