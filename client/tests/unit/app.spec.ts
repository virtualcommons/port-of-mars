import { shallowMount } from "@vue/test-utils";
import { routeLocationKey } from "vue-router";
import App from "@port-of-mars/client/App.vue";

describe("App.vue", () => {
  it("renders", () => {
    const wrapper = shallowMount(App, {
      global: {
        provide: { [routeLocationKey as symbol]: { name: "Home", path: "/" } },
        stubs: ["RouterView"],
      },
    });
    expect(wrapper.find(".app-page").exists()).toBe(true);
    wrapper.unmount();
  });
});
