/**
 * Sync active package minTickets from VINTY_PACKAGE_LADDER in src/config/economics.ts
 *
 *   npx ts-node --compiler-options '{"module":"commonjs"}' scripts/sync-package-economics.ts
 */
import { PrismaClient } from '@prisma/client';
import {
  VINTY_PACKAGE_LADDER,
  DEPRECATED_PACKAGE_NAMES,
  getEconomicsSummary,
  DEFAULT_ECONOMICS,
} from '../src/config/economics';

const prisma = new PrismaClient();

async function main() {
  console.log('\n📊 Vinty package ladder\n');
  console.table(getEconomicsSummary().packages);

  for (const tier of VINTY_PACKAGE_LADDER) {
    const updated = await prisma.package.updateMany({
      where: { packageName: tier.packageName },
      data: { minTickets: tier.minTickets, value: tier.valueUsd, isActive: true },
    });
    console.log(`  ${tier.packageName}: ${tier.minTickets} tickets (${updated.count} updated)`);
  }

  for (const name of DEPRECATED_PACKAGE_NAMES) {
    await prisma.package.updateMany({
      where: { packageName: name },
      data: { isActive: false },
    });
  }

  console.log('\n✅ Sync complete.\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
