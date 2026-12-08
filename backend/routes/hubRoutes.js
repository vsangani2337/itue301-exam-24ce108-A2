import express from 'express';
import { getHubs, toggleHubOperational } from '../controllers/hubController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';

const router = express.Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent'), toggleHubOperational);

export default router;
