const mongoose = require('mongoose');
const { User, Party, Account, Item, Entry, Invoice, Log, Setting, SalesTemplate, GeneratedInvoice, ReimbursementBill } = require('./models');

const LOCAL = 'mongodb://127.0.0.1:27017/accounting';
const ATLAS = 'mongodb+srv://byalimanasi9_db_user:Gm7kxnCt8oGwOonS@cluster0.gkwsrbl.mongodb.net/accounting?retryWrites=true&w=majority&appName=Cluster0';

const MODELS = [User, Party, Account, Item, Entry, Invoice, Log, Setting, SalesTemplate, GeneratedInvoice, ReimbursementBill];

async function migrate() {
  const local = await mongoose.createConnection(LOCAL).asPromise();
  const atlas = await mongoose.createConnection(ATLAS).asPromise();
  console.log('Connected to both DBs');

  for (const Model of MODELS) {
    const name = Model.modelName;
    const schema = Model.schema;
    const LocalM = local.model(name, schema);
    const AtlasM = atlas.model(name, schema);

    const docs = await LocalM.find().lean();
    if (!docs.length) { console.log(`${name}: empty, skipped`); continue; }

    await AtlasM.deleteMany({});
    await AtlasM.insertMany(docs, { ordered: false });
    console.log(`${name}: ${docs.length} docs migrated`);
  }

  await local.close();
  await atlas.close();
  console.log('Migration complete');
}

migrate().catch(err => { console.error(err); process.exit(1); });
