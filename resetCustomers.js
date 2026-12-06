/**
 * Run once:  node resetCustomers.js
 * Removes all existing customer records and inserts the 7 real customers.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { Party } = require('./models');

const CUSTOMERS = [
  { type: 'customer', name: 'Blue Cross Laboratories Pvt Ltd' },
  { type: 'customer', name: 'MAY Logistics' },
  { type: 'customer', name: 'MY Pharma' },
  { type: 'customer', name: 'Yashika Associates' },
  { type: 'customer', name: 'Zenex Animal Health India Pvt Ltd' },
  { type: 'customer', name: 'Zydus Healthcare Limited' },
  { type: 'customer', name: 'Zydus Lifesciences Limited' },
];

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected');

  await Party.deleteMany({ type: 'customer' });
  console.log('Removed old customers');

  await Party.insertMany(CUSTOMERS);
  console.log('Inserted 7 customers:');
  CUSTOMERS.forEach(c => console.log(' •', c.name));

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(e => { console.error(e); process.exit(1); });
