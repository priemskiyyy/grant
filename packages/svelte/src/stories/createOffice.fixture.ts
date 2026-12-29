import { createTestGrant } from "@priemskiyyy/grant/mock";
import { resources } from "./office.fixture.js";

/** An office with somebody in it. */
export const createOffice = () =>
  createTestGrant(resources, { who: { id: "ada" } });
