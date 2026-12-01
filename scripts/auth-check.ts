/**
 * Read-only check of who owns what: accounts, workspaces, businesses.
 *   npm run auth:check
 */
import { db } from "@/lib/db";

async function main() {
  const users = await db.user.findMany({
    orderBy: { createdAt: "asc" },
    include: { members: { include: { organization: { include: { businesses: { select: { name: true, active: true, _count: { select: { leads: true } } } } } } } } },
  });
  console.log(`${users.length} account${users.length === 1 ? "" : "s"}\n`);
  for (const u of users) {
    console.log(`${u.name} <${u.email}>${u.emailVerified ? "" : "  (email not confirmed yet)"}`);
    if (!u.members.length) console.log("  no workspace yet (will be asked to name their business)");
    for (const m of u.members) {
      console.log(`  workspace "${m.organization.name}" (${m.role})`);
      for (const b of m.organization.businesses) {
        console.log(`    - ${b.name}: ${b._count.leads} leads${b.active ? "" : ", paused"}`);
      }
    }
    console.log("");
  }
  const orphans = await db.business.findMany({ where: { workspaceId: null }, select: { name: true } });
  if (orphans.length) console.log(`Not in any workspace yet: ${orphans.map((b) => b.name).join(", ")}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
