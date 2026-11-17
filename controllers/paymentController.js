const paymentController = {
    getPaymentOptions: function (req, res) { 
        res.render('payment/payment-page-options'); 
    },
    getPaymentPayment: function (req, res) { 
        res.render('payment/payment-page-payment'); 
    },
    getPaymentTerms: function (req, res) { 
        res.render('payment/payment-terms'); 
    }
};

module.exports = paymentController;
