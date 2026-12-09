import router from "@port-of-mars/client/router";
import store from "@port-of-mars/client/store";
import { initialUserState } from "@port-of-mars/shared/game/client/state";
import {
  CONSENT_PAGE,
  HOME_PAGE,
  LEADERBOARD_PAGE,
  LOGIN_PAGE,
  PROFILE_PAGE,
  PROLIFIC_SOLO_STUDY_PAGE,
} from "@port-of-mars/shared/routes";

describe("Vue Router", () => {
  it("initializes once and preserves guest and study redirects", async () => {
    const init = vi.spyOn(store, "dispatch").mockResolvedValue(null);
    try {
      await router.push({ name: PROFILE_PAGE });
      expect(router.currentRoute.value.name).toBe(LOGIN_PAGE);
      expect(init).toHaveBeenCalledExactlyOnceWith("init");

      await router.push({ name: HOME_PAGE });
      expect(router.currentRoute.value.name).toBe(HOME_PAGE);

      await router.push({ name: LEADERBOARD_PAGE, query: { showSolo: "true" } });
      expect(router.currentRoute.value.fullPath).toBe("/leaderboard?showSolo=true");

      const participant = {
        ...initialUserState,
        id: 1,
        username: "study-participant",
        prolificParticipantMode: "solo",
      };
      store.commit("SET_USER", participant);
      await router.push({ name: HOME_PAGE });
      expect(router.currentRoute.value.name).toBe(CONSENT_PAGE);

      store.commit("SET_USER", { ...participant, dateConsented: new Date() });
      await router.push({ name: HOME_PAGE });
      expect(router.currentRoute.value.name).toBe(PROLIFIC_SOLO_STUDY_PAGE);
    } finally {
      store.commit("SET_USER", initialUserState);
      init.mockRestore();
    }
  });
});
