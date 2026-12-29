import type { Ref } from "src/types/Ref";
import { isRecord } from "src/utils/isRecord";
import { isString } from "src/utils/isString";

export const isRef = (value: unknown): value is Ref =>
  isRecord(value) && isString(value.my) && Object.keys(value).length === 1;
