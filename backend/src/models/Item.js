import mongoose from 'mongoose';

/**
 * Generic "Item" model.
 * Hackathon me LMS ho ya healthcare: sirf fields/labels badlo,
 * poora CRUD + filters + pagination already ready hai.
 */
const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    category: {
      type: String,
      default: 'General',
      trim: true,
      maxlength: 40,
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    price: {
      type: Number,
      default: 0,
      min: [0, 'Price cannot be negative'],
    },
    image: { type: String, default: '' },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: 'Maximum 10 tags allowed',
      },
    },
    // Extra domain-specific fields yahan daalo (LMS: instructor, duration | Healthcare: doctor, age...)
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

itemSchema.index({ title: 'text', description: 'text' });

export const Item = mongoose.model('Item', itemSchema);
