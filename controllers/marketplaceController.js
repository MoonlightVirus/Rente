const marketplaceController = {
    getMarketplace: function (req, res) { 
        res.render('marketplace/marketplace'); 
    },
    getItemRequests: function (req, res) { 
        res.render('marketplace/item-requests'); 
    },
    getListItems: function (req, res) { 
        res.render('marketplace/list-items'); 
    },
    getItemDetails: function (req, res) {
        res.render('marketplace/item-details'); 
        
    },
    getSampleExpandedPost: function (req, res) { 
        res.render('marketplace/sample-expanded-post'); 
    },
    getItemDetailsReviews: function (req, res) { 
        res.render('marketplace/item-details-reviews'); 
    },
    getItemDetailsRentalTerms: function (req, res) { 
        res.render('marketplace/item-details-rentalterms'); 
    }
};

module.exports = marketplaceController;
