import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Application, Service } from '../models/Sahulat.js';
import { User } from '../models/User.js';

async function seed() {
  if (env.nodeEnv === 'production') throw new Error('Demo seeding is disabled in production');
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new Error('Set DEMO_PASSWORD to an 8–72 byte local demo password');
  }
  await connectDB();
  await Promise.all([User.init(), Application.init(), Service.init()]);

  const users = [
    { name: 'Sahulat Admin', email: 'admin@sahulat.test', role: 'admin' },
    { name: 'Sahulat Customer', email: 'customer@sahulat.test', role: 'customer' },
    { name: 'Sahulat Provider', email: 'provider@sahulat.test', role: 'provider' },
    { name: 'Sahulat Applicant', email: 'applicant@sahulat.test', role: 'provider' },
  ];
  const accounts = {};
  for (const data of users) {
    const account = await User.findOne({ email: data.email }) || await User.create({ ...data, password });
    if (account.role !== data.role) throw new Error('Unexpected role for ' + data.email);
    accounts[data.email] = account;
    console.log(data.role + ': ' + data.email);
  }

  const provider = accounts['provider@sahulat.test']._id;
  await Application.updateOne({ provider }, { $setOnInsert: {
    provider, description: 'Synthetic demo provider seeded with verification', status: 'verified',
    reviewedBy: accounts['admin@sahulat.test']._id, reviewedAt: new Date(),
  } }, { upsert: true });
  for (const service of [
    { name: 'Home AC Service', category: 'home', price: 2500 },
    { name: 'Health Consultation', category: 'health', price: 1500 },
  ]) {
    await Service.updateOne({ provider, name: service.name }, {
      $setOnInsert: { ...service, provider },
    }, { upsert: true });
  }
}

try {
  await seed();
} catch (error) {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
