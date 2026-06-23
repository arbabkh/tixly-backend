import { runLotteryCreator } from '../src/jobs/lotteryCreator';

runLotteryCreator()
  .then(() => {
    console.log('✅ Test completed successfully');
    process.exit(0);
  })
  .catch((e) => {
    console.error('❌ Test failed:', e);
    process.exit(1);
  });
