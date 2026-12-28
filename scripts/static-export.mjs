import { globSync, copyFileSync, existsSync } from "node:fs";
import { sep } from "node:path";
// Next 16.5 on Windows exports nested segment paths while the router fetches dotted paths.
for (const file of globSync("**/__next.*/**/*.txt", { cwd: "out" })) {
  const parts = file.split(sep);
  const route = parts
    .splice(
      0,
      parts.findIndex((p) => p.startsWith("__next.")),
    )
    .join("/");
  const alias = "out/" + route + "/" + parts.join(".");
  if (!existsSync(alias)) copyFileSync("out/" + file, alias);
}
