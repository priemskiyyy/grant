import { GrantDevtools } from "@priemskiyyy/grant-devtools/react";
import { Can, useGrantStatus } from "@priemskiyyy/grant-react";
import { useState } from "react";
import type { Team } from "src/types/Team";
import { send } from "src/web/api";
import { grant, recorder } from "src/web/grant";
import { showProblem } from "src/web/showProblem";
import { TeamPanel } from "src/web/TeamPanel";
import { Tickets } from "src/web/Tickets";

const PEOPLE = ["ada", "bob", "cleo", "eve"];

const TEAMS: Team[] = [
  { id: "support", name: "Support" },
  { id: "sales", name: "Sales" },
];

export const App = ({ first }: { first: string | null }) => {
  const [person, setPerson] = useState(first);
  const { status } = useGrantStatus();

  const signIn = async (who: string) => {
    await send("POST", `/session/${who}`);
    setPerson(who);
    await grant.start({ who });
  };

  return (
    <main>
      <header>
        <h1>Desk</h1>
        <nav aria-label="Who you are">
          {PEOPLE.map((who) => (
            <button
              key={who}
              type="button"
              aria-pressed={who === person}
              onClick={() => {
                signIn(who).catch(showProblem);
              }}
            >
              {who}
            </button>
          ))}
        </nav>
      </header>
      {status === "failed" ? <p role="alert">Offline. Trying again.</p> : null}
      <div className="columns">
        <Tickets key={person} />
        <aside>
          {TEAMS.map((team) => (
            <Can key={team.id} right={(rights) => rights.team.invite(team)}>
              {({ status: may }) => {
                if (may !== "yes") {
                  return null;
                }

                return <TeamPanel team={team} />;
              }}
            </Can>
          ))}
        </aside>
      </div>
      {recorder === null ? null : <GrantDevtools recorder={recorder} />}
    </main>
  );
};
