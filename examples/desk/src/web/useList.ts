import { useRights } from "@priemskiyyy/grant-react";
import { useEffect, useState } from "react";
import { load } from "src/web/api";
import type { z } from "zod";

/** A list of the server. It loads again when the rights change, because then other rows are in it. `isOld` when that did not work, and the rows from before stay. */
export const useList = <Row>(path: string, schema: z.ZodType<Row[]>) => {
  const rights = useRights();
  const [rows, setRows] = useState<Row[]>([]);
  const [isOld, setIsOld] = useState(false);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let isGone = false;

    load(path, schema)
      .then((found) => {
        if (!isGone) {
          setRows(found);
          setIsOld(false);
        }
      })
      .catch(() => {
        if (!isGone) {
          setIsOld(true);
        }
      });

    return () => {
      isGone = true;
    };
  }, [path, schema, rights, turn]);

  const reload = () => {
    setTurn((last) => last + 1);
  };

  return { rows, isOld, reload };
};
