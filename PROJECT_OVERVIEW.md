# Rente — Project Overview

This document explains how the Rente app is built. It is meant for our group so everyone can understand the flow without digging through every file.

---

## 1. Architecture (MVC)

We use **Model–View–Controller**:

- **Models** (`models/`) → database schemas and DB helpers
- **Views** (`views/`) → Handlebars (`.hbs`) templates
- **Controllers** (`controllers/`) → logic that connects routes to models/views
- **Routes** (`routes/routes.js`) → maps URLs to controller functions

Flow of a request:

```
Browser → Route → Controller → Model (MongoDB) → View (HBS) → Browser
```

---

## 2. Tech stack

- Node.js + Express
- MongoDB + Mongoose
- Handlebars (HBS) for server-side templates
- jQuery for small UI interactions
- Multer for file uploads (stored as data URIs in MongoDB)
- express-session for login sessions

---

## 3. Database design

### User (`models/UserModel.js`)
Main account document.

Fields:
- `firstName`, `lastName`, `username`, `email`, `password`
- `profilePic`, `profileBanner`, `bio`
- `renterScore` (0–5), `renterRank` (1–5)
- `listerScore`, `listerReviewCount`
- `verificationDetails` (status, idType, validIdUrl, verifiedDate)
- `listedItems` → array of `Item` ObjectIds
- `history` → array of `Rental` ObjectIds
- `phoneNumber`, `location` (address, city, country)
- `accountStatus`, `reviewCount`, `followersCount`, `followingCount`
- `createdAt`

`displayName` is a virtual field (`firstName + " " + lastName`).

### Item (`models/ItemModel.js`)
One document per listing.

Fields:
- `owner` → User ObjectId
- `title`, `description`, `category`, `condition`
- `listingType` (Rent Only / Try-Before-Buy)
- `dailyRate`, `deposit`, `minDays`, `maxDays`
- `location`, `rules`, `image` (array of data URIs)
- `status` (Available / Rented / Paused / Archived)
- `rentalCount`

### Rental (`models/RentalModel.js`)
One document per rental transaction.

Fields:
- `item`, `lister`, `renter` → ObjectIds
- `startDate`, `endDate`, `dueDate`
- `rentalFee`, `deposit`
- `status` (approved, active, overdue, returned, completed, not_returned)
- `item_condition` (damaged / not_damaged, recorded when returned)
- `returnedOnTime`, `depositRefunded`
- `renterRating`, `renterReview`

### ItemRequest (`models/ItemRequestModel.js`)
Text posts where users request items.

Fields:
- `requester` → User ObjectId
- `title`, `description`, `category`, `image`
- `status` (open / closed)
- `comments` (array of offers with author, body, listingUrl, createdAt)

---

## 4. Routes & controllers

### Auth
- `GET /` → landing page
- `GET /login`, `POST /login` → login
- `GET /signup`, `POST /signup` → register
- `GET /logout` → clear session

### Dashboard
- `GET /dashboard` → lister dashboard
- `GET /dashboard/renter` → renter dashboard

### Marketplace
- `GET /marketplace` → list items (supports `?category=` and `?search=`)
- `GET /item-details/:id` → single item
- `GET /list-items`, `POST /list-items` → publish a listing
- `GET /item-requests`, `POST /item-requests` → request feed / create request
- `GET /item-requests/:id` → single request post
- `POST /item-requests/:id/comments` → add offer/comment
- `POST /item-requests/:id/close` → close request

### Profile
- `GET /profile/edit`, `POST /profile/edit` → view/edit profile
- `GET /profile/listings`, `GET /profile/history` → dynamic listings/history
- `GET /lister/:id` → read-only lister profile
- `GET /rentals/:id/rate-renter`, `POST /rentals/:id/rate-renter` → rate renter

### Settings
- `GET /settings/account`, `POST /settings/account/password`, `POST /settings/account/verify`
- `GET /settings/privacy`, `GET /settings/notifications`, `GET /settings/help`

### Static pages
- `/about`, `/faq`, `/terms`, `/privacy-policy`, `/rental-terms`

### Payment
- `GET /payment/options`, `GET /payment/payment`, `GET /payment/terms`

---

## 5. Views & template engine (HBS)

### Partials
Shared header and footer:
```hbs
{{> header}}
{{> footer}}
```
Registered in `index.js` via `hbs.registerPartials(...)`.

### Helpers
- `toFixed` → formats numbers (e.g. `4.0`)
- `equalityStuff` → equality check (`a === b`)

### Forms
Forms use `method="POST"` and `enctype="multipart/form-data"` when uploading files. Example:
```html
<form action="/profile/edit" method="POST" enctype="multipart/form-data">
```

### Dynamic rendering
- `{{#if user}}...{{/if}}` → show content only if user exists
- `{{#each listings}}...{{/each}}` → loop through items
- `{{#if (equalityStuff status "verified")}}...{{/if}}` → conditional rendering

---

## 6. Key features implemented

### Auth & session
- Register/login with email + password (plain text for now).
- Session stores `userId` so the app knows who is logged in.
- Wrong login shows a red error message.

### Profile
- Profile edit form updates DB fields.
- Profile picture upload stored as data URI.
- History shows rentals where user is the renter.
- Listings show items owned by the user.
- Lister profile (read-only) shows a user’s listings.

### Marketplace
- Lists active/Available items.
- Item details page shows all uploaded images with clickable thumbnails.
- Lister name links to their profile.

### Rental lifecycle
Statuses: `approved → active/overdue → returned → completed` (with `not_returned` as a violation state)
- Payment immediately creates an `approved` rental; there is no separate pending/approve step.
- Lister dashboard has action buttons (Mark Returned, Complete) and records `item_condition` on return.
- Item status syncs (rented on payment approval, returned as a hidden checkpoint, available on complete).
- Rating becomes available after return.

### Rental requests
- Users post requests with optional image upload.
- Others comment/offer with optional listing link.
- Requester can close their request.
- Category filtering and search.

### Ratings
- Renter and lister scores (0–5).
- Stars rendered dynamically.
- Rate renter button appears only for returned/completed rentals and disappears after rating.

---

## 7. File upload handling
Multer is configured with memory storage:
```js
const upload = multer({ storage: multer.memoryStorage() });
```
Controllers convert uploaded files to data URIs:
```js
function imageDataUri(file) {
    return `data:` + file.mimetype + `;base64,` + file.buffer.toString(`base64`);
}
```
This stores images directly in MongoDB as strings.

---

## 8. How to run
1. `npm ci`
2. Create `.env` with `HOSTNAME` and `PORT`
3. `npx supervisor index.js`
4. Open `http://<hostname>:<port>`

---

## 9. Notes for the team
- Passwords are stored in plain text for now (hashing is a TODO).
- Sessions are in-memory (lost on server restart).
- Some pages still use “latest user” fallback when no session exists.
- Item status enum includes `Available` (legacy) and `active` (newer) — both are treated as available. (No changes made here; just documenting.)