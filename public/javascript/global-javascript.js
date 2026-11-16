// Main Global Javascript File
$(document).ready(function() {
    // Settings Popup Js
    $('#settings-btn').on('click', function(event){
        event.stopPropagation();
        $('.settings-popup').toggleClass('show');
    });
    
    $(document).on('click', function(event){
        if (!$(event.target).closest('.settings-popup-container').length) {
            $('.settings-popup').removeClass('show');
        }
    });

    $('.logout-btn').on('click', function(){
        window.location.replace("../landing/index.html");
    });

    $('#login-form').on('submit', function(event){
        event.preventDefault();
        window.location.replace("../dashboard/dashboard-lister.html");
    });

    $('.rent-items').on('click', function(){
        window.location.replace("../marketplace/marketplace.html");
    })

    $('.list-items').on('click', function(){
        window.location.replace("../marketplace/list-items.html");
    })

    $('.request-nav-btn').on('click', function(){
        window.location.replace("../marketplace/item-requests.html");
    });

    $('#rent-btn').on('click', function(){
        window.location.replace("../payment/payment-page-options.html");
    });

    $('#cancel-btn').on('click', function(){
        window.location.replace("../dashboard/dashboard-lister.html");
    });

    $(document).on('submit', '#payment-options-form', function(event){
        event.preventDefault();
        window.location.replace('../payment/payment-page-payment.html');
    });

    $(document).on('submit', '#payment-form', function(event){
        event.preventDefault();
        window.location.replace('../marketplace/item-details.html');
        alert('Successfully Paid! Kindly Contact the Lister for more details!');
    });


    $('.toggle-password-btn').on('click', function() {
        var $btn = $(this);
        var $input = $btn.siblings('.user-input');

        if ($input.attr('type') === 'password') {
            $input.attr('type', 'text');
            $btn.text('Hide');
        } else {
            $input.attr('type', 'password');
            $btn.text('Show');
        }
    });



});

    function loadFooter(){
        $(".footer-placeholder").load("../footerPages/reusable-footer.html",
        function (response, status, xhr) {
            console.log("Footer loading status:", status);

            if (status === "error") {
                console.error(xhr.status, xhr.statusText);
            }
        });
    }