import express from 'express';
import { listUsers } from '../controllers/adminController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';

const router = express.Router();

router.use(authGuard, authorize('admin'));
router.get('/users', listUsers);

export default router;
