import { createDesk } from "src/stories/createDesk.fixture";
import type { Io } from "src/types/Io";
import { runCli } from "src/utils/runCli";
import { describe, expect, test } from "vitest";

type Desk = ReturnType<typeof createDesk>;

/** Types a line behind `grant`, and gives back what comes out. */
const type = async (
  line: string[],
  {
    desk = createDesk(),
    files = new Map<string, string>(),
    config = desk.config,
  }: { desk?: Desk; files?: Map<string, string>; config?: unknown } = {},
) => {
  const said = { out: "", err: "" };

  const io: Io = {
    out: (text) => {
      said.out += `${text}\n`;
    },
    err: (text) => {
      said.err += `${text}\n`;
    },
    load: async () => ({ default: config }),
    read: (file) => files.get(file) ?? null,
    write: (file, text) => {
      files.set(file, text);
    },
  };

  const code = await runCli(line, io);

  return { code, ...said, files, log: desk.log };
};

describe("grant list", () => {
  test("says what every role may do, and when", async () => {
    const { code, out } = await type(["list"]);

    expect(code).toBe(0);
    expect(out.trimEnd().split("\n")).toEqual([
      "ticket inside team         team is its id",
      "ticket.delete by admin     always",
      "ticket.note only read      admin",
      "ticket.read by admin       always",
      "ticket.read by agent       always",
      "ticket.reply by admin      always",
      "ticket.reply by agent      assignee is me, or team is my teams",
      'ticket.reply never closed  state is "closed"',
      "",
      "team.name only write  nobody",
      "team.read by member   always",
    ]);
  });

  test("says it of one resource, and for a program", async () => {
    const { out } = await type(["list", "team", "--json"]);

    expect(JSON.parse(out)).toEqual({
      "team.name only write": [],
      "team.read by member": ["always"],
    });
  });

  test("does not know every resource", async () => {
    const { code, err } = await type(["list", "tickets"]);

    expect(code).toBe(2);
    expect(err).toBe(
      'There is no resource "tickets". There is ticket, team.\n',
    );
  });
});

describe("grant why", () => {
  test("says every step of an answer", async () => {
    const { code, out } = await type(["why", "ada", "ticket.reply", "k3"]);

    expect(code).toBe(0);
    expect(out.trimEnd().split("\n")).toEqual([
      "no, never closed, for ada",
      "agent on team t1: yes",
      "  - assignee is me",
      "  + team is my teams",
      "never closed: forbids",
      '  + state is "closed"',
    ]);
  });

  test("asks for a guest, and for an object that is not there yet", async () => {
    const guest = await type(["why", "--guest", "ticket.read", "k1"]);

    expect(guest.out).toBe("no, role, for nobody\n");

    const row = await type([
      "why",
      "ada",
      "ticket.reply",
      "--row",
      '{"team":"t1"}',
    ]);

    expect(row.out.split("\n")[0]).toBe(
      "unknown fields assignee, state, id, for ada",
    );
  });

  test("gives every step to a program", async () => {
    const { out } = await type(["why", "ada", "ticket.read", "k1", "--json"]);

    expect(JSON.parse(out)).toMatchObject({
      decision: { status: "yes" },
      who: "ada",
    });
  });

  test.each([
    [["why"], "Who? Give an id, or --guest for nobody."],
    [["why", "ada"], 'There is no action "".'],
    [["why", "ada", "ticket.fly", "k1"], 'There is no action "ticket.fly".'],
    [["why", "ada", "ticket.read"], "Which ticket? Give its id"],
    [["why", "ada", "ticket.read", "k9"], "There is no ticket k9."],
    [["why", "ada", "team.read", "t1"], "Your config has no `find.team`"],
    [
      ["why", "ada", "ticket.read", "--row", "k1"],
      "--row is an object as JSON",
    ],
    [
      ["why", "ada", "ticket.read", "--row", "[]"],
      "--row is an object as JSON",
    ],
    [
      ["why", "ada", "ticket.read", "k1", "--row", '{"id":"k2"}'],
      "Either k1 or --row, and not both.",
    ],
    [["why", "--guest", "ada", "ticket.read"], 'There is no action "ada".'],
    [
      ["why", "--guest", "ticket.read", "k1", "k2"],
      '"k2" is one word too many for a guest, who has no id.',
    ],
  ])("%j: %s", async (line, expected) => {
    const { code, err, out } = await type(line);

    expect({ code, out }).toEqual({ code: 2, out: "" });
    expect(err).toContain(expected);
  });

  test("a database that is gone is no answer", async () => {
    const desk = createDesk();

    desk.database.fail(new Error("The disk is full."));

    const { code, err, log } = await type(["why", "ada", "ticket.read", "k1"], {
      desk,
    });

    expect(code).toBe(2);
    expect(err).toContain("The rights of ada could not be loaded.");
    expect(err).toContain("The disk is full.");
    expect(log).toEqual(["closed"]);
  });
});

