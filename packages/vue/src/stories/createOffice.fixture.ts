import { createTestGrant } from "@priemskiyyy/grant/mock";
import { mount } from "@vue/test-utils";
import { GrantProvider } from "src/context/GrantProvider";
import { resources } from "src/stories/office.fixture";
import { h } from "vue";
import type { Component, VNodeChild } from "vue";

/** An office and a place in it for a screen. */
export const createOffice = () => {
  const office = createTestGrant(resources, { who: { id: "ada" } });

  const show = (screen: Component | (() => VNodeChild)) =>
    mount(() => h(GrantProvider, { grant: office.grant }, () => h(screen)));

  return { ...office, show };
};
