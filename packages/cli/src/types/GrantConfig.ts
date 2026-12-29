import type { Grant, Held, Resources, RowOf } from "@priemskiyyy/grant";
import type {
  AttackFieldsOptions,
  AttackListOptions,
  AttackOptions,
  StressOptions,
} from "@priemskiyyy/grant/testing";

type Found<Row> = Row | null | undefined;

/** What `grant.config.ts` says about your app. Only `grant` has to be there: every command says what else it needs. */
export type GrantConfig<Rules extends Resources = Resources> = {
  /** The Grant of your server. `grant why` loads the rights of a person with its adapter. */
  grant: Grant<Rules>;
  /** Finds an object by its id, for `grant why`. */
  find?: {
    [Type in keyof Rules & string]?: (
      id: string,
    ) => Found<RowOf<Rules[Type]>> | Promise<Found<RowOf<Rules[Type]>>>;
  };
  /** For `grant attack` and `grant plant`: the options of `attack`, for each type. */
  attack?: {
    [Type in keyof Rules & string]?: AttackOptions<Rules, Type>;
  };
  /** Also for `grant attack`: the options of `attackList`, for the lists that you make with `where()`. */
  attackList?: {
    [Type in keyof Rules & string]?: AttackListOptions<Rules, Type>;
  };
  /** Also for `grant attack`: the options of `attackFields`, for objects with locked fields. */
  attackFields?: {
    [Type in keyof Rules & string]?: AttackFieldsOptions<Rules, Type>;
  };
  /** For `grant stress`: the options of `stress`, for each type. */
  stress?: {
    [Type in keyof Rules & string]?: StressOptions<Rules, Type>;
  };
  /** What `grant plant` missed, that you have looked at, and that changes nothing. */
  except?: { [Type in keyof Rules & string]?: string[] };
  /** Every role that is written down in your database, for `grant unknown`. */
  held?: () => Held[] | Promise<Held[]>;
  /** Where `grant lock` keeps what every role may do. `grant.lock.json` without it. */
  lock?: string;
  /** Runs at the end, whatever happened. */
  close?: () => void | Promise<void>;
};
