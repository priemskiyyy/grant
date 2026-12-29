/** A name as it is, or in quotes when somebody could read two things in it. */
export const spell = (name: string): string => {
  if (/^[\w-]+$/.test(name)) {
    return name;
  }

  return JSON.stringify(name);
};
