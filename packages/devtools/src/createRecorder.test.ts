import { createRecorder } from "src/createRecorder";
import { describeRecording } from "src/describeRecording";
import {
  createOffice,
  EDITOR,
  LOCKED,
  MINE,
} from "src/stories/createOffice.fixture";
import { expect, test } from "vitest";

test("one text says who is here, with which roles, what was asked and what changed", async () => {
  const { grant, recorder, preview, clock, give, settle } = createOffice();

  const ask = () => {
    const { folder } = grant.rights.get();

    folder.read(MINE);
    folder.delete(MINE);
    folder.delete(LOCKED);
  };

  ask();
  clock.time += 1000;
  await grant.start({ who: "ada" });
  ask();
  clock.time += 1000;
  give(EDITOR, {
    role: { name: "Archive", can: ["folder.read", "folder.fly"] },
    on: { type: "folder", id: "f9" },
    until: clock.time + 60_000,
  });
  await settle();
  clock.time += 1000;
  expect(describeRecording(recorder.get())).toBe(`ada, revision 3, ready

Roles
  editor everywhere
  Archive (folder.read, folder.fly) on folder f9, until 2026-12-28T10:01:02.000Z, the code does not know folder.fly

Answers
  10:00:01.000Z  folder.delete f1  yes
  10:00:01.000Z  folder.delete f2  no, never locked
  10:00:01.000Z  folder.read f1  yes
  10:00:00.000Z  folder.delete f1  unknown rights  for a guest
  10:00:00.000Z  folder.delete f2  unknown rights  for a guest
  10:00:00.000Z  folder.read f1  unknown rights  for a guest

Changes
  10:00:02.000Z  given: Archive (folder.read, folder.fly) on folder f9, until 2026-12-28T10:01:02.000Z
  10:00:01.000Z  given: editor everywhere
  10:00:01.000Z  ada is here`);

  preview.see({ role: "viewer", on: "everywhere" });
  await settle();
  ask();
  recorder.clear();
  ask();

  expect(describeRecording(recorder.get())).toBe(`ada, revision 4, ready
The screen pretends: viewer everywhere. The server knows nothing of it.

Roles
  viewer everywhere

Answers
  10:00:03.000Z  folder.delete f1  no, needs editor
  10:00:03.000Z  folder.delete f2  no, needs editor
  10:00:03.000Z  folder.read f1  yes

Changes
  none`);
});

test("an answer that is another one now says what it was", async () => {
  const { grant, recorder, preview, clock, settle } = createOffice();

  await grant.start({ who: "ada" });
  grant.rights.get().folder.delete(MINE);
  preview.see();
  await settle();
  grant.rights.get().folder.delete(MINE);
  grant.rights.get().folder.delete(MINE);

  expect(recorder.get().answers).toEqual([
    {
      answer: {
        who: "ada",
        action: "folder.delete",
        on: "f1",
        decision: { status: "no", because: "role", needs: ["editor"] },
      },
      before: { status: "yes" },
      at: clock.time,
    },
  ]);
});

test("a server that is away for an hour is one line", async () => {
  const { grant, recorder, server, clock, settle } = createOffice();

  await grant.start({ who: "ada" });
  recorder.clear();
  server.fail(new Error("503"));
  await grant.refresh();
  clock.time += 1000;
  await grant.refresh();
  expect(describeRecording(recorder.get()).split("\n")[0]).toBe(
    "ada, revision 2, failed, try 2: 503",
  );
  server.fail(new Error("502"));
  await grant.refresh();
  expect(describeRecording(recorder.get())).toContain(`Changes
  10:00:01.000Z  could not load: 502
  10:00:00.000Z  could not load: 503`);
  server.change({ who: { id: "ada" }, held: [EDITOR] });
  await settle();
  await grant.refresh();

  expect(describeRecording(recorder.get())).toContain(`Changes
  10:00:01.000Z  loading works again
  10:00:01.000Z  could not load: 502`);
});

test("whoever signs in after a failure did not fail", async () => {
  const { grant, recorder, server, clock } = createOffice();

  server.fail();
  await grant.start({ who: "ada" });
  recorder.clear();
  await grant.start({ who: null });

  expect(recorder.get().changes).toEqual([
    { at: clock.time, type: "person", who: null },
  ]);
  expect(describeRecording(recorder.get())).toContain("a guest is here");
});

test("a role that is over says so", async () => {
  const { grant, recorder, clock, give, settle } = createOffice();

  give({ ...EDITOR, until: clock.time + 1000 });
  await grant.start({ who: "ada" });
  clock.time += 1000;
  await grant.refresh();
  await settle();

  expect(describeRecording(recorder.get())).toContain(
    "editor everywhere, until 2026-12-28T10:00:01.000Z, which is over",
  );
});

test("it rings once for a whole screen, after it, and not when nothing is new", async () => {
  const { grant, recorder, settle } = createOffice();

  await grant.start({ who: "ada" });
  await settle();

  const rings: string[] = [];
  const stop = recorder.subscribe(() => rings.push("ring"));
  const { folder } = grant.rights.get();

  folder.read(MINE);
  folder.delete(MINE);
  expect(rings).toEqual([]);
  await settle();
  expect(rings).toEqual(["ring"]);

  const before = recorder.get();

  folder.read(MINE);
  folder.delete(MINE);
  await settle();
  expect(rings).toEqual(["ring"]);
  expect(recorder.get()).toBe(before);

  stop();
  folder.delete(LOCKED);
  await settle();
  expect(rings).toEqual(["ring"]);
});

test("it keeps the newest, and what was asked last", async () => {
  const { grant } = createOffice();
  const recorder = createRecorder({ grant, length: 2 });

  await grant.start({ who: "ada" });

  const { folder } = grant.rights.get();

  folder.read(MINE);
  folder.read(LOCKED);
  folder.read(MINE);
  folder.delete(MINE);
  await grant.start({ who: null });

  expect(
    recorder
      .get()
      .answers.map(({ answer }) => `${answer.action} ${answer.on}`)
      .sort(),
  ).toEqual(["folder.delete f1", "folder.read f1"]);
  expect(recorder.get().changes.map(({ type }) => type)).toEqual([
    "person",
    "given",
  ]);
});

test("without a length it only knows how things are", async () => {
  const { grant } = createOffice();
  const recorder = createRecorder({ grant, length: 0 });

  await grant.start({ who: "ada" });
  grant.rights.get().folder.read(MINE);

  expect(recorder.get()).toMatchObject({
    who: "ada",
    answers: [],
    changes: [],
  });
});

test("after stop it hears nothing, and what it has stays", async () => {
  const { grant, recorder, preview, settle } = createOffice();

  await grant.start({ who: "ada" });
  grant.rights.get().folder.read(MINE);

  const before = recorder.get();

  recorder.stop();
  grant.rights.get().folder.delete(MINE);
  preview.see();
  await settle();

  expect(recorder.get()).toBe(before);
});

test("somebody without a role is a preview too", () => {
  const { recorder, preview } = createOffice();

  preview.see();

  expect(describeRecording(recorder.get())).toContain(
    "The screen pretends: somebody without a role.",
  );
});

test("something that is not saved yet has no id", async () => {
  const { grant, recorder } = createOffice();
  const draft = { ...MINE };

  Reflect.deleteProperty(draft, "id");
  await grant.start({ who: "ada" });
  grant.rights.get().folder.delete(draft);

  expect(describeRecording(recorder.get())).toContain(
    "folder.delete  unknown fields id",
  );
});
