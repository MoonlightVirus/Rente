// Controller for static pages (footer pages)
const pageController = {
    getAboutUs: function (req, res) { 
        res.render('footerPages/about-us'); 
    },
    getFaq: function (req, res) { 
        res.render('footerPages/faq'); 
    },
    getTermsOfService: function (req, res) { 
        res.render('footerPages/terms-of-service'); 
    },
    getPrivacyPolicy: function (req, res) { 
        res.render('footerPages/privacy-policy'); 
    },
    getRentalTerms: function (req, res) { 
        res.render('footerPages/rental-terms-template'); 
    }
};

module.exports = pageController;
