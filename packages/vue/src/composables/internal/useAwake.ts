import {
  getCurrentInstance,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  shallowRef,
} from "vue";
import type { ShallowRef } from "vue";

/** One for each component, so that its status is not awake before its rights. */
const parts = new WeakMap<object, ShallowRef<boolean>>();

/** Whether this component says what is true now. Before that it says what the server drew, or Vue would not find it. */
export const useAwake = (): ShallowRef<boolean> => {
  const part = getCurrentInstance();

  // What the server drew is there already, and Vue takes it over.
  if (part === null || part.vnode.el === null) {
    return shallowRef(true);
  }

  const known = parts.get(part);

  if (known !== undefined) {
    return known;
  }

  const isAwake = shallowRef(false);

  parts.set(part, isAwake);

  // Not `onMounted`: that waits for everything else in the same `Suspense`, and the buttons work already.
  onBeforeMount(async () => {
    await nextTick();
    isAwake.value = true;
  });

  // It leaves before it was ready, and a store that it began goes on without it.
  onBeforeUnmount(() => {
    isAwake.value = true;
  });

  return isAwake;
};
