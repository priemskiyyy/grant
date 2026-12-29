/** A body that is on its way until `finish`. Whoever sends it decides how long that takes. */
export const createSlowBody = (body: object) => {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const text = new TextEncoder().encode(JSON.stringify(body));

  return {
    init: { body: readable, duplex: "half" },
    /** Nobody takes the first letter before the server asks for the body. */
    isRead: writer.write(text.slice(0, 1)),
    finish: async () => {
      await writer.write(text.slice(1));
      await writer.close();
    },
  };
};
