import { mount } from "@vue/test-utils";
import { defineComponent, h, nextTick, reactive } from "vue";
import { vi } from "vitest";
import InfluencesSelect from "@port-of-mars/client/components/game/phases/events/events/views/InfluencesSelect.vue";
import { defaultInventory, defaultPendingInvestment } from "@port-of-mars/shared/game/client/state";

describe("Breakdown of Trust", () => {
  it("submits a full selection once when the player finishes allocating resources", async () => {
    const player = reactive({
      inventory: { ...defaultInventory(), science: 2 },
      pendingInvestments: defaultPendingInvestment(),
      ready: false,
      timeBlocks: 2,
    });
    const api = {
      investPendingTimeBlocks: () => {
        player.pendingInvestments.science = 2;
      },
      saveBreakdownOfTrust: vi.fn(),
      setPlayerReadiness: vi.fn(),
    };
    const investmentCard = defineComponent({
      name: "InvestmentCard",
      emits: ["update"],
      setup: () => () => h("button"),
    });
    const fixture = defineComponent({ setup: () => () => h(InfluencesSelect) });
    const view = mount(fixture, {
      global: {
        renderStubDefaultSlot: true,
        provide: { api },
        mocks: { $tstore: { getters: { player }, state: { role: "Researcher" } } },
        stubs: {
          BContainer: true,
          BRow: true,
          BCol: true,
          BButton: true,
          BAlert: true,
          BIconBag: true,
          BIconBagPlus: true,
          BIconBagCheckFill: true,
          InvestmentCard: investmentCard,
        },
      },
    });
    try {
      const event = view.findComponent({ name: "InfluencesSelect" });
      view.findComponent(investmentCard).vm.$emit("update", { name: "science", units: 2 });
      expect(player.pendingInvestments.science).toBe(2);
      event.vm.$forceUpdate();
      await nextTick();
      expect(api.saveBreakdownOfTrust).toHaveBeenCalledWith({
        ...defaultPendingInvestment(),
        science: 2,
      });

      player.inventory.finance = 1;
      event.vm.$forceUpdate();
      await nextTick();
      expect(view.findAll("button")).toHaveLength(2);
      expect(api.saveBreakdownOfTrust).toHaveBeenCalledTimes(1);
      expect(api.setPlayerReadiness).not.toHaveBeenCalled();
    } finally {
      view.unmount();
    }
  });
});
