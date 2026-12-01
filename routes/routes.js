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

const checkSession = require('../middlewares/sessionCheck.js');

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
app.get('/dashboard', checkSession,dashboardController.getDashboardLister);
app.get('/dashboard/renter', checkSession, dashboardController.getDashboardRenter);

// Marketplace
app.get('/marketplace', checkSession, marketplaceController.getMarketplace);
app.get('/item-requests', checkSession, marketplaceController.getItemRequests);
app.post('/item-requests', checkSession, upload.single('imageFile'), marketplaceController.postItemRequest);
app.get('/item-requests/:id', checkSession, marketplaceController.getRequestPost);
app.get('/item-requests/:id/edit', checkSession, marketplaceController.getEditRequest);
app.post('/item-requests/:id/edit', checkSession, marketplaceController.updateRequest);
app.post('/item-requests/:id/comments', checkSession, marketplaceController.postRequestComment);
app.post('/item-requests/:id/close', checkSession, marketplaceController.closeRequest);

app.get('/list-items', checkSession, marketplaceController.getListItems);
app.post('/list-items', checkSession, upload.array('imageFile', 5), marketplaceController.postListItem);

app.get('/item-details/:id', checkSession, marketplaceController.getItemDetails);
app.get('/item-details', checkSession, marketplaceController.getItemDetails);
app.get('/item-details/:id', checkSession, marketplaceController.getItemDetails);
app.get('/sample-expanded-post', checkSession, marketplaceController.getSampleExpandedPost);
app.get('/item-details-reviews/:id', checkSession, marketplaceController.getItemDetailsReviews);
app.post('/item-details-reviews/:id', checkSession, marketplaceController.postItemReview);
app.get('/item-details-rentalterms/:id', checkSession, marketplaceController.getItemDetailsRentalTerms);

// Profile
app.get('/profile/edit/:id', checkSession, profileController.getProfileEdit);
app.post('/profile/edit/:id', checkSession, upload.single('profilePic'), profileController.updateProfile);
app.get('/profile/edit', checkSession, profileController.getProfileEdit);
app.post('/profile/edit', checkSession, upload.single('profilePic'), profileController.updateProfile);
app.get('/profile', checkSession, profileController.getProfileEdit);

app.get('/profile/listings/:id', checkSession, profileController.getProfileListings);
app.get('/profile/listings/:id/edit', checkSession, profileController.getEditListing);
app.post('/profile/listings/:id/edit', checkSession, profileController.updateListing);
app.post('/profile/listings/:id/delete', checkSession, profileController.deleteListing);

app.get('/rentals/:id/rate-renter', checkSession, profileController.getRateRenter);
app.post('/rentals/:id/rate-renter', checkSession, profileController.submitRenterRating);

app.get('/profile/listings', checkSession, profileController.getProfileListings);
app.get('/profile/history/:id', checkSession, profileController.getProfileHistory);
app.get('/profile/history', checkSession, profileController.getProfileHistory);

app.get('/lister/:id', checkSession, profileController.getListerProfile);

// Settings
app.get('/settings/account', checkSession, settingsController.getAccountSettings);
app.post('/settings/account/password', checkSession, settingsController.changePassword);
app.post('/settings/account/verify', checkSession, upload.single('idFile'), settingsController.uploadId);

// Static pages (footer pages)
app.get('/about', pageController.getAboutUs);
app.get('/faq', pageController.getFaq);
app.get('/terms', pageController.getTermsOfService);
app.get('/privacy-policy', pageController.getPrivacyPolicy);
app.get('/rental-terms', pageController.getRentalTerms);

// Payment
//redundant
app.get('/payment/payment/:itemId', checkSession, paymentController.getPaymentPayment);
app.post('/payment/payment/:itemId', checkSession, paymentController.submitPaymentRequest);


app.get('/payment/options/:itemId', checkSession, paymentController.getPaymentOptions);
app.post('/payment/options/:itemId', checkSession, paymentController.postPaymentOptions);
app.get('/payment/terms', checkSession, paymentController.getPaymentTerms);

// Rental actions
app.post('/rentals/:id/approve', checkSession, rentalController.approveRental);
app.post('/rentals/:id/mark-returned', checkSession, rentalController.markReturned);
app.post('/rentals/:id/complete', checkSession, rentalController.completeRental);

module.exports = app;
