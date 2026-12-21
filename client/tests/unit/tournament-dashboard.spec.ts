import { mount } from "@vue/test-utils";
import { vi } from "vitest";
import TournamentDashboard from "@port-of-mars/client/views/TournamentDashboard.vue";
import { GAME_PAGE } from "@port-of-mars/shared/routes";

const { hasActiveGame } = vi.hoisted(() => ({ hasActiveGame: vi.fn() }));

vi.mock("@port-of-mars/client/api/lobby/request", () => ({
  TournamentLobbyRequestAPI: class {
    hasActiveGame = hasActiveGame;
  },
}));

vi.mock("@port-of-mars/client/api/tournament/request", () => ({
  TournamentAPI: class {
    getInviteStatus = vi.fn().mockResolvedValue(null);
  },
}));

describe("Tournament dashboard", () => {
  it("sends a player with an active tournament game back to the game", async () => {
    hasActiveGame.mockResolvedValue(true);
    const push = vi.fn();
    const view = mount(TournamentDashboard, {
      global: {
        mocks: {
          $ajax: {},
          $router: { push },
          $settings: { CONTACT_EMAIL: "" },
          $tstore: { getters: {}, state: {} },
        },
        stubs: {
          Countdown: true,
          Messages: true,
          Schedule: true,
          TournamentOnboardingSteps: true,
        },
      },
    });
    try {
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(hasActiveGame).toHaveBeenCalledWith("tournament");
      expect(push).toHaveBeenCalledWith({ name: GAME_PAGE });
    } finally {
      view.unmount();
    }
  });
});
