/** Who uses the phone. The desk believes it, so that you can be anybody. Yours keeps a token here. */
export const session: { person: string | null } = { person: null };

export const setPerson = (who: string) => {
  session.person = who;
};
