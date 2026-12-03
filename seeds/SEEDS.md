# Rente Seed JSON — Instructions & Templates

Generate a **customizable seed** JSON file, parse it with `JSON.parse(fs.readFileSync(...))`, and push it into MongoDB with `insertMany`.

---

## 1. Run it

```bash
node seeds/seed.js seeds/seed.json                  # default
node seeds/seed.js seeds/my-seed.json               # custom file
node seeds/seed.js seeds/my-seed.json --no-clear    # populate without clearing the db
```

```js
const fs = require('fs');
const mongoose = require('mongoose');
const db = require('db.js');
const User = require('../models/UserModel.js');
const Item = require('../models/ItemModel.js');
const ItemRequest = require('../models/ItemRequestModel.js');
const Rental = require('../models/RentalModel.js');
const Review = require('../models/ReviewModel.js');

async function seedDatabase() {
    try {
        const seedFile = process.argv[2] || 'seeds/seed.json';
        const data = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
        await db.connect();
        if (process.argv.includes('--no-clear') === false) {
            await Promise.all([
                User.deleteMany({}),
                Item.deleteMany({}),
                ItemRequest.deleteMany({}),
                Rental.deleteMany({}),
                Review.deleteMany({})
            ]);
        }
        if (data.users) {
            const users = data.users;
            for (let i = 0; i < users.length; i++) {
                users[i].password = await bcrypt.hash(String(users[i].password), saltRounds);      
            }
            await User.insertMany(data.users);          
        }      
        if (data.items) await Item.insertMany(data.items);
        if (data.requests) await ItemRequest.insertMany(data.requests);
        if (data.rentals) await Rental.insertMany(data.rentals);
        if (data.reviews) await Review.insertMany(data.reviews);
        await mongoose.disconnect();
        console.log('Successfully Seeded the Database!');
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
```

Add `"seed": "node scripts/seed.js"` to `package.json` scripts.

---

## 2. Top-level structure

```json
{
  "users": [],
  "items": [],
  "requests": [],
  "rentals": [],
  "reviews": []
}
```

- All arrays are optional; omit empty ones. 
- **Order matters:** `users` → `items` → `requests` → `rentals` → `reviews`. (MongoDB won't error on dangling refs, but `populate` won't work unless targets exist.) 
- **`clear`:** `deleteMany({})` before inserting, or `--no-clear`. 

---

## 3. `_id` rules (REQUIRED for references)

- `_id` is `mongoose.Schema.Types.ObjectId`. 
- Provide explicit `_id` as a **valid 24-hex-character string**: `"661a0f5e8b1c2d3e4f5a6b01"`. 
- Characters allowed: `0-9`, `a-f`. Must be exactly 24 chars. 
- `"alice"`, `"user1"`, `"u1"`, `""` are **NOT** valid ObjectIds. 
- If you **omit `_id`**, Mongoose **auto-generates** one — but then JSON **can't reference it** (you won't know it before inserting). 

Generate valid ids with Node:
```js
require('mongoose').Types.ObjectId().toString();
// or 12-byte hex; just need 24 hex chars.
```

**Recommendation:** hand-pick stable 24-hex ids and reference them.

---

## 4. Reference map (FK-style linking)

MongoDB doesn't enforce foreign keys. Link by matching `_id` strings. Plain `insertMany` does **not** resolve custom `key`s — use explicit `_id`s.

| Field | Points to | Target `_id` |
|-------|-----------|--------------|
| `item.owner` | `User._id` | user `_id` |
| `itemrequest.requester` | `User._id` | user `_id` |
| `itemrequest.comments.author` | `User._id` | user `_id` |
| `itemrequest.comments.listingUrl` | free string URL (optional) | not a FK |
| `rental.item` | `Item._id` | item `_id` |
| `rental.lister` | `User._id` | user `_id` |
| `rental.renter` | `User._id` | user `_id` |
| `review.item` | `Item._id` | item `_id` |
| `review.reviewer` | `User._id` | user `_id` |
| `user.listedItems[]` | `Item._id` | item `_id`s |
| `user.history[]` | `Rental._id` | rental `_id`s |

**Cross-link arrays aren't auto-built.** If you want `populate` to work, include `user.listedItems` / `user.history` in JSON with matching `_id`s, or omit them.

---

## 5. `users` schema (`models/UserModel.js`)

