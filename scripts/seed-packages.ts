import { PrismaClient } from '@prisma/client';
import {
  VINTY_PACKAGE_LADDER,
  DEPRECATED_PACKAGE_NAMES,
  getEconomicsSummary,
  DEFAULT_ECONOMICS,
} from '../src/config/economics';

const prisma = new PrismaClient();

async function seedPackages() {
  console.log('🎁 Seeding gift card packages (Vinty ladder)...');

  console.log('\n📊 Package economics @ eCPM $' + DEFAULT_ECONOMICS.ecpmUsd);
  console.table(getEconomicsSummary().packages);

  for (const tier of VINTY_PACKAGE_LADDER) {
    const existing = await prisma.package.findUnique({
      where: { packageName: tier.packageName },
    });

    const data = {
      value: tier.valueUsd,
      minTickets: tier.minTickets,
      description: tier.description,
      isActive: true,
    };

    if (existing) {
      console.log(`  ✓ Updating ${tier.packageName} → ${tier.minTickets} tickets`);
      await prisma.package.update({ where: { id: existing.id }, data });
    } else {
      console.log(`  ✓ Creating ${tier.packageName} → ${tier.minTickets} tickets`);
      await prisma.package.create({
        data: { packageName: tier.packageName, ...data },
      });
    }
  }

  for (const name of DEPRECATED_PACKAGE_NAMES) {
    const deprecated = await prisma.package.findUnique({ where: { packageName: name } });
    if (deprecated?.isActive) {
      await prisma.package.update({
        where: { id: deprecated.id },
        data: { isActive: false, description: `${name} — replaced by new reward ladder` },
      });
      console.log(`  ⊘ Deactivated legacy package ${name}`);
    }
  }

  const allPackages = await prisma.package.findMany({
    where: { isActive: true },
    orderBy: { value: 'asc' },
  });

  console.log('\n📦 Active packages:');
  console.table(
    allPackages.map((p) => ({
      package: p.packageName,
      value: `$${p.value}`,
      tickets: p.minTickets,
    }))
  );

  console.log('\n✅ Package seeding completed!');
}

seedPackages()
  .catch((e) => {
    console.error('❌ Error seeding packages:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
