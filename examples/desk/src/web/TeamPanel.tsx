import { every } from "@priemskiyyy/grant";
import { useRights } from "@priemskiyyy/grant-react";
import type { Team } from "src/types/Team";
import { send } from "src/web/api";
import { showProblem } from "src/web/showProblem";
import { useList } from "src/web/useList";
import { z } from "zod";

const Role = z.enum(["lead", "agent"]);

const People = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    role: Role.nullable(),
  }),
);

/** Who is what in one team. Somebody who may not invite does not see it at all. */
export const TeamPanel = ({ team }: { team: Team }) => {
  const path = `/teams/${team.id}/people`;
  const { rows, reload } = useList(path, People);

  const mayMake = useRights((rights) => ({
    lead: every(rights.team.invite(team), rights.team.give("lead", team)),
    agent: every(rights.team.invite(team), rights.team.give("agent", team)),
  }));

  const change = async (person: string, value: string) => {
    const role = Role.safeParse(value).data ?? null;

    // After a no, the list is probably an old one.
    await send("PUT", `${path}/${person}`, { role }).finally(reload);
  };

  return (
    <section>
      <h2>{team.name}</h2>
      <ul>
        {rows.map(({ id, name, role }) => (
          <li key={id}>
            <span>{name}</span>
            <select
              aria-label={`${name} in ${team.name}`}
              value={role ?? "nothing"}
              onChange={({ target }) => {
                change(id, target.value).catch(showProblem);
              }}
            >
              <option value="nothing">nothing</option>
              <option value="agent" disabled={mayMake.agent.status !== "yes"}>
                agent
              </option>
              <option value="lead" disabled={mayMake.lead.status !== "yes"}>
                lead
              </option>
            </select>
          </li>
        ))}
      </ul>
    </section>
  );
};
