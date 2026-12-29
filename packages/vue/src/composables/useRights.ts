import { isSame } from "@priemskiyyy/grant";
import type { Rights } from "@priemskiyyy/grant";
import { useNow } from "src/composables/internal/useNow";
import type { RegisteredRules } from "src/types/RegisteredRules";
import { computed } from "vue";
import type { ComputedRef } from "vue";

const everything = (rights: Rights<RegisteredRules>): unknown => rights;

/**
 * What the person in front of the screen may do.
 *
 * With `select`, whoever reads it is told only when that answer changes. It may use props and refs, and follows them. Answers are compared by what they say, so a row of a long list keeps still while the others change.
 *
 * @example
 * ```vue
 * <script setup lang="ts">
 * const { folder } = defineProps<{ folder: Folder }>();
 * const decision = useRights((rights) => rights.folder.delete(folder));
 * </script>
 *
 * <template>
 *   <button :disabled="decision.status !== 'yes'">Delete</button>
 * </template>
 * ```
 */
export function useRights(): ComputedRef<Rights<RegisteredRules>>;

export function useRights<Selected>(
  select: (rights: Rights<RegisteredRules>) => Selected,
): ComputedRef<Selected>;

export function useRights(
  select: (rights: Rights<RegisteredRules>) => unknown = everything,
): ComputedRef<unknown> {
  const getNow = useNow("useRights()");
  const rights = computed(() => getNow().rights);

  return computed((before: unknown) => {
    const selected = select(rights.value);

    // The same object while it says the same, and then Vue tells nobody.
    if (isSame(before, selected)) {
      return before;
    }

    return selected;
  });
}
