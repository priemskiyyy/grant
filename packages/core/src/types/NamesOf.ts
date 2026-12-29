/** The questions of rights by their whole names, such as `"ticket.reply"`. */
export type NamesOf<Given> = {
  [
    Type in keyof Given & string
  ]: `${Type}.${Exclude<keyof Given[Type] & string, "pick" | "fields" | "give">}`;
}[keyof Given & string];
