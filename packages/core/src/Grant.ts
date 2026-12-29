import { GrantError } from "src/errors/GrantError";
import { createIsolate } from "src/living/createIsolate";
import { createNews } from "src/living/createNews";
import { createStore } from "src/living/createStore";
import { getDiagnostics } from "src/living/getDiagnostics";
import { getPatience } from "src/living/getPatience";
import { isSame } from "src/living/isSame";
import { listUnknown } from "src/living/listUnknown";
import { readAnswer } from "src/living/readAnswer";
import { readFirst } from "src/living/readFirst";
import { refuseRights } from "src/living/refuseRights";
import { readPerson } from "src/living/readPerson";
import { wait } from "src/living/wait";
import { createRights } from "src/rights/createRights";
import { isLive } from "src/rights/isLive";
import { readResources } from "src/rules/readResources";
import type { Adapter } from "src/types/Adapter";
import type { AdapterAnswer } from "src/types/AdapterAnswer";
import type { Answer } from "src/types/Answer";
import type { Diagnostics } from "src/types/Diagnostics";
import type { GrantOptions } from "src/types/GrantOptions";
import type { Held } from "src/types/Held";
import type { Listed } from "src/types/Listed";
import type { Living } from "src/types/Living";
import type { Loaded } from "src/types/Loaded";
import type { ObservableValue } from "src/types/ObservableValue";
import type { Outcome } from "src/types/Outcome";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";
import type { Resources } from "src/types/Resources";
import type { Rights } from "src/types/Rights";
import type { Status } from "src/types/Status";
import { isString } from "src/utils/isString";

const nothingToStop = () => {};

// One object each, so nobody hears the same status twice.
const IDLE: Status = { status: "idle" };
const LOADING: Status = { status: "loading" };
const READY: Status = { status: "ready" };

/** Lists every resource. The rules were read before, and `Rules` is their type. */
function listResources<Rules extends Resources>(plans: Plan[]): Listed<Rules>[];
function listResources(plans: Plan[]): object[] {
  return plans.map(({ type, can, roles }) => ({
    type,
    can: [...can],
    roles: [...roles.keys()].filter((role) => role !== "anyone"),
  }));
}

/**
 * Who may do what, and why not. The rules are written once, and the server, the database and the button ask the same ones.
 *
 * In an app it is one for the whole app: `start` says who is there, and `rights` follows. On a server it has nobody of its own: ask `for` one person, or `with` what you have.
 *
 * @example
 * ```ts
 * export const grant = new Grant({ resources, adapter });
 *
 * await grant.start({ who: session.user.id });
 *
 * grant.rights.get().ticket.reply(ticket); // { status: "yes" }
 * ```
 */
export class Grant<const Rules extends Resources> {
  /** Your rules, as you gave them. */
  resources: Rules;
  /** What the person of this app may do. `get()` gives the same object until something changed, and a new one after it. */
  rights: ObservableValue<Rights<Rules>>;
  /** How the loading goes. To show something or not, ask the rights: they are `unknown` while nobody knows. */
  status: ObservableValue<Status>;
  /** What is known right now, for an inspector or a log. It has ids and no content. */
  diagnostics: ObservableValue<Diagnostics>;
  /** Every answer that this Grant gives, also those of `for` and `with`. For devtools, and for a list of who was refused what. A mistake in your listener does not change an answer, and `onError` hears of it. */
  answers: {
    subscribe: (listener: (answer: Answer) => unknown) => () => void;
  };

  #plans: Plan[];
  #adapter: Adapter<Rules> | undefined;
  #now: () => number;
  #isolate: ReturnType<typeof createIsolate>;
  #news: ReturnType<typeof createNews<Answer>>;
  #store: ReturnType<typeof createStore<Living<Rules>>>;

