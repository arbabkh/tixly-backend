"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
var SpinRewardType;
(function (SpinRewardType) {
    SpinRewardType["TICKET"] = "TICKET";
    SpinRewardType["XP"] = "XP";
    SpinRewardType["NOTHING"] = "NOTHING";
})(SpinRewardType || (SpinRewardType = {}));
function seedSpinRewards() {
    return __awaiter(this, void 0, void 0, function* () {
        const rewards = [
            { label: "3 Tickets", rewardType: SpinRewardType.TICKET, amount: 3, weight: 40 },
            { label: "3 XP", rewardType: SpinRewardType.XP, amount: 3, weight: 30 },
            { label: "10 Tickets", rewardType: SpinRewardType.TICKET, amount: 10, weight: 15 },
            { label: "30 XP", rewardType: SpinRewardType.XP, amount: 30, weight: 4 },
            { label: "X", rewardType: SpinRewardType.NOTHING, amount: 0, weight: 5 },
            { label: "Jackpot 20 Tickets", rewardType: SpinRewardType.TICKET, amount: 20, weight: 3 },
            { label: "Jackpot 30 Tickets", rewardType: SpinRewardType.TICKET, amount: 30, weight: 2 },
            { label: "Jackpot 50 Tickets", rewardType: SpinRewardType.TICKET, amount: 50, weight: 1 },
        ];
        for (const reward of rewards) {
            yield prisma.spinReward.upsert({
                where: { label: reward.label },
                update: {},
                create: reward,
            });
        }
        console.log('✅ Spin rewards seeded successfully!');
        yield prisma.$disconnect();
    });
}
seedSpinRewards().catch((err) => {
    console.error('❌ Failed to seed spin rewards:', err);
    prisma.$disconnect();
    process.exit(1);
});
