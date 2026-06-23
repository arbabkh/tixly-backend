import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupOldGiftCards() {
  console.log('🧹 Starting cleanup of old gift cards...\n');

  try {
    // Find all gift cards with missing or empty encryption fields
    const allGiftCards = await prisma.giftCard.findMany({
      include: {
        claimedPackage: true,
        redemption: true
      }
    });

    console.log(`📊 Total gift cards in database: ${allGiftCards.length}`);

    const problematicCards = allGiftCards.filter(card => 
      !card.encryptedCode?.trim() || !card.salt?.trim() || !card.iv?.trim()
    );

    console.log(`⚠️  Problematic gift cards (missing encryption fields): ${problematicCards.length}`);

    if (problematicCards.length > 0) {
      console.log('\n🗑️  Deleting problematic gift cards...');
      
      for (const card of problematicCards) {
        // First delete any claimed packages
        if (card.claimedPackage) {
          console.log(`  - Deleting claimed package for card ${card.id}`);
          await prisma.claimedPackage.delete({
            where: { id: card.claimedPackage.id }
          });
        }

        // Then delete the gift card
        console.log(`  - Deleting gift card ${card.id}`);
        await prisma.giftCard.delete({
          where: { id: card.id }
        });
      }

      console.log(`✅ Deleted ${problematicCards.length} problematic gift cards\n`);
    }

    // Show remaining valid gift cards
    const validCards = await prisma.giftCard.findMany({
      include: { package: true }
    });

    console.log(`✅ Valid gift cards remaining: ${validCards.length}`);
    
    if (validCards.length > 0) {
      console.log('\n📋 Valid gift cards by package:');
      const byPackage = validCards.reduce((acc, card) => {
        const pkgName = card.package?.packageName || 'Unknown';
        acc[pkgName] = (acc[pkgName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      Object.entries(byPackage).forEach(([pkg, count]) => {
        console.log(`  - ${pkg}: ${count} cards`);
      });
    }

    console.log('\n✅ Cleanup complete!');

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

cleanupOldGiftCards();

