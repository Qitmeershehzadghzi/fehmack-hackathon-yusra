import mongoose from 'mongoose';
import { Item } from '../models/Item.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPagination, paginated, searchFilter } from '../utils/pagination.js';

const SORTABLE = ['createdAt', 'updatedAt', 'title', 'price', 'status'];

const buildFilter = (req) => {
  const filter = { ...searchFilter(req.query.search, ['title', 'description', 'category']) };

  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.tag) filter.tags = req.query.tag;

  // scope=mine -> sirf apne records, otherwise (admin) sab
  if (req.query.scope === 'mine' || req.user.role !== 'admin') {
    filter.owner = req.user._id;
  } else if (req.query.owner && mongoose.isValidObjectId(req.query.owner)) {
    filter.owner = req.query.owner;
  }

  return filter;
};

// GET /api/items
export const listItems = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = buildFilter(req);

  const sortField = SORTABLE.includes(req.query.sort) ? req.query.sort : 'createdAt';
  const sortDir = req.query.order === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('owner', 'name email avatar')
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(limit),
    Item.countDocuments(filter),
  ]);

  res.json({ success: true, data: paginated(items, total, page, limit) });
});

// GET /api/items/meta/options -> facets for filter dropdowns
export const getItemOptions = asyncHandler(async (req, res) => {
  const match = req.user.role === 'admin' ? {} : { owner: req.user._id };
  const categories = await Item.distinct('category', match);
  const tags = await Item.distinct('tags', match);

  res.json({
    success: true,
    data: {
      categories: categories.filter(Boolean).sort(),
      tags: tags.filter(Boolean).sort(),
      statuses: Item.schema.path('status').enumValues,
      priorities: Item.schema.path('priority').enumValues,
    },
  });
});

// GET /api/items/:id
export const getItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate('owner', 'name email avatar');
  if (!item) throw ApiError.notFound('Item not found');
  if (req.user.role !== 'admin' && !item.owner?._id.equals(req.user._id)) {
    throw ApiError.forbidden('You can only view your own records');
  }
  res.json({ success: true, data: { item } });
});

// POST /api/items
export const createItem = asyncHandler(async (req, res) => {
  const { title, description, category, status, priority, price, image, tags, meta } = req.body;

  const item = await Item.create({
    title,
    description,
    category,
    status,
    priority,
    price,
    image,
    tags,
    meta,
    owner: req.user._id,
  });

  await item.populate('owner', 'name email avatar');

  res.status(201).json({ success: true, message: 'Record created', data: { item } });
});

// PATCH /api/items/:id
export const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw ApiError.notFound('Item not found');

  const isOwner = item.owner?.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only edit your own records');
  }

  const fields = ['title', 'description', 'category', 'status', 'priority', 'price', 'image', 'tags', 'meta'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) item[field] = req.body[field];
  });

  await item.save();
  await item.populate('owner', 'name email avatar');

  res.json({ success: true, message: 'Record updated', data: { item } });
});

// DELETE /api/items/:id
export const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw ApiError.notFound('Item not found');

  const isOwner = item.owner?.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only delete your own records');
  }

  await item.deleteOne();
  res.json({ success: true, message: 'Record deleted' });
});