describe("grant lock", () => {
  test("writes it down, and finds nothing new after that", async () => {
    const { files, code, out } = await type(["lock"]);

    expect(code).toBe(0);
    expect(out).toBe("Wrote 10 facts to grant.lock.json.\n");

    const again = await type(["lock", "--check"], { files });

    expect(again.code).toBe(0);
    expect(again.out).toContain("No problem was found.");
  });

  test("fails when somebody may do more than yesterday, and says that first", async () => {
    const { files } = await type(["lock"]);

    const lock = `${files.get("grant.lock.json")}`
      .replace('"ticket.delete by admin"', '"ticket.delete by owner"')
      .replace("assignee is me", "assignee is null")
      .replace(
        '"team.name only write": []',
        '"team.name only write": ["member"]',
      );

    const { code, out } = await type(["lock", "--check"], {
      files: new Map([["grant.lock.json", lock]]),
    });

    expect(code).toBe(1);
    expect(out.split("\n").slice(2, -1)).toEqual([
      "4 problems:",
      "",
      "  more: ticket.delete by admin: not there -> always",
      "  other: ticket.reply by agent: assignee is null, or team is my teams -> assignee is me, or team is my teams",
      "  less: team.name only write: member -> nobody",
      "  less: ticket.delete by owner: always -> not there",
    ]);
  });

  test("keeps it where the config says", async () => {
    const desk = createDesk();

    const { files } = await type(["lock"], {
      config: { ...desk.config, lock: "docs/rights.json" },
    });

    expect([...files.keys()]).toEqual(["docs/rights.json"]);
  });

  test("nothing to compare with is no good news", async () => {
    const { code, err } = await type(["lock", "--check"]);

    expect(code).toBe(2);
    expect(err).toContain("There is no grant.lock.json yet.");

    for (const text of ["<<<<<<< HEAD", "[]", '{"a":"b"}', '{"a":[1]}']) {
      const { err: other } = await type(["lock", "--check"], {
        files: new Map([["grant.lock.json", text]]),
      });

      expect(other).toContain("grant.lock.json is no lock.");
    }
  });
});

describe("grant attack", () => {
  test("sends everybody, and finds nothing on a good server", async () => {
    const { code, out, log } = await type(["attack"]);

    expect(code).toBe(0);
    expect(out).toMatch(/^Sent \d+ requests\.\n\nNo problem was found\.\n$/);
    expect(log).toEqual(["closed"]);
  });

  test("finds the route that forgot to ask", async () => {
    const { code, out } = await type(["attack", "ticket", "--json"], {
      desk: createDesk({ forgets: true }),
    });

    expect(code).toBe(1);
    expect(out).toContain('"a guest could delete k1"');
  });

  test("a server that breaks is no answer, and says where", async () => {
    const { config } = createDesk();

    const { code, err, out } = await type(["attack", "team"], {
      config: {
        ...config,
        attack: {
          team: {
            rows: [{ id: "t1", name: "Support" }],
            ask: () => {
              throw new Error("fetch failed");
            },
          },
        },
      },
    });

    expect({ code, out }).toEqual({ code: 2, out: "" });
    expect(err).toMatch(/^Error: fetch failed\n {4}at /);
  });

  test("nothing to ask is no good news", async () => {
    const { code, err } = await type(["stress", "team"]);

    expect(code).toBe(2);
    expect(err).toBe("Your config has no `stress` for team.\n");

    const empty = await type(["attack"], {
      config: { grant: createDesk().config.grant },
    });

    expect(empty.code).toBe(2);
    expect(empty.err).toBe(
      "Your config has no `attack`, so there is nothing to ask.\n",
    );
  });
});

