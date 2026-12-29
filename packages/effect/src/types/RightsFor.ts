import type { Resources } from "@priemskiyyy/grant";

/** Says in the type of an effect that it needs the rights of whoever asks. `provide` gives them. */
export type RightsFor<Rules extends Resources> = {
  service: "Grant";
  rules: Rules;
};
