import type { CatalogMigration } from "./types";
import { v1 } from "./versions/v1";
import { v2 } from "./versions/v2";
import { v3 } from "./versions/v3";
import { v4 } from "./versions/v4";
import { v5 } from "./versions/v5";

export const catalogMigrations: readonly CatalogMigration[] = [v1, v2, v3, v4, v5];
export const BUILTIN_CATALOG_VERSION = catalogMigrations.at(-1)?.version ?? 0;
