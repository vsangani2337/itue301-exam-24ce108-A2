import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Hub from './models/Hub.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const hubsData = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara North Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

async function seedHubs() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not defined in .env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  for (const hub of hubsData) {
    await Hub.findOneAndUpdate(
      { pincode: hub.pincode, name: hub.name },
      { $set: hub },
      { upsert: true, new: true, runValidators: true }
    );
  }

  const count = await Hub.countDocuments();
  console.log(`Seed complete. Total hubs in Hub collection: ${count}`);
  await mongoose.disconnect();
}

seedHubs().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
