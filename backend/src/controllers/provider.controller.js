import { Application, Service } from '../models/Sahulat.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPagination, paginated, searchFilter } from '../utils/pagination.js';
import { storeDocument, removeDocument, sendDocument } from '../services/provider-storage.js';

export const submitApplication = asyncHandler(async (req, res) => {
  const provider = req.user._id;
  const existing = await Application.findOne({ provider }).select('+document');
  if (existing && existing.status !== 'rejected') {
    throw ApiError.conflict('You already have a pending or verified application');
  }
  const document = await storeDocument(req.file);
  let application;
  try {
    if (existing) {
      application = await Application.findOneAndUpdate(
        { _id: existing._id, status: 'rejected', updatedAt: existing.updatedAt },
        { $set: { document, status: 'pending', description: req.body.description },
          $unset: { reason: 1, reviewedAt: 1, reviewedBy: 1 } },
        { new: true },
      );
      if (!application) throw ApiError.conflict('Application already changed');
    } else {
      application = await Application.create({ provider, document, description: req.body.description });
    }
  } catch (error) {
    await removeDocument(document);
    throw error;
  }
  await removeDocument(existing?.document);
  const result = application.toObject();
  delete result.document;
  res.status(201).json({ success: true, data: { application: result } });
});

export const ownApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({ provider: req.user._id });
  if (!application) throw ApiError.notFound('Application not found');
  res.json({ success: true, data: { application } });
});

export const readDocument = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role === 'provider') filter.provider = req.user._id;
  const application = await Application.findOne(filter).select('+document');
  if (!application?.document) throw ApiError.notFound('Document not found');
  await sendDocument(application.document, res);
});

export const reviewApplication = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const application = await Application.findOneAndUpdate({ _id: req.params.id, status: 'pending' },
    { $set: { status, reason, reviewedAt: new Date(), reviewedBy: req.user._id } },
    { new: true });
  if (!application) throw ApiError.conflict('Application is missing or has already been reviewed');
  res.json({ success: true, data: { application } });
});

export const listApplications = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const { page, limit, skip } = getPagination(req.query);
  const [applications, total] = await Promise.all([
    Application.find(filter).select('+document').populate('provider', 'name email isActive').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Application.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(applications.map((application) => {
    const { document, ...data } = application.toObject();
    return { ...data, hasDocument: Boolean(document) };
  }), total, page, limit) });
});

export const createService = asyncHandler(async (req, res) => {
  if (!await Application.exists({ provider: req.user._id, status: 'verified' })) {
    throw ApiError.forbidden('Verification is required to offer services');
  }
  const { name, category, price } = req.body;
  const service = await Service.create({ provider: req.user._id, name, category, price });
  res.status(201).json({ success: true, data: { service } });
});

export const listServices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const verified = await Application.distinct('provider', { status: 'verified' });
  const active = await User.distinct('_id', { _id: { $in: verified }, isActive: true, role: 'provider' });
  const filter = { provider: { $in: active }, ...searchFilter(req.query.search, ['name']) };
  if (req.query.category) filter.category = req.query.category;
  const [services, total] = await Promise.all([
    Service.find(filter).populate('provider', 'name avatar').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Service.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(
    services.map((service) => ({ ...service, providerVerified: true })), total, page, limit,
  ) });
});
