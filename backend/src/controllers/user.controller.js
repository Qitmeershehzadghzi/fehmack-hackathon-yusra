import { disconnectUser } from '../services/realtime.js';
import { User } from '../models/User.js';
import { Item } from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPagination, paginated, searchFilter } from '../utils/pagination.js';

// GET /api/users  (admin)
export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { ...searchFilter(req.query.search, ['name', 'email']) };
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, data: paginated(users, total, page, limit) });
});

// GET /api/users/:id  (admin)
export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  res.json({ success: true, data: { user } });
});

// PATCH /api/users/:id  (admin)
export const updateUser = asyncHandler(async (req, res) => {
  const { name, role, isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  if (user._id.equals(req.user._id) && (role || isActive === false)) {
    throw ApiError.badRequest('You cannot change your own role or deactivate yourself');
  }

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();
  if (role || isActive === false) disconnectUser(user._id);
  res.json({ success: true, message: 'User updated', data: { user } });
});

// DELETE /api/users/:id  (admin)
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    throw ApiError.badRequest('You cannot delete your own account here');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  await Item.deleteMany({ owner: user._id });
  await user.deleteOne();
  disconnectUser(user._id);

  res.json({ success: true, message: 'User and their records deleted' });
});
