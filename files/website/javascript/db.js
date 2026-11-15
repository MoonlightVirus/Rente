// brew services start mongodb-community@9.0
// brew services stop mongodb-community@9.0

// import module `mongodb`
const { MongoClient } = require(`mongodb`);

// MongoDB connection details
const url = `mongodb://127.0.0.1:27017`;
const dbName = `database`;
const options = {};

// defines an object which contains necessary database functions
const database = {

    /*
        creates database
    */
    createDatabase: async function () {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            console.log(`Database created!`);
        } catch (err) {
            console.error(`Error creating database:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        creates collection `collection`
    */
    createCollection: async function (collection) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            await db.createCollection(collection);
            console.log(`Collection ${collection} created`);
        } catch (err) {
            console.error(`Error creating collection:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        inserts document `doc` to collection `collection`
    */
    insertOne: async function (collection, doc) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            await db.collection(collection).insertOne(doc);
            console.log(`1 document inserted`);
        } catch (err) {
            console.error(`Error inserting document:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        inserts array of documents `docs` to collection `collection`
    */
    insertMany: async function (collection, docs) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            const res = await db.collection(collection).insertMany(docs);
            console.log(`Documents inserted: ${res.insertedCount}`);
        } catch (err) {
            console.error(`Error inserting many documents:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        searches for a single document in the collection `collection`
        based on the contents of object `query`
    */
    findOne: async function (collection, query) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            const result = await db.collection(collection).findOne(query);
            return result;
        } catch (err) {
            console.error(`Error finding one document:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        searches for multiple documents in the collection `collection`
        based on the contents of object `query`
    */
    findMany: async function (collection, query, sort = null, projection = null) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            const cursor = db.collection(collection).find(query, { projection });
            if (sort) cursor.sort(sort);
            const result = await cursor.toArray();
            return result;
        } catch (err) {
            console.error(`Error finding many documents:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        deletes a single document in the collection `collection`
        based on the object `filter`
    */
    deleteOne: async function (collection, filter) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            await db.collection(collection).deleteOne(filter);
            console.log(`1 document deleted`);
        } catch (err) {
            console.error(`Error deleting document:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        deletes multiple documents in the collection `collection`
        based on the object `filter`
    */
    deleteMany: async function (collection, filter) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            const res = await db.collection(collection).deleteMany(filter);
            console.log(`Documents deleted: ${res.deletedCount}`);
        } catch (err) {
            console.error(`Error deleting many documents:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        drops the collection `collection`
    */
    dropCollection: async function (collection) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            await db.collection(collection).drop();
            console.log(`Collection ${collection} deleted`);
        } catch (err) {
            console.error(`Error dropping collection:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        updates the value defined in the object `update`
        on a single document in the collection `collection`
        based on the object `filter`
    */
    updateOne: async function (collection, filter, update) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            await db.collection(collection).updateOne(filter, update);
            console.log(`1 document updated`);
        } catch (err) {
            console.error(`Error updating document:`, err);
        } finally {
            await client.close();
        }
    },

    /*
        updates the value defined in the object `update`
        on multiple documents in the collection `collection`
        based on the object `filter`
    */
    updateMany: async function (collection, filter, update) {
        const client = new MongoClient(url, options);
        try {
            await client.connect();
            const db = client.db(dbName);
            const res = await db.collection(collection).updateMany(filter, update);
            console.log(`Documents updated: ${res.modifiedCount}`);
        } catch (err) {
            console.error(`Error updating many documents:`, err);
        } finally {
            await client.close();
        }
    }
};

// exports the object `database`
module.exports = database;
