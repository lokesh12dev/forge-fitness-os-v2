import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = (path) => readFileSync(join(root,path),"utf8");
function files(path) {
  return readdirSync(path,{withFileTypes:true}).flatMap((entry) =>
    entry.isDirectory() ? files(join(path,entry.name)) : [join(path,entry.name)],
  );
}

const roles = ["Anonymous","CLIENT","TRAINER","NUTRITIONIST","STAFF","OWNER","ADMIN"];
const routes = ["app","crm"].flatMap((surface) => {
  const path = join(root,surface,"src","app");
  return files(path).flatMap((file) => {
    if (!/(^|\/)(page|route)\.(ts|tsx)$/.test(file)) return [];
    const internal = relative(path,file).split("/");
    const kind = internal.pop().startsWith("page") ? "page" : "api";
    const route = "/" + internal.filter((part) => !part.startsWith("(") && !part.startsWith("@")).join("/");
    const marketplace = surface === "app" && route.startsWith("/gyms");
    const queue = surface === "app" && route === "/business/directory";
    const allowed = marketplace ? roles : queue ? ["ADMIN"] : null;
    const ids = marketplace ? ["D-DIR1","D-DIR2","D-MAP1","D-MAP5","D-M1","D-M2","D-3D1"] : queue ? ["D-MAP5","R-A8"] : [];
    return [{
      surface, kind, route, file: relative(root,file), roles: allowed, requirements: ids,
      built: "EXISTS", data: "UNVERIFIED", design: "UNVERIFIED", a11y: "UNVERIFIED",
      states: "UNVERIFIED", authz: "UNVERIFIED", deployed: "UNVERIFIED", recheck: "UNVERIFIED",
      defectsFound: [], defectsFixed: [], evidence: [],
    }];
  });
});
const jsonName = join(root,"docs","page-ledger.json");
let previous = [];
try { previous = JSON.parse(readFileSync(jsonName,"utf8")).routes; } catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const checked = routes.map((item) => {
  const saved = previous.find((row) => row.surface === item.surface && row.route === item.route && row.kind === item.kind);
  return saved ? { ...item, ...saved, file: item.file } : item;
});
writeFileSync(jsonName, JSON.stringify({ routes: checked },null,2)+"\n");

const ledger = [
  "# Page ledger", "",
  "Rows are generated from the route files. EXISTS confirms an entry point. UNVERIFIED is an incomplete acceptance check. An empty roles cell means the route still needs access classification.", "",
  "| Surface | Kind | Route | Roles | IDs | Built | Data | Design | A11y | States | Authz | Deployed | Recheck | Defects found | Defects fixed | Evidence |",
  "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
  ...checked.map((r) => [r.surface, r.kind, `\`${r.route}\``, r.roles?.join(", ") ?? "—",r.requirements.join(", ") || "—",
    r.built,r.data,r.design,r.a11y,r.states,r.authz,r.deployed,r.recheck,
    r.defectsFound.join("; ") || "—",r.defectsFixed.join("; ") || "—",r.evidence.map((path) => `[Evidence](${path})`).join(", ") || "—",
  ].join(" | ")).map((row) => `| ${row} |`),
];
writeFileSync(join(root,"docs","PAGE_LEDGER.md"),ledger.join("\n")+"\n");

const sqlite = files(join(root,"app","src","db")).filter((f) => /schema.*\.ts$/.test(f))
  .flatMap((f) => [...readFileSync(f,"utf8").matchAll(/sqliteTable\(\s*"([^"]+)"/g)].map((match) => match[1]));
const staging = [...source("packages/db/src/schema.pg.ts").matchAll(/pgTable\(\s*"([^"]+)"/g)].map((match) => match[1]);
const crm = [...source("crm/prisma/schema.prisma").matchAll(/^model (\w+)/gm)].map((match) => match[1]);
const dependencies = ["app","crm"].flatMap((surface) => {
  const manifest = JSON.parse(source(`${surface}/package.json`));
  return [`### ${surface}`,"",
    "- Scripts · " + Object.keys(manifest.scripts).join(", "),
    "- Dependencies · " + Object.entries(manifest.dependencies).map(([name,v]) => `${name} ${v}`).join(", "),
    "- Environment names · " + [...source(`${surface}/.env.example`).matchAll(/^([A-Z_][A-Z_0-9]*)=/gm)].map((x) => x[1]).join(", "),"",
  ];
});
const inventory = [
  "# Repository inventory","","Baseline commit `511075e`. The active feature branch adds the Chennai marketplace. Routes below are generated from the working tree.","",
  `Node ${process.version}. pnpm 10.33.0. Routes ${checked.length}, including ${checked.filter((r) => r.kind==="api").length} API entries. See [page ledger](PAGE_LEDGER.md).`,"",
  "## Storage","",`- Athlete SQLite/Drizzle (${sqlite.length}) · ${sqlite.sort().join(", ")}`,
  `- Unwired PostgreSQL/Drizzle definitions (${staging.length}) · ${staging.sort().join(", ")}`,
  `- CRM Prisma (${crm.length}) · ${crm.sort().join(", ")}`,"","## Package surfaces","",...dependencies,
];
writeFileSync(join(root,"docs","INVENTORY.md"),inventory.join("\n").trimEnd()+"\n");
console.log(`Recorded ${checked.length} route entries.`);
