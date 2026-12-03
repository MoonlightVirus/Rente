const fs = require('fs');
const mongoose = require('mongoose');
const db = require('../models/db.js');
const bcrypt = require('bcrypt');
const saltRounds = 10;

const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const ItemRequest = require('../models/ItemRequestModel.js');
const Rental = require('../models/RentalModel.js');
const Review = require('../models/ReviewModel.js');


    // Check the SEEDS.md file for more info pls
    async function seedDatabase() {
        const seedFile = process.argv[2] || 'seeds/seed.json';
        const data = JSON.parse(fs.readFileSync(seedFile, 'utf8'));

        await db.connect();

        // Clears the whole database first 
        // (You can put an argument called --no-clear if u dont want to clear the db)
        if (process.argv.includes('--no-clear') === false) {
            await Promise.all([
                User.deleteMany({}),
                Item.deleteMany({}),
                ItemRequest.deleteMany({}),
                Rental.deleteMany({}),
                Review.deleteMany({})
            ]);
        }

        // The order is users first, then items, then rentals/reviews 
        // The order matters in JSON ha
        if (data.users) {
            const users = data.users;
            for (let i = 0; i < users.length; i++) {
                users[i].password = await bcrypt.hash(String(users[i].password), saltRounds);       // Hashes every user's password
            }
            await User.insertMany(data.users);          
        }
        if (data.items) await Item.insertMany(data.items);
        if (data.requests) await ItemRequest.insertMany(data.requests);
        if (data.rentals) await Rental.insertMany(data.rentals);
        if (data.reviews) await Review.insertMany(data.reviews);
        
        await mongoose.disconnect();
        console.log('Successfully Seeded the Database!');
    }

    seedDatabase().catch (function (err) {
        console.error(err);
        process.exit(1);
    });

