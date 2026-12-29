import type { Resource } from "src/types/Resource";

export type ParentOf<One extends Resource> = keyof NonNullable<One["inside"]> &
  string;
