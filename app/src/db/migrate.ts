import "dotenv/config";
import path from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "./index";

async function main() {
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  console.log(`Running Drizzle migrations from ${migrationsFolder}...`);
  await migrate(db, { migrationsFolder });
  console.log("Migrations complete.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
