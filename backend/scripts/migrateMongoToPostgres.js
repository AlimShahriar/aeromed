import 'dotenv/config';
import mongoose from 'mongoose';
import prisma from '../config/prisma.js';

const BATCH_SIZE = 500;

function chunks(records, size) {
  const result = [];
  for (let i = 0; i < records.length; i += size) {
    result.push(records.slice(i, i + size));
  }
  return result;
}

function validDate(value) {
  const date = value ? new Date(value) : new Date();

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date encountered: ${value}`);
  }

  return date;
}

async function migrateCollection(collection, model, mapper, label) {
  const records = await collection.find({}).sort({ _id: 1 }).toArray();

  console.log(`\n${label}: ${records.length} source records`);

  let inserted = 0;

  for (const batch of chunks(records, BATCH_SIZE)) {
    const result = await model.createMany({
      data: batch.map(mapper),
      skipDuplicates: true,
    });

    inserted += result.count;

    console.log(
      `${label}: processed ${Math.min(inserted, records.length)} newly inserted records; ${inserted} inserted total`
    );
  }

  const total = await model.count();

  console.log(`${label}: ${inserted} inserted, ${total} now in PostgreSQL`);

  return { source: records.length, inserted, total };
}

async function main() {
  if (!process.env.MONGO_URI || !process.env.DATABASE_URL) {
    throw new Error('MONGO_URI or DATABASE_URL is missing from backend/.env');
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI);

  console.log('MongoDB connected.');

  const db = mongoose.connection.db;

  if (!db) {
    throw new Error('MongoDB database connection is unavailable.');
  }

  console.log('Connecting to PostgreSQL through Prisma...');
  await prisma.$connect();

  console.log('Both databases connected.');

  // Users must be imported before orders because orders reference users.
  const userResult = await migrateCollection(
    db.collection('users'),
    prisma.user,
    (doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      phone: doc.phone,
      address: doc.address,
      password: doc.password,
      role: doc.role ?? 'customer',
      createdAt: validDate(doc.createdAt),
      updatedAt: validDate(doc.updatedAt),
    }),
    'Users'
  );

  const medicineResult = await migrateCollection(
    db.collection('medicines'),
    prisma.medicine,
    (doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      genericName: doc.genericName,
      strength: doc.strength ?? '',
      dosageForm: doc.dosageForm ?? 'Other',
      category: doc.category ?? 'Uncategorized',
      description: doc.description ?? '',
      manufacturer: doc.manufacturer ?? 'Unknown manufacturer',
      requiresPrescription: doc.requiresPrescription ?? null,
      price: doc.price == null ? null : String(doc.price),
      sourceMrp: doc.sourceMrp == null ? null : String(doc.sourceMrp),
      stockQuantity: doc.stockQuantity ?? 0,
      isActive: doc.isActive ?? true,
      source: doc.source ?? 'demo',
      sourceId: doc.sourceId ?? null,
      createdAt: validDate(doc.createdAt),
      updatedAt: validDate(doc.updatedAt),
    }),
    'Medicines'
  );

  const orderCount = await db.collection('orders').countDocuments();

  console.log('\n========== MIGRATION SUMMARY ==========');
  console.log('Users:', userResult);
  console.log('Medicines:', medicineResult);
  console.log('MongoDB orders:', orderCount);
  console.log('=======================================');

  if (userResult.source !== userResult.total ||
      medicineResult.source > medicineResult.total) {
    throw new Error('Record count verification requires attention.');
  }

  console.log('\nMigration finished. MongoDB source data remains untouched.');
}

main()
  .catch((error) => {
    console.error('\nMIGRATION FAILED:');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await mongoose.disconnect();
  });
