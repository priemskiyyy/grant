import { useGrantStatus } from "@priemskiyyy/grant-react";
import { useState } from "react";
import { Button, ScrollView, StyleSheet, Text, View } from "react-native";
import { DESK } from "src/desk";
import { grant } from "src/grant";
import { loadTickets } from "src/loadTickets";
import { setPerson as keepPerson } from "src/session";
import { TicketCard } from "src/TicketCard";
import type { Ticket } from "src/types/Ticket";

const PEOPLE = ["cleo", "bob", "ada", "eve"];

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "white" },
  content: { padding: 16, paddingTop: 72, gap: 12 },
  people: { flexDirection: "row", gap: 12 },
});

/** The tickets stay as they were when somebody signed in, so that you see the buttons go and not the tickets. "Load again" asks the database. */
export const Screen = () => {
  const [person, setPerson] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const { status } = useGrantStatus();

  const load = async () => {
    try {
      const found = await loadTickets();

      if (found !== null) {
        setTickets(found);
        setProblem(null);
      }
    } catch (error) {
      setProblem(`${DESK} did not answer: ${String(error)}`);
    }
  };

  const signIn = async (who: string) => {
    keepPerson(who);
    setPerson(who);
    setTickets([]);
    await Promise.all([grant.start({ who }), load()]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.people}>
          {PEOPLE.map((who) => (
            <Button
              key={who}
              title={who}
              disabled={who === person}
              onPress={() => {
                signIn(who).catch(console.error);
              }}
            />
          ))}
        </View>
        <Text>
          {person ?? "nobody"}, rights: {status}
        </Text>
        {problem === null ? null : <Text>{problem}</Text>}
        {tickets.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} />
        ))}
        <Button
          title="Load again"
          onPress={() => {
            load().catch(console.error);
          }}
        />
      </ScrollView>
    </View>
  );
};
