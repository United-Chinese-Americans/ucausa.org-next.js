// Creates an admin account, or resets its password if it exists, and prints a
// temporary password. Usage: npm run admin:create -- someone@example.com "Name"
import { getPool, query } from "../lib/rally/db";
import { hashPassword, randomPassword } from "../lib/rally/auth";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const name = process.argv[3] ?? "";
  if (!email || !email.includes("@")) {
    console.error("Usage: npm run admin:create -- <email> [name]");
    process.exit(1);
  }
  const password = randomPassword();
  await query(
    `insert into admins (email, password_hash, name) values ($1, $2, $3)
     on conflict (email) do update set password_hash = excluded.password_hash`,
    [email, await hashPassword(password), name],
  );
  console.log(`${email}  temporary password: ${password}`);
  await (await getPool()).end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
