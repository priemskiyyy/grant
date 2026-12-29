/** One element with what is in it. */
export const create = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  {
    className = "",
    label,
  }: {
    className?: string;
    /** What a screen reader says. */
    label?: string;
  } = {},
  children: (Node | string)[] = [],
) => {
  const element = document.createElement(tag);

  element.className = className;
  element.append(...children);

  if (label !== undefined) {
    element.setAttribute("aria-label", label);
  }

  return element;
};
