import { mount } from "@vue/test-utils";
import Clock from "@port-of-mars/client/components/lite/Clock.vue";

describe("Clock", () => {
  it("keeps minutes, padded seconds, and blank digits in sync with its props", async () => {
    const clock = mount(Clock, { props: { timeRemaining: 65 } });
    const digits = () => clock.findAll("div.vfd-text-glow").map(digit => digit.text());

    expect(digits()).toEqual(["1", "05"]);

    await clock.setProps({ timeRemaining: 59 });
    expect(digits()).toEqual(["0", "59"]);

    await clock.setProps({ timeRemaining: 6005 });
    expect(digits()).toEqual(["100", "05"]);

    await clock.setProps({ showBlank: true });
    expect(digits()).toEqual(["", ""]);
    expect(clock.findAll(".vfd-text-underlay").map(digit => digit.text())).toEqual(["88", "88"]);
    clock.unmount();
  });
});
