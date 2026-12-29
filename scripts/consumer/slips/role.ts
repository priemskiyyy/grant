// TS2322
import { resource } from "@priemskiyyy/grant";

resource<{ id: string }>()({ can: ["read"], roles: { viewer: ["fly"] } });
