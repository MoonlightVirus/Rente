// This is where we connect controller functions to HTTP requests
/**
 * example: app.get('/', getIndex);
 */

// import module `express`
const express = require('express');
// import module `multer` for handling file uploads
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

// import middleware for checking user sessions for each controller routes  
const checkSession = require('../middlewares/sessionCheck.js');
const validation = require('../middlewares/validation.js');

// import controllers from ('../controllers/*.js')
const controller = require('../controllers/controller.js');
const signupController = require('../controllers/signupController.js');
const loginController = require('../controllers/loginController.js');
const logoutController = require('../controllers/logoutController.js');
const dashboardController = require('../controllers/dashboardController.js');
const marketplaceController = require('../controllers/marketplaceController.js');
const itemDeetsController = require('../controllers/itemDeetsController.js');
const itemReqsController = require('../controllers/itemReqsController.js');
const paymentController = require('../controllers/paymentController.js');
const profileController = require('../controllers/profileController.js');
const rentalController = require('../controllers/rentalController.js');
const settingsController = require('../controllers/settingsController.js');
const pageController = require('../controllers/pageController.js');



// ====================== INDEX ROUTES ====================== //
app.get('/', controller.getIndex);
app.get('/login', loginController.getLogin);
app.get('/signup', signupController.getSignUp);



// ====================== AUTHENTICATION ROUTES ====================== //
app.post('/signup', validation.signupValidation(), signupController.registerUser);
app.post('/login', validation.loginValidation(), loginController.postLogin);
app.get('/logout', logoutController.getLogout);
app.get('/getCheckUsername', signupController.getCheckUsername);
app.get('/getCheckEmail', signupController.getCheckEmail);
app.get('/getCheckEmail_Login', loginController.getCheckEmail_Login);



// ====================== DASHBOARD ROUTES ====================== //
app.get('/dashboard', checkSession, dashboardController.getDashboardLister);
app.get('/dashboard/renter', checkSession, dashboardController.getDashboardRenter);



// ====================== MARKETPLACE ROUTES ====================== //
app.get('/marketplace', checkSession, marketplaceController.getMarketplace);
app.get('/marketplace/search', checkSession, marketplaceController.getMarketplaceSearch);

// ---------------------- ITEM REQUESTS ROUTES ---------------------- //
app.get('/item-requests', checkSession, itemReqsController.getItemRequests);
app.post('/item-requests', checkSession, upload.single('imageFile'), itemReqsController.postItemRequest);
app.get('/item-requests/:id', checkSession, itemReqsController.getRequestPost);
app.get('/item-requests/:id/edit', checkSession, itemReqsController.getEditRequest);
app.post('/item-requests/:id/edit', checkSession, itemReqsController.updateRequest);
app.post('/item-requests/:id/comments', checkSession, itemReqsController.postRequestComment);
app.post('/item-requests/:id/close', checkSession, itemReqsController.closeRequest);

// ---------------------- LIST ITEMS ROUTES ---------------------- //
app.get('/list-items', checkSession, marketplaceController.getListItems);
app.post('/list-items', checkSession, upload.array('imageFile', 5), marketplaceController.postListItem);
app.get('/sample-expanded-post', checkSession, itemReqsController.getSampleExpandedPost);

// ---------------------- ITEM DETAILS ROUTES ---------------------- //
app.get('/item-details', checkSession, itemDeetsController.getItemDetails);
app.get('/item-details/:id', checkSession, itemDeetsController.getItemDetails);
app.get('/item-details-reviews/:id', checkSession, itemDeetsController.getItemDetailsReviews);
app.post('/item-details-reviews/:id', checkSession, itemDeetsController.postItemReview);
app.get('/item-details-rentalterms/:id', checkSession, itemDeetsController.getItemDetailsRentalTerms);



// ====================== PROFILE ROUTES ====================== //
app.get('/profile', checkSession, profileController.getProfileEdit);

// ---------------------- PROFILE EDIT ROUTES ---------------------- //
app.get('/profile/edit/:id', checkSession, profileController.getProfileEdit);
app.post('/profile/edit/:id', checkSession, upload.single('profilePic'), profileController.updateProfile);
app.get('/profile/edit', checkSession, profileController.getProfileEdit);
app.post('/profile/edit', checkSession, upload.single('profilePic'), profileController.updateProfile);

// ---------------------- PROFILE LISTINGS ROUTES ---------------------- //
app.get('/profile/listings', checkSession, profileController.getProfileListings);
app.get('/profile/listings/:id', checkSession, profileController.getProfileListings);
app.get('/profile/listings/:id/edit', checkSession, profileController.getEditListing);
app.post('/profile/listings/:id/edit', checkSession, profileController.updateListing);
app.post('/profile/listings/:id/delete', checkSession, profileController.deleteListing);

// ---------------------- RATE RENTER ROUTES ---------------------- //
app.get('/rentals/:id/rate-renter', checkSession, profileController.getRateRenter);
app.post('/rentals/:id/rate-renter', checkSession, profileController.submitRenterRating);

// ---------------------- PROFILE HISTORY ROUTES ---------------------- //
app.get('/profile/history/:id', checkSession, profileController.getProfileHistory);
app.get('/profile/history', checkSession, profileController.getProfileHistory);
app.post('/profile/payment-accounts', checkSession, profileController.addPaymentAccount);
app.post('/profile/payment-accounts/:paymentAccountID/delete', checkSession, profileController.deletePaymentAccount);

// ---------------------- LISTER PROFILE ROUTE ---------------------- //
app.get('/lister/:id', checkSession, profileController.getListerProfile);



// ====================== SETTINGS ROUTES ====================== //
app.get('/settings/account', checkSession, settingsController.getAccountSettings);
app.post('/settings/account/password', checkSession, validation.changePassValidation(), settingsController.changePassword);
app.post('/settings/account/verify', checkSession, upload.single('idFile'), settingsController.uploadId);
app.post('/settings/account/delete', checkSession, settingsController.deleteAccount);



// ====================== STATIC / FOOTER PAGES ROUTES ====================== //
app.get('/about', pageController.getAboutUs);
app.get('/faq', pageController.getFaq);
app.get('/terms', pageController.getTermsOfService);
app.get('/privacy-policy', pageController.getPrivacyPolicy);
app.get('/rental-terms', pageController.getRentalTerms);



// ====================== PAYMENT ROUTES ====================== //
app.get('/payment/pricing/:itemId', checkSession, paymentController.getItemPricing);
app.get('/payment/payment/:itemId', checkSession, paymentController.getPaymentPayment);
app.post('/payment/payment/:itemId', checkSession, paymentController.submitPaymentRequest);

// ---------------------- PAYMENT OPTIONS ROUTES ---------------------- //
app.get('/payment/options/:itemId', checkSession, paymentController.getPaymentOptions);
app.post('/payment/options/:itemId', checkSession, paymentController.postPaymentOptions);

// ---------------------- PAYMENT TERMS ROUTE ---------------------- //
app.get('/payment/terms', checkSession, paymentController.getPaymentTerms);



// ====================== RENTALS ROUTES ====================== //
app.post('/rentals/:id/approve', checkSession, rentalController.approveRental);
app.post('/rentals/:id/mark-returned', checkSession, rentalController.markReturned);
app.post('/rentals/:id/complete', checkSession, rentalController.completeRental);

// ====================== ERROR ROUTES ====================== //
app.get('/error', controller.getError);

/*
    exports the object `app` (defined above)
    when another script exports from this file
*/
module.exports = app;
