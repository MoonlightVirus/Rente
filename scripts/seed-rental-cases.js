/**
 * Clean rental transition seed. Creates one test item per case.
 * Usage:
 *   node scripts/seed-rental-cases.js
 *   node scripts/seed-rental-cases.js --lister=<userId> --renter=<userId> --include-not-returned
 */
const mongoose = require('mongoose');
const db = require('../models/db.js');
const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const Rental = require('../models/RentalModel.js');

function arg(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : null;
}
const hasFlag = (name) => process.argv.includes(`--${name}`);

function daysFromNow(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}

async function main() {
  await db.connect();
  const stamp = Date.now();

  const lister = arg('lister') ? await User.findById(arg('lister')) : await User.findOne();
  const renter = arg('renter')
    ? await User.findById(arg('renter'))
    : await User.findOne({ _id: { $ne: lister?._id } });

  if (!lister || !renter) throw new Error('Need two different users.');
  if (String(lister._id) === String(renter._id)) throw new Error('Lister and renter must differ.');

  const cases = [
    { key: 'A', title: `[TEST A] Approved ${stamp}`, itemStatus: 'Rented', rental: { status: 'approved', startDate: daysFromNow(1), endDate: daysFromNow(3), dueDate: daysFromNow(3) } },
    { key: 'B', title: `[TEST B] Derived Overdue ${stamp}`, itemStatus: 'Rented', rental: { status: 'approved', startDate: daysFromNow(-5), endDate: daysFromNow(-2), dueDate: daysFromNow(-2) } },
    { key: 'C', title: `[TEST C] Returned Awaiting Completion ${stamp}`, itemStatus: 'Returned', rental: { status: 'returned', startDate: daysFromNow(-7), endDate: daysFromNow(-4), dueDate: daysFromNow(-4), item_condition: 'not_damaged', returnedOnTime: true } },
    { key: 'D', title: `[TEST D] Returned Damaged ${stamp}`, itemStatus: 'Returned', rental: { status: 'returned', startDate: daysFromNow(-10), endDate: daysFromNow(-6), dueDate: daysFromNow(-6), item_condition: 'damaged', returnedOnTime: false } },
    { key: 'E', title: `[TEST E] Completed Refunded ${stamp}`, itemStatus: 'Available', rental: { status: 'completed', startDate: daysFromNow(-20), endDate: daysFromNow(-17), dueDate: daysFromNow(-17), item_condition: 'not_damaged', returnedOnTime: true, depositRefunded: true } },
    { key: 'F', title: `[TEST F] Completed Withheld ${stamp}`, itemStatus: 'Available', rental: { status: 'completed', startDate: daysFromNow(-30), endDate: daysFromNow(-27), dueDate: daysFromNow(-27), item_condition: 'damaged', returnedOnTime: false, depositRefunded: false } },
  ];
  if (hasFlag('include-not-returned')) {
    cases.push({ key: 'G', title: `[TEST G] Not Returned ${stamp}`, itemStatus: 'Rented', rental: { status: 'not_returned', startDate: daysFromNow(-40), endDate: daysFromNow(-35), dueDate: daysFromNow(-35), returnedOnTime: false, depositRefunded: false } });
  }

  const createdItems = [];
  const createdRentals = [];
  try {
    for (const c of cases) {
      const item = await Item.create({
        owner: lister._id,
        title: c.title,
        description: `[TEST-SEED ${stamp}] clean rental transition case ${c.key}`,
        category: 'Others',
        condition: 'Good',
        listingType: 'Rent Only',
        dailyRate: 100,
        deposit: 500,
        minDays: 1,
        maxDays: 30,
        location: 'Test',
        rules: '',
        image: ['/assets/images/items/notfound.png'],
        status: c.itemStatus,
      });
      createdItems.push(item);

      const rental = await Rental.create({
        item: item._id,
        lister: lister._id,
        renter: renter._id,
        rentalFee: 100,
        deposit: 500,
        totalFee: 600,
        listingType: 'Rent Only',
        tbbPrice: 0,
        ...c.rental,
      });
      createdRentals.push({ key: c.key, rental, item });
    }

    for (const { key, rental, item } of createdRentals) {
      console.log(`${key}: rental=${rental._id} status=${rental.status} item=${item._id} itemStatus=${item.status}`);
    }
    console.log(`\nLister: ${lister._id} (${lister.username || lister.email || 'user'})`);
    console.log(`Renter: ${renter._id} (${renter.username || renter.email || 'user'})`);
    console.log('\nCleanup (Mongo shell):');
    console.log(`db.rentals.deleteMany({ _id: { $in: [${createdRentals.map(r => `ObjectId("${r.rental._id}")`).join(', ')}] } })`);
    console.log(`db.items.deleteMany({ _id: { $in: [${createdItems.map(i => `ObjectId("${i._id}")`).join(', ')}] } })`);
  } catch (err) {
    console.error('Seed failed, attempting cleanup of created docs...', err);
    if (createdRentals.length) await Rental.deleteMany({ _id: { $in: createdRentals.map(r => r.rental._id) } });
    if (createdItems.length) await Item.deleteMany({ _id: { $in: createdItems.map(i => i._id) } });
    throw err;
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(async (err) => {
  console.error(err);
  try { await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});
