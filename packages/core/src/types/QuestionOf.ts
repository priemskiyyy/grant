/** The question with this name. */
export type QuestionOf<
  Given,
  Name extends string,
> = Name extends `${infer Type}.${infer Action}`
  ? Type extends keyof Given
    ? Action extends keyof Given[Type]
      ? Given[Type][Action]
      : never
    : never
  : never;
