import { Item } from '../models/Item.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// GET /api/dashboard/summary
export const getSummary = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const scope = isAdmin ? {} : { owner: req.user._id };

  const [total, byStatus, byCategory, recent, totalUsers] = await Promise.all([
    Item.countDocuments(scope),
    Item.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Item.aggregate([
      { $match: scope },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 },
    ]),
    Item.find(scope).sort({ createdAt: -1 }).limit(5).populate('owner', 'name email'),
    isAdmin ? User.countDocuments() : Promise.resolve(0),
  ]);

  const statusMap = byStatus.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {});

  res.json({
    success: true,
    data: {
      totalItems: total,
      totalUsers,
      statusCounts: {
        active: statusMap.active || 0,
        pending: statusMap.pending || 0,
        completed: statusMap.completed || 0,
        archived: statusMap.archived || 0,
      },
      categories: byCategory.map((c) => ({ name: c._id || 'General', count: c.count })),
      recentItems: recent,
    },
  });
});
