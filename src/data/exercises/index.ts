import type { CatalogMigration } from "./types";
import { v1 } from "./versions/v1";

export const catalogMigrations: readonly CatalogMigration[] = [v1];
export const BUILTIN_CATALOG_VERSION = catalogMigrations.at(-1)?.version ?? 0;
