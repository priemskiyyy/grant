// Typechecked, never run: the same hooks on a phone.
import { Pressable, Text } from "react-native";
import { Can } from "src/context/Can";
import { useRights } from "src/hooks/useRights";
import { createFolder } from "src/stories/office.fixture";

const row = createFolder("f1");

export const Row = () => {
  const { status } = useRights(({ folder }) => folder.rename(row));

  return (
    <Pressable disabled={status !== "yes"}>
      <Text>Rename</Text>
      <Can right={({ folder }) => folder.delete(row)}>
        {(decision) => <Text>{decision.status}</Text>}
      </Can>
    </Pressable>
  );
};
