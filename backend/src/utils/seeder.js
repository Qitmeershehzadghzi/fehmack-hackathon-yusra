import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Item } from '../models/Item.js';

/**
 * Usage:
 *   npm run seed            -> add admin + demo data if missing
 *   npm run seed -- --force -> wipe users/items and reseed
 */
const SAMPLE_ITEMS = [
  { title: 'Website Redesign', category: 'Design', status: 'active', priority: 'high', price: 1200, description: 'Refresh the marketing site with the new brand guide.', tags: ['ui', 'branding'] },
  { title: 'Patient Registration Flow', category: 'Healthcare', status: 'pending', priority: 'high', price: 0, description: 'End-to-end patient onboarding with form validation.', tags: ['forms', 'records'] },
  { title: 'React Basics Course', category: 'Education', status: 'completed', priority: 'medium', price: 49, description: 'Intro course covering components, props and state.', tags: ['react', 'course'] },
  { title: 'Inventory Sync', category: 'Operations', status: 'active', priority: 'medium', price: 350, description: 'Two-way sync between warehouse and storefront.', tags: ['sync'] },
  { title: 'Monthly Report', category: 'Reports', status: 'completed', priority: 'low', price: 0, description: 'Automated PDF summary emailed to admins.', tags: ['pdf', 'email'] },
  { title: 'Appointment Scheduler', category: 'Healthcare', status: 'active', priority: 'high', price: 800, description: 'Doctor slots with conflict detection.', tags: ['calendar'] },
  { title: 'Quiz Engine', category: 'Education', status: 'pending', priority: 'medium', price: 200, description: 'Timed quizzes with instant scoring.', tags: ['quiz'] },
  { title: 'Landing Page Copy', category: 'Marketing', status: 'archived', priority: 'low', price: 120, description: 'Draft copy for the launch campaign.', tags: ['copy'] },
];

const run = async () => {
  if (env.nodeEnv === 'production') throw new Error('Demo seeding is disabled in production');
  await connectDB();

  if (process.argv.includes('--force')) {
    await Promise.all([User.deleteMany({}), Item.deleteMany({})]);
    console.log('🧹 Cleared existing users and items');
  }

  let admin = await User.findOne({ email: env.admin.email });
  if (!admin) {
    admin = await User.create({
      name: env.admin.name,
      email: env.admin.email,
      password: env.admin.password,
      role: 'admin',
    });
    console.log(`👑 Admin created: ${admin.email} / ${env.admin.password}`);
  } else {
    console.log(`👑 Admin already exists: ${admin.email}`);
  }

  let demo = await User.findOne({ email: 'demo@example.com' });
  if (!demo) {
    demo = await User.create({
      name: 'Demo User',
      email: 'demo@example.com',
      password: 'demo123',
      role: 'user',
    });
    console.log('🙋 Demo user created: demo@example.com / demo123');
  }

  const existing = await Item.countDocuments();
  if (existing === 0) {
    const docs = SAMPLE_ITEMS.map((item, index) => ({
      ...item,
      owner: index % 3 === 0 ? demo._id : admin._id,
    }));
    await Item.insertMany(docs);
    console.log(`📦 Inserted ${docs.length} sample records`);
  } else {
    console.log(`📦 Items already exist (${existing}), skipping samples`);
  }

  await disconnectDB();
  console.log('✅ Seed complete');
  process.exit(0);
};

run().catch(async (error) => {
  console.error('❌ Seed failed:', error.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