**Required:** `firstName`, `lastName`, `username`, `email`, `password`. 
**Unique:** `username` (lowercased + trimmed), `email` (lowercased + trimmed). 
**Password:** currently **plain text** + compared `user.password !== req.body.password`. Seed `password` as given. (Optional `--hash-passwords` + `bcrypt` if you wire it.) 

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `_id` | ObjectId | no | auto | 24-hex |
| `firstName` | String | yes | — | trim |
| `lastName` | String | yes | — | trim |
| `username` | String | yes | — | unique, lowercase, trim |
| `email` | String | yes | — | unique, lowercase, trim |
| `password` | String | yes | — | plain currently |
| `profilePic` | String | no | `/assets/images/profile-picture-placeholder.jpg` | |
| `profileBanner` | String | no | `/assets/images/profile-cover-placeholder.jpg` | |
| `bio` | String | no | `Hi! Welcome to my Page!` | maxlength 500 |
| `renterScore` | Number | no | 0 | 0-5 |
| `renterRank` | Number | no | 1 | 1-5 |
| `listerScore` | Number | no | 0 | 0-5 |
| `verificationDetails.status` | String | no | `unverified` | `unverified` / `pending` / `verified` / `rejected` |
| `verificationDetails.idType` | String | no | — | |
| `verificationDetails.validIdUrl` | String | no | — | |
| `verificationDetails.verifiedDate` | Date | no | — | ISO string |
| `listedItems` | [ObjectId→Item] | no | `[]` | |
| `history` | [ObjectId→Rental] | no | `[]` | |
| `paymentAccountDetails` | array | no | `[]` | `paymentMethod` `GCash/BPI/BDO/VISA/PayMaya/ShopeePay`, `accountName`, `accountNumber` (4-24, trim) |
| `phoneNumber` | String | no | — | |
| `location.address` | String | no | — | |
| `location.city` | String | no | — | |
| `location.country` | String | no | — | |
| `accountStatus` | String | no | `active` | `active` / `suspended` / `banned` |
| `reviewCount` | Number | no | 0 | |
| `listerReviewCount` | Number | no | 0 | |
| `createdAt` | Date | no | auto | `timestamps`, no `updatedAt` |

**Template:**

```json
{
  "_id": "661a0f5e8b1c2d3e4f5a6b01",
  "firstName": "Alice",
  "lastName": "Reyes",
  "username": "alice",
  "email": "alice@example.com",
  "password": "password123",
  "profilePic": "/assets/images/profile-picture-placeholder.jpg",
  "profileBanner": "/assets/images/profile-cover-placeholder.jpg",
  "bio": "Renting everything.",
  "renterScore": 4.5,
  "renterRank": 2,
  "listerScore": 5,
  "reviewCount": 1,
  "listerReviewCount": 1,
  "verificationDetails": { "status": "verified" },
  "listedItems": ["661a0f5e8b1c2d3e4f5a6c01"],
  "history": ["661a0f5e8b1c2d3e4f5a6d01"],
  "paymentAccountDetails": [
    { "paymentMethod": "GCash", "accountName": "Alice Reyes", "accountNumber": "09171234567" }
  ],
  "phoneNumber": "09171234567",
  "location": { "address": "1 Main St", "city": "Biñan", "country": "Philippines" },
  "accountStatus": "active",
  "createdAt": "2026-12-01T00:00:00.000Z"
}
```

**Minimal valid:**

```json
{
  "_id": "661a0f5e8b1c2d3e4f5a6b01",
  "firstName": "Alice",
  "lastName": "Reyes",
  "username": "alice",
  "email": "alice@example.com",
  "password": "password123"
}
```

---

## 6. `items` schema (`models/ItemModel.js`)

**Required:** `owner`, `title`, `dailyRate`. 

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `_id` | ObjectId | no | auto | |
| `owner` | ObjectId→User | yes | — | match a user `_id` |
| `title` | String | yes | — | trim |
| `description` | String | no | `""` | trim |
| `category` | String | no | `Others` | e.g. `Digital Devices`, `Power Tools`, `Lighting Equipment`, `Hair Care Tools`, `Childcare Items`, `Others` |
| `condition` | String | no | `Good` | `Brand New` / `Like New` / `Good` / `Fair` |
| `listingType` | String | no | `Rent Only` | `Rent Only` / `Try-Before-Buy` |
| `dailyRate` | Number | yes | — | min 0 |
| `tbbPrice` | Number | no | 0 | min 0 |
| `deposit` | Number | no | 0 | min 0 |
| `minDays` | Number | no | 1 | min 1 |
| `maxDays` | Number | no | 30 | min 1 |
| `location` | String | no | `""` | trim |
| `rules` | String | no | `""` | trim |
| `image` | [String] | no | `["/assets/images/items/notfound.png"]` | array of URLs/data-URIs |
| `status` | String | no | `Available` | `Available` / `Returned` / `Rented` |
| `rentalCount` | Number | no | 0 | min 0 |
| `createdAt`/`updatedAt` | Date | no | auto | `timestamps` |

