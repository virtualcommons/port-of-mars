import { shallowMount } from "@vue/test-utils";
import { routeLocationKey } from "vue-router";
import App from "@port-of-mars/client/App.vue";

describe("App.vue", () => {
  it("renders", () => {
    const wrapper = shallowMount(App, {
      global: {
        provide: { [routeLocationKey as symbol]: { name: "Home", path: "/" } },
        stubs: ["BContainer", "BRow", "RouterView"],
      },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(["h-100", "bg"]));
    wrapper.unmount();
  });
});
