//this is where we connect controller functions to HTTP requests
/**
 * example: app.get('/', getIndex);
 */

// import module `express`
const express = require('express');
const multer = require('multer');
const app = express();

/**
 * This will keep the upload in memory instead of the server disk.
 * The controllers store the uploads as URI in mongodb
 * 2mb limit is a guardrail for mongodb's 16mb docu limit
 */
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: function (req, file, cb) {
        cb(null, file.mimetype.startsWith('image/'));
    }
});

// import controllers
const controller = require('../controllers/controller.js');
const signupController = require('../controllers/signupController.js');
const dashboardController = require('../controllers/dashboardController.js');
const marketplaceController = require('../controllers/marketplaceController.js');
const paymentController = require('../controllers/paymentController.js');
const profileController = require('../controllers/profileController.js');
const rentalController = require('../controllers/rentalController.js');
const settingsController = require('../controllers/settingsController.js');
const pageController = require('../controllers/pageController.js');

// Index
app.get('/', controller.getIndex);
app.get('/login', controller.getLogin);
app.get('/signup', signupController.getSignUp);

// User auth
app.post('/signup', signupController.registerUser);
app.post('/login', signupController.loginUser);
app.get('/logout', signupController.logoutUser);

// Dashboard
app.get('/dashboard', dashboardController.getDashboardLister);
app.get('/dashboard/renter', dashboardController.getDashboardRenter);

// Marketplace
app.get('/marketplace', marketplaceController.getMarketplace);
app.get('/item-requests', marketplaceController.getItemRequests);
app.post('/item-requests', upload.single('imageFile'), marketplaceController.postItemRequest);
app.get('/item-requests/:id', marketplaceController.getRequestPost);
app.get('/item-requests/:id/edit', marketplaceController.getEditRequest);
app.post('/item-requests/:id/edit', marketplaceController.updateRequest);
app.post('/item-requests/:id/comments', marketplaceController.postRequestComment);
app.post('/item-requests/:id/close', marketplaceController.closeRequest);

app.get('/list-items', marketplaceController.getListItems);
app.post('/list-items', upload.array('imageFile', 5), marketplaceController.postListItem);

app.get('/item-details/:id', marketplaceController.getItemDetails);
app.get('/item-details', marketplaceController.getItemDetails);
app.get('/item-details/:id', marketplaceController.getItemDetails);
app.get('/sample-expanded-post', marketplaceController.getSampleExpandedPost);
app.get('/item-details-reviews/:id', marketplaceController.getItemDetailsReviews);
app.post('/item-details-reviews/:id', marketplaceController.postItemReview);
app.get('/item-details-rentalterms/:id', marketplaceController.getItemDetailsRentalTerms);

// Profile
app.get('/profile/edit/:id', profileController.getProfileEdit);
app.post('/profile/edit/:id', upload.single('profilePic'), profileController.updateProfile);
app.get('/profile/edit', profileController.getProfileEdit);
app.post('/profile/edit', upload.single('profilePic'), profileController.updateProfile);
app.get('/profile', profileController.getProfileEdit);

app.get('/profile/listings/:id', profileController.getProfileListings);
app.get('/profile/listings/:id/edit', profileController.getEditListing);
app.post('/profile/listings/:id/edit', profileController.updateListing);
app.post('/profile/listings/:id/delete', profileController.deleteListing);

app.get('/rentals/:id/rate-renter', profileController.getRateRenter);
app.post('/rentals/:id/rate-renter', profileController.submitRenterRating);

app.get('/profile/listings', profileController.getProfileListings);
app.get('/profile/history/:id', profileController.getProfileHistory);
app.get('/profile/history', profileController.getProfileHistory);

app.get('/lister/:id', profileController.getListerProfile);

// Settings
app.get('/settings/account', settingsController.getAccountSettings);
app.post('/settings/account/password', settingsController.changePassword);
app.post('/settings/account/verify', upload.single('idFile'), settingsController.uploadId);

// Static pages (footer pages)
app.get('/about', pageController.getAboutUs);
app.get('/faq', pageController.getFaq);
app.get('/terms', pageController.getTermsOfService);
app.get('/privacy-policy', pageController.getPrivacyPolicy);
app.get('/rental-terms', pageController.getRentalTerms);

// Payment
//redundant
app.get('/payment/payment/:itemId', paymentController.getPaymentPayment);
app.post('/payment/payment/:itemId', paymentController.submitPaymentRequest);


app.get('/payment/options/:itemId', paymentController.getPaymentOptions);
app.post('/payment/options/:itemId', paymentController.postPaymentOptions);
app.get('/payment/terms', paymentController.getPaymentTerms);

// Rental actions
app.post('/rentals/:id/approve', rentalController.approveRental);
app.post('/rentals/:id/mark-returned', rentalController.markReturned);
app.post('/rentals/:id/complete', rentalController.completeRental);

module.exports = app;
