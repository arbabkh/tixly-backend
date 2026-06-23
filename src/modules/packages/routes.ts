import { Router } from 'express';
import { PackageController } from './controller';
import { authenticateUser } from '../../middlewares/auth';

const router = Router();

// Public route - anyone can view packages
router.get('/', PackageController.getAllPackages);

// Protected route - must be logged in to claim
router.post('/:packageId/claim', authenticateUser, PackageController.claimPackage);

export default router;
