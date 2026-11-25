import type { CatalogMigration } from "../types";

export const v3 = {
  version: 3,
  update: [
    { id: "builtin-pull-up", changes: { videoUrl: "https://www.youtube.com/shorts/9rckBLbVe8c" } },
  ],
} satisfies CatalogMigration;
