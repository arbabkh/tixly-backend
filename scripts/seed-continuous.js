const { seedMissions } = require('../dist/jobs/missionSeeder');

seedMissions()
  .then(() => {
    console.log('✅ Continuous missions seeded successfully');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Error:', err);
    process.exit(1);
  });
