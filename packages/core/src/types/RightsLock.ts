/** What every role may do, one entry for each fact. As JSON it is a file that a review can read, and that git compares line by line. */
export type RightsLock = { [fact: string]: string[] };