**Template:**

```json
{
  "_id": "661a0f5e8b1c2d3e4f5a6c01",
  "owner": "661a0f5e8b1c2d3e4f5a6b01",
  "title": "PlayStation 5 Console",
  "description": "Clean PS5 with two controllers.",
  "category": "Digital Devices",
  "condition": "Good",
  "listingType": "Rent Only",
  "dailyRate": 300,
  "tbbPrice": 0,
  "deposit": 1000,
  "minDays": 1,
  "maxDays": 30,
  "location": "Biñan",
  "rules": "No smoking near console.",
  "image": ["/assets/images/items/ps5.png"],
  "status": "Available",
  "rentalCount": 0
}
```

**Try-Before-Buy adds `tbbPrice`** + `listingType: "Try-Before-Buy"`. 

**Minimal valid:**

```json
{ "_id": "661a0f5e8b1c2d3e4f5a6c01", "owner": "661a0f5e8b1c2d3e4f5a6b01", "title": "PS5", "dailyRate": 300 }
```

---

## 7. `requests` schema (`models/ItemRequestModel.js`)

**Required:** `requester`, `title`. 

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `_id` | ObjectId | no | auto | |
| `requester` | ObjectId→User | yes | — | match user `_id` |
| `title` | String | yes | — | trim |
| `description` | String | no | `""` | trim |
| `category` | String | no | `Others` | `Digital Devices` / `Power Tools` / `Lighting Equipment` / `Hair Care Tools` / `Childcare Items` / `Others` |
| `image` | String | no | `""` | |
| `status` | String | no | `open` | `open` / `closed` |
| `comments` | array | no | `[]` | see below |
| `createdAt`/`updatedAt` | Date | no | auto | `timestamps` |

**`comments` item** (`commentSchema`, `_id:false`):

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `author` | ObjectId→User | yes | — | match user `_id` |
| `body` | String | yes | — | trim |
| `listingUrl` | String | no | `""` | trim, optional link |
| `createdAt` | Date | no | `Date.now` | ISO string |

**Template:**

```json
{
  "_id": "661a0f5e8b1c2d3e4f5a6e01",
  "requester": "661a0f5e8b1c2d3e4f5a6b02",
  "title": "Looking for a karaoke machine",
  "description": "For a weekend party.",
  "category": "Digital Devices",
  "image": "",
  "status": "open",
  "comments": [
    {
      "author": "661a0f5e8b1c2d3e4f5a6b01",
      "body": "I can lend mine!",
      "listingUrl": "/item-details/661a0f5e8b1c2d3e4f5a6c01",
      "createdAt": "2026-12-01T10:00:00.000Z"
    }
  ]
}
```

**Minimal valid:** `{ "_id": "661a0f5e8b1c2d3e4f5a6e01", "requester": "661a0f5e8b1c2d3e4f5a6b01", "title": "Need a drill" }`. 

> Note: `requests` = `ItemRequest`. **Different from `items`.** 

---

## 8. `rentals` schema (`models/RentalModel.js`)

**Required:** `item`, `lister`, `renter`, `startDate`, `endDate`, `dueDate`, `rentalFee`. 

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `_id` | ObjectId | no | auto | |
| `item` | ObjectId→Item | yes | — | match item `_id` |
| `lister` | ObjectId→User | yes | — | match user `_id` |
| `renter` | ObjectId→User | yes | — | match user `_id` |
| `startDate` | Date | yes | — | ISO string |
| `endDate` | Date | yes | — | ISO string |
| `dueDate` | Date | yes | — | ISO string |
| `rentalFee` | Number | yes | — | min 0 |
| `deposit` | Number | no | 0 | min 0 |
| `totalFee` | Number | no | 0 | min 0 |
| `status` | String | no | `pending` | `pending` / `approved` / `active` / `overdue` / `returned` / `completed` / `cancelled` |
| `returnedOnTime` | Boolean | no | null | |
| `depositRefunded` | Boolean | no | null | |
| `renterRating` | Number | no | — | 1-5; leave unset for rate-renter testing |
| `renterReview` | String | no | — | trim |
| `listingType` | String | no | `Rent Only` | `Rent Only` / `Try-Before-Buy` |
| `tbbPrice` | Number | no | 0 | min 0 |
| `createdAt`/`updatedAt` | Date | no | auto | `timestamps` |

