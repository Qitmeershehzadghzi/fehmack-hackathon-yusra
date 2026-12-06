import { Router } from 'express';
import { body } from 'express-validator';
import { listUsers, getUser, updateUser, deleteUser } from '../controllers/user.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/', listUsers);

router
  .route('/:id')
  .get(getUser)
  .patch(
    [
      body('name').optional().trim().isLength({ min: 2, max: 60 }),
      body('role').optional().isIn(['customer', 'provider', 'admin', 'user']),
      body('isActive').optional().isBoolean().toBoolean(),
    ],
    validate,
    updateUser
  )
  .delete(deleteUser);

export default router;
