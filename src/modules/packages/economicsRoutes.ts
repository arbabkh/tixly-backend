import { Router } from 'express';
import { getEconomicsSummary, DEFAULT_ECONOMICS } from '../../config/economics';
import { loadEconomicsFromSettings } from '../admin/economicsController';

const router = Router();

/** Public economics transparency (no secrets) */
router.get('/economics', async (_req, res) => {
  try {
    const config = await loadEconomicsFromSettings();
    res.json(getEconomicsSummary(config));
  } catch {
    res.json(getEconomicsSummary(DEFAULT_ECONOMICS));
  }
});

export default router;