  // One for each person who was here. What belongs to an older one is stopped, and not heard.
  #abort = new AbortController();
  // Every load has a number, and only the newest one says how it goes.
  #loads = 0;
  #stopListening = nothingToStop;
  #stopRetry = nothingToStop;
  #stopWaiting = nothingToStop;
  /** When the next role is over. */
  #end = Infinity;
  /** Who the answers are about. The first one says so, because an app may ask with an email and get an id back. */
  #id: string | null = null;

  constructor({
    resources,
    adapter,
    now = Date.now,
    onError,
  }: GrantOptions<Rules>) {
    this.resources = resources;
    this.#plans = readResources(resources);
    this.#adapter = adapter;
    this.#now = now;
    this.#isolate = createIsolate(onError);
    this.#news = createNews(this.#isolate);
    this.#store = createStore(this.#getNobody(), this.#isolate);
    this.rights = this.#store.select(({ rights }) => rights);
    this.status = this.#store.select(({ status }) => status);
    this.answers = { subscribe: this.#news.subscribe };

    const seen = new WeakMap<Living<Rules>, Diagnostics>();

    this.diagnostics = this.#store.select((living) => {
      const diagnostics = seen.get(living) ?? getDiagnostics(living);

      seen.set(living, diagnostics);

      return diagnostics;
    });
  }

  /**
   * The rights of somebody, from what you have in your hands: on a server, in a test, or to show a screen as somebody else sees it.
   *
   * @throws {GrantError} `"bad rights"` when it does not say who holds what.
   *
   * @example
   * ```ts
   * grant.with({ who: { id: "ada" }, held: [{ role: "viewer", on: "everywhere" }] });
   * ```
   */
  with(loaded: Loaded<Rules>): Rights<Rules> {
    return this.#createRights(readPerson(loaded));
  }

  /** The rights before anything is known. Every answer is `unknown`. */
  blank(): Rights<Rules> {
    return this.#createRights(null);
  }

  /**
   * The rights of one person for one request on a server, from the adapter. `null` is a guest.
   *
   * @example
   * ```ts
   * const outcome = await grant.for(session.user.id);
   *
   * if (outcome.status === "unavailable") {
   *   return new Response(null, { status: 503 });
   * }
   * ```
   */
  async for(
    who: string | null,
    { signal = new AbortController().signal }: { signal?: AbortSignal } = {},
  ): Promise<Outcome<Rules>> {
    if (who === null) {
      return { status: "ok", rights: this.#createRights({ who, held: [] }) };
    }

    const adapter = this.#getAdapter("for", who);

    try {
      const { person } = readAnswer(await adapter.load({ who, signal }));

      return { status: "ok", rights: this.#createRights(person) };
    } catch (error) {
      return { status: "unavailable", error };
    }
  }

  /**
   * Says who is there. For another person than before, everything is `unknown` at once. Resolves after the first try to load, also when that failed: `status` says so.
   *
   * `loaded` is what you know already: what the server put into its page, or what the phone kept from yesterday. It is shown until a newer answer comes. Without an adapter, it is how a new answer gets in.
   *
   * @throws {GrantError} `"bad rights"` when `loaded` is about somebody else. Nobody is there then.
   *
   * @example
   * ```ts
   * await grant.start({ who: session.user.id });
   * await grant.start({ who: session.user.id, loaded: page.rights });
   * await grant.start({ who: null }); // after signing out, a guest
   * ```
   */
  async start({
    who,
    loaded,
  }: {
    who: string | null;
    loaded?: AdapterAnswer<Rules>;
  }): Promise<void> {
    const first = this.#orNobody(() => readFirst(who, loaded));
    const isSamePerson = who !== null && who === this.#store.get().who;

    if (isSamePerson) {
      if (first !== null) {
        this.#accept(first);
      }

      return this.refresh();
    }

    const adapter = this.#orNobody(() =>
      this.#findAdapter(who, first !== null),
    );

    const living: Living<Rules> = {
      ...this.#getNobody(),
      ...(who === null && { rights: this.#createRights({ who, held: [] }) }),
      who,
      status: adapter === undefined ? READY : IDLE,
    };

    const signal = this.#replace(living);

    if (first !== null && !signal.aborted) {
      this.#accept(first);
    }

    this.#store.tell();

    // Whoever heard of it may have started somebody else already.
    if (who === null || adapter === undefined || signal.aborted) {
      return;
    }

    this.#listen(adapter, who, signal);

    return this.refresh();
  }

  /** Loads again. Nothing happens before `start`, and for a guest. */
  async refresh(): Promise<void> {
    const living = this.#store.get();
    const { who } = living;

    if (who === null || this.#adapter === undefined) {
      return;
    }

    const { signal } = this.#abort;
    const load = this.#loads + 1;

    this.#loads = load;
    this.#stopRetry();
    this.#store.set({
      ...living,
      rights: this.#renew(living),
      status: LOADING,
    });

    // Somebody who heard "loading" may have loaded again, or be gone.
    if (load !== this.#loads || signal.aborted) {
      return;
    }

    try {
      const answer = await this.#adapter.load({ who, signal });

      // Somebody else is here now.
      if (signal.aborted) {
        return;
      }

      const read = readAnswer(answer);
      const id = read.person.who?.id ?? this.#id;

      // Another tab signed in as somebody else, and all of them send the same cookie. Those rights are for a page that this one does not show.
      if (this.#id !== null && id !== this.#id) {
        return refuseRights(
          "the answer is about somebody else than the one before. Start the new person with `start`.",
        );
      }

      this.#accept(read, { isNewest: load === this.#loads });
    } catch (error) {
      if (!signal.aborted && load === this.#loads) {
        this.#fail(error);
      }
    }
  }

  /** Forgets the person and stops everything. `start` begins anew. */
  dispose(): void {
    this.#replace(this.#getNobody());
    this.#store.tell();
  }

  /** Every resource with its actions and roles, for a screen where somebody puts a role together. */
  list(): Listed<Rules>[] {
    return listResources<Rules>(this.#plans);
  }

  /**
   * What is written down in your database and no longer in the code. It gives nothing, and nobody notices without this.
   *
   * @example
   * ```ts
   * grant.unknown(rows); // ["ghost", "ticket.fly"]
   * ```
   */
  unknown(held: Held[]): string[] {
    return listUnknown(this.#plans, held);
  }

  #createRights(person: Person | null) {
    return createRights<Rules>({
      plans: this.#plans,
      person,
      now: this.#now,
      tell: this.#news.tell,
    });
  }

  #getNobody(): Living<Rules> {
    return {
      rights: this.blank(),
      status: IDLE,
      who: null,
      known: null,
      failures: 0,
    };
  }

  /** Where the rights of somebody who starts come from. A guest is known without asking, and rights that the app brings along need nobody who could load others. */
  #findAdapter(who: string | null, hasFirst: boolean) {
    if (who === null) {
      return undefined;
    }

    if (hasFirst) {
      return this.#adapter;
    }

    return this.#getAdapter("start", who);
  }

  #getAdapter(name: "for" | "start", who: string) {
    // A session that somebody forgot gives `undefined`, and a database may find anybody for that.
    if (!isString(who) || who === "") {
      throw new GrantError(
        "not loaded",
        `${name}() needs the id of somebody, or null for a guest.`,
      );
    }

    if (this.#adapter === undefined) {
      throw new GrantError(
        "not loaded",
        `${name}() needs an \`adapter\` that loads the rights. Without one, use with().`,
      );
    }

    return this.#adapter;
  }

  /** A mistake about whoever comes next. The one before is gone all the same, or their rights would stay on the screen. */
  #orNobody<Found>(find: () => Found): Found {
    try {
      return find();
    } catch (error) {
      this.dispose();

      throw error;
    }
  }

  /** An adapter that cannot listen is one that nobody can trust to say what changed, so nobody is there afterwards. */
  #listen(adapter: Adapter<Rules>, who: string, signal: AbortSignal) {
    try {
      const stop =
        adapter.listen?.({
          who,
          changed: () => {
            // The line of somebody before may say so while it is closed, and the signal is stopped only after it.
            if (signal === this.#abort.signal) {
              this.#isolate(() => this.refresh());
            }
          },
        }) ?? nothingToStop;

      // It may have said "changed" at once, and somebody who heard of it started another person.
      if (signal.aborted) {
        this.#isolate(stop);

        return;
      }

      this.#stopListening = stop;
    } catch (error) {
      // Somebody else may be there by now.
      if (!signal.aborted) {
        this.dispose();
      }

      throw error;
    }
  }

  /** Puts somebody else in the place of whoever was there, or nobody. Returns the signal of the new one, and it is up to the caller to tell. */
  #replace(living: Living<Rules>): AbortSignal {
    const before = this.#abort;
    const stopListening = this.#stopListening;
    const next = new AbortController();

    this.#abort = next;
    this.#stopListening = nothingToStop;
    this.#id = null;
    this.#stopRetry();
    this.#stopWaiting();
    this.#store.put(living);

    // The app and the adapter hear of this, and may load again or start somebody else. So the new one is there already, and nobody was told before the old line is closed: an adapter with one line for each person would close the next one.
    this.#isolate(stopListening);
    before.abort();

    return next.signal;
  }

  /** Takes an answer in. Only the newest load says how the loading goes. */
  #accept(
    { revision, person }: ReturnType<typeof readAnswer>,
    { isNewest = false }: { isNewest?: boolean } = {},
  ) {
    const living = this.#store.get();
    const rights = this.#renew(living);

    const settled: Living<Rules> = {
      ...living,
      ...(isNewest && { status: READY, failures: 0 }),
      rights,
    };

    // After a newer answer, an older one is not heard.
    if (living.known !== null && revision <= living.known.revision) {
      this.#store.set(settled);

      return;
    }

    this.#id = this.#id ?? person.who?.id ?? null;

    // Before anybody hears of it, because whoever does may start somebody else.
    this.#waitForAnEnd(person);

    this.#store.set({
      ...settled,
      known: { revision, person },
      // A new object only when something changed, or every screen draws itself again for nothing.
      rights: isSame(living.known?.person, person)
        ? rights
        : this.#createRights(person),
      status:
        settled.status.status === "failed"
          ? { ...settled.status, hasRights: true }
          : settled.status,
    });
  }

  /** The same rights as before, or new ones when a role ended and no timer went off, because the phone slept. Then nobody has heard of it yet. */
  #renew({ rights, known }: Living<Rules>): Rights<Rules> {
    if (known === null || this.#now() < this.#end) {
      return rights;
    }

    this.#waitForAnEnd(known.person);

    return this.#createRights(known.person);
  }

  #fail(error: unknown) {
    const living = this.#store.get();
    const failures = living.failures + 1;

    this.#stopRetry = wait(
      () => this.#isolate(() => this.refresh()),
      getPatience(failures),
    );
    this.#store.set({
      ...living,
      failures,
      status: { status: "failed", error, hasRights: living.known !== null },
    });
  }

  /** A role with `until` ends by itself. The answers know it anyway, and a screen has to hear of it. */
  #waitForAnEnd(person: Person) {
    this.#stopWaiting();

    const now = this.#now();

    const ends = person.held.flatMap((held) => {
      if (held.until === undefined || !isLive(held, now)) {
        return [];
      }

      return [held.until];
    });

    const next = Math.min(...ends);

    this.#end = next;

    if (next === Infinity) {
      return;
    }

    this.#stopWaiting = wait(() => {
      this.#waitForAnEnd(person);

      if (this.#now() >= next) {
        this.#store.set({
          ...this.#store.get(),
          rights: this.#createRights(person),
        });
      }
    }, next - now);
  }
}
