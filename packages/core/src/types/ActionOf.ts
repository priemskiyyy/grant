import type { Resource } from "src/types/Resource";

export type ActionOf<One extends Resource> = One["can"][number];
