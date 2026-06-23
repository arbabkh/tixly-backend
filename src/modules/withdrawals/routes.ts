import express from 'express';
import { requestWithdrawal, getWithdrawals } from './controller';
const router = express.Router();

router.post('/request', requestWithdrawal);
router.get('/', getWithdrawals);

export default router;