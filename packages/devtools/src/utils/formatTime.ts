/** The time of the day in UTC, such as `10:02:01.000Z`. */
export const formatTime = (at: number) => new Date(at).toISOString().slice(11);