describe("grant stress", () => {
  test("finds nothing on a good server", async () => {
    const { code, out } = await type(["stress", "--runs", "20"]);

    expect(code).toBe(0);
    expect(out).toContain("while they asked for ticket.");
  });

  test("finds a server that remembers, with the seed and the shortest history", async () => {
    const { code, out } = await type(["stress", "--seed", "7", "--json"], {
      desk: createDesk({ remembers: true }),
    });

    expect(code).toBe(1);

    expect(JSON.parse(out)).toEqual({
      types: ["ticket"],
      problems: [
        expect.stringMatching(
          /^\w+ could .+\nseed \d+, and the shortest history .+\n1\. /,
        ),
      ],
    });
  });
});

describe("grant plant", () => {
  test("tells what the attack does not notice", async () => {
    const desk = createDesk();
    const good = await type(["plant"], { desk });

    expect(good.out).toContain("No problem was found.");

    const [first] = desk.config.attack?.ticket?.rows ?? [];

    const { code, out } = await type(["plant", "ticket"], {
      config: {
        ...desk.config,
        attack: {
          ticket: { ...desk.config.attack?.ticket, rows: [first] },
        },
      },
    });

    expect(code).toBe(1);
    expect(out).toContain("ticket.reply by agent");
  });
});

describe("grant unknown", () => {
  test("finds the roles that nobody took out of the database", async () => {
    const { code, out } = await type(["unknown"]);

    expect(code).toBe(1);
    expect(out).toContain("Looked at 2 roles that people hold.");
    expect(out).toContain("ghost is not in the code, so it gives nothing");
  });

  test("nobody with a role is no good news", async () => {
    const { code, err } = await type(["unknown"], {
      config: { grant: createDesk().config.grant, held: () => [] },
    });

    expect(code).toBe(2);
    expect(err).toContain("`held` of your config gave no role at all");
  });

  test("needs a list of them", async () => {
    const { code, err } = await type(["unknown"], {
      config: { grant: createDesk().config.grant },
    });

    expect(code).toBe(2);
    expect(err).toContain("Your config has no `held`");
  });
});

describe("what somebody types", () => {
  test("--help shows every command", async () => {
    const { code, out } = await type(["--help"]);

    expect(code).toBe(0);
    expect(out).toContain(
      "grant why <person> <type.action> [id] [--guest] [--row]",
    );
    expect(out).toContain("grant lock [--check]");
  });

  test.each([
    [[], "What should it do?"],
    [["guard"], 'There is no command "guard".'],
    [["lock", "ticket"], '"ticket" is one word too many for lock.'],
    [["list", "--check"], "--check means nothing to list."],
    [["stress", "--runs", "many"], '--runs is a whole number, and not "many".'],
    [["stress", "--runs", "0"], "--runs has to be at least 1."],
    [["list", "--loud"], "Unknown option '--loud'"],
  ])("%j: %s", async (line, expected) => {
    const { code, err } = await type(line);

    expect(code).toBe(2);
    expect(err).toContain(expected);
    expect(err).toContain("Usage:");
  });

  test.each([
    [undefined],
    [{}],
    [{ grant: {} }],
    [{ grant: { resources: {} } }],
    [[]],
  ])("a config that is none: %j", async (config) => {
    const { code, err } = await type(["list"], { config: config ?? null });

    expect(code).toBe(2);
    expect(err).toContain("Your config has no Grant.");
  });

  test("a config for `require` is one as well", async () => {
    const { code } = await type(["list"], {
      config: { default: createDesk().config },
    });

    expect(code).toBe(0);
  });
});
