import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";

/** A whole Postgres in this process. It forgets everything when the process ends. */
const client = new PGlite();

await client.exec(`
  create table people (
    id text primary key,
    name text not null,
    revision integer not null default 1
  );

  create table roles (
    person text not null references people (id) on delete cascade,
    role jsonb not null,
    place jsonb not null,
    until bigint,
    primary key (person, role, place)
  );

  create table teams (id text primary key, name text not null);

  create table tickets (
    id text primary key,
    title text not null,
    team text not null references teams (id),
    author text not null references people (id),
    assignee text references people (id),
    state text not null default 'open',
    note text not null default ''
  );

  create table folders (
    id text primary key,
    name text not null,
    team text not null references teams (id),
    owner text not null references people (id),
    is_locked boolean not null default false
  );
`);

export const db = drizzle(client);
