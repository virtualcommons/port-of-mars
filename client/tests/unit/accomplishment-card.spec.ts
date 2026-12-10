import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, reactive } from "vue";
import { vi } from "vitest";
import AccomplishmentCard from "@port-of-mars/client/components/game/accomplishments/AccomplishmentCard.vue";
import { AccomplishmentCardType } from "@port-of-mars/client/types/cards";
import { defaultInventory, defaultPendingInvestment } from "@port-of-mars/shared/game/client/state";
import { AccomplishmentData } from "@port-of-mars/shared/types";

describe("AccomplishmentCard", () => {
  it("previews pending investments without modifying the player's inventory", async () => {
    const player = reactive({
      inventory: { ...defaultInventory(), science: 1 },
      pendingInvestments: defaultPendingInvestment(),
    });
    const accomplishment: AccomplishmentData = {
      ...defaultPendingInvestment(),
      science: 2,
      id: 1,
      role: "Researcher",
      label: "Archive the Settlement",
      flavorText: "",
      victoryPoints: 4,
      effect: "",
    };
    const fixture = defineComponent({
      setup: () => () => h(AccomplishmentCard, { accomplishment }),
    });
    const card = mount(fixture, {
      global: {
        renderStubDefaultSlot: true,
        provide: { api: {} },
        mocks: { $tstore: { getters: { player } }, $getAssetUrl: (path: string) => path },
        stubs: ["BContainer"],
      },
    });
    try {
      const cost = card.get(".accomplishment-cost .cost");
      expect(cost.attributes("title")).toBe("2 Science required, 1 available");

      player.pendingInvestments.science = 1;
      await nextTick();
      expect(player.inventory.science).toBe(1);
      expect(cost.attributes("title")).toBe("2 Science required");

      player.pendingInvestments.science = 0;
      await nextTick();
      expect(player.inventory.science).toBe(1);
      expect(cost.attributes("title")).toBe("2 Science required, 1 available");
    } finally {
      card.unmount();
    }
  });

  it("keeps the action in the layout while showing the discard confirmation", async () => {
    vi.useFakeTimers();
    const accomplishment: AccomplishmentData = {
      ...defaultPendingInvestment(),
      id: 1,
      role: "Curator",
      label: "Archive the Settlement",
      flavorText: "",
      victoryPoints: 4,
      effect: "",
    };
    const fixture = defineComponent({
      props: { showCard: { type: Boolean, default: true } },
      setup(props) {
        return () =>
          h(AccomplishmentCard, {
            accomplishment,
            type: AccomplishmentCardType.discard,
            showCard: props.showCard,
          });
      },
    });
    const card = mount(fixture, {
      global: {
        renderStubDefaultSlot: true,
        provide: { api: {} },
        mocks: {
          $tstore: {
            getters: {
              player: {
                inventory: defaultInventory(),
                pendingInvestments: defaultPendingInvestment(),
              },
            },
          },
        },
        stubs: ["BContainer", "BButton"],
      },
    });
    try {
      const action = card.get(".accomplishment-action b-button-stub").element;
      await card.setProps({ showCard: false });

      expect(card.get(".accomplishment-action b-button-stub").element).toBe(action);
      expect(action.classList.contains("invisible")).toBe(true);
      expect(card.get("[role=status]").text()).toBe("Discarded");
      await vi.advanceTimersByTimeAsync(5000);
      expect(card.isVisible()).toBe(false);
    } finally {
      card.unmount();
      vi.useRealTimers();
    }
  });
});