**Template:**

```json
{
  "_id": "661a0f5e8b1c2d3e4f5a6d01",
  "item": "661a0f5e8b1c2d3e4f5a6c01",
  "lister": "661a0f5e8b1c2d3e4f5a6b01",
  "renter": "661a0f5e8b1c2d3e4f5a6b02",
  "startDate": "2026-12-01T00:00:00.000Z",
  "endDate": "2026-12-03T00:00:00.000Z",
  "dueDate": "2026-12-03T00:00:00.000Z",
  "rentalFee": 600,
  "deposit": 1000,
  "totalFee": 1600,
  "status": "completed",
  "returnedOnTime": true,
  "depositRefunded": true,
  "listingType": "Rent Only"
}
```

**Tips for testing features:**
- `pending` / `approved` / `active` → test dashboard **approve / mark-returned / complete** buttons. 
- `completed` with **no** `renterRating` → test **rate-renter**. 
- `returned` / `completed` + no `renterRating` → `returnedRentalId`. 
- Link `user.history` + `user.listedItems` manually if you want populated profiles. 

---

## 9. `reviews` schema (`models/ReviewModel.js`)

**Required:** `item`, `reviewer`. 

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `_id` | ObjectId | no | auto | |
| `item` | ObjectId→Item | yes | — | match item `_id` |
| `reviewer` | ObjectId→User | yes | — | match user `_id` |
| `reviewText` | String | no | `""` | trim |
| `rating` | Number | no | 0 | 0-5 |
| `createdAt`/`updatedAt` | Date | no | auto | `timestamps` |

**Template:**

```json
{
  "item": "661a0f5e8b1c2d3e4f5a6c01",
  "reviewer": "661a0f5e8b1c2d3e4f5a6b02",
  "reviewText": "Works great.",
  "rating": 5
}
```

**`rating` affects `averageRating`** shown on marketplace + `Review` aggregation. `reviewText` optional. 

---

## 10. `Date` format

Use ISO 8601 strings; Mongoose casts to `Date`:
```json
"startDate": "2026-12-01T00:00:00.000Z"
```

---

## 11. `insertMany` notes

- Runs **schema validation**. Missing `required`, bad `enum`, out-of-range `min/max`, `_id` not ObjectId-castable → error. 
- `unique` (`username`,`email`) → **duplicate key error**. 
- `ordered: true` default → stops on first error. 
- Defaults + `trim` + `lowercase` applied. `timestamps`. 
- **No reference resolution** + **no `populate` until targets exist.** 

---

## 12. Customizable seeds

- Choose any JSON path. 
- `users/items/requests/rentals/reviews`. 
- Add/remove docs; keep `_id`s 24-hex + reference matching `_id`s. 
- Set `username`, `email`, `password`, `verificationDetails`, `status`, `listingType`, `condition`, `category`, `renterScore`, `listerScore`, etc. 
- `--no-clear` vs clear. 

---

## 13. Blank combined template

```json
{
  "users": [
    { "_id": "661a0f5e8b1c2d3e4f5a6b01", "firstName": "", "lastName": "", "username": "", "email": "", "password": "" }
  ],
  "items": [
    { "_id": "661a0f5e8b1c2d3e4f5a6c01", "owner": "661a0f5e8b1c2d3e4f5a6b01", "title": "", "dailyRate": 0 }
  ],
  "requests": [
    { "_id": "661a0f5e8b1c2d3e4f5a6e01", "requester": "661a0f5e8b1c2d3e4f5a6b01", "title": "" }
  ],
  "rentals": [
    { "_id": "661a0f5e8b1c2d3e4f5a6d01", "item": "661a0f5e8b1c2d3e4f5a6c01", "lister": "661a0f5e8b1c2d3e4f5a6b01", "renter": "661a0f5e8b1c2d3e4f5a6b01", "startDate": "2026-12-01T00:00:00.000Z", "endDate": "2026-12-02T00:00:00.000Z", "dueDate": "2026-12-02T00:00:00.000Z", "rentalFee": 0 }
  ],
  "reviews": [
    { "item": "661a0f5e8b1c2d3e4f5a6c01", "reviewer": "661a0f5e8b1c2d3e4f5a6b01", "reviewText": "", "rating": 0 }
  ]
}
```
