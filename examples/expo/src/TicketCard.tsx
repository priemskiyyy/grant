import type { DecisionOf } from "@priemskiyyy/grant";
import { useRights } from "@priemskiyyy/grant-react";
import { Button, StyleSheet, Text, View } from "react-native";
import type { resources } from "src/resources";
import type { Ticket } from "src/types/Ticket";
import { explain } from "src/web/explain";

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#ccc", padding: 12, gap: 6 },
  title: { fontSize: 16, fontWeight: "bold" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
});

type TicketCardProps = { ticket: Ticket };

/** What this person may do with one ticket, and why not. The buttons do nothing else, because this app is about the buttons. */
export const TicketCard = ({ ticket }: TicketCardProps) => {
  const decisions = useRights(
    (rights): { [name: string]: DecisionOf<typeof resources> } => ({
      Reply: rights.ticket.reply(ticket),
      Close: rights.ticket.close(ticket),
      Delete: rights.ticket.delete(ticket),
    }),
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{ticket.title}</Text>
      {Object.entries(decisions).map(([name, decision]) => (
        <View key={name} style={styles.row}>
          <Button title={name} disabled={decision.status !== "yes"} />
          <Text>{explain(decision)}</Text>
        </View>
      ))}
    </View>
  );
};
