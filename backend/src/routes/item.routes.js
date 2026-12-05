import { Router } from 'express';
import { body } from 'express-validator';
import {
  listItems,
  getItemOptions,
  getItem,
  createItem,
  updateItem,
  deleteItem,
} from '../controllers/item.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();

router.use(protect);

router
  .route('/')
  .get(listItems)
  .post(
    [
      body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Title must be 2-120 characters'),
      body('description').optional().isLength({ max: 2000 }),
      body('status').optional().isIn(['active', 'pending', 'completed', 'archived']),
      body('priority').optional().isIn(['low', 'medium', 'high']),
      body('price').optional().isFloat({ min: 0 }),
      body('tags').optional().isArray({ max: 10 }),
    ],
    validate,
    createItem
  );

router.get('/meta/options', getItemOptions);

router
  .route('/:id')
  .get(getItem)
  .patch(
    [
      body('title').optional().trim().isLength({ min: 2, max: 120 }),
      body('status').optional().isIn(['active', 'pending', 'completed', 'archived']),
      body('priority').optional().isIn(['low', 'medium', 'high']),
      body('price').optional().isFloat({ min: 0 }),
    ],
    validate,
    updateItem
  )
  .delete(deleteItem);

export default router;
