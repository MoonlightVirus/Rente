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


    $('.rent-items').on('click', function(){
        window.location.replace("/marketplace");
    })

    $('.list-items').on('click', function(){
        window.location.replace("/list-items");
    })

    $('.request-nav-btn').on('click', function(){
        window.location.replace("/item-requests");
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

    if ($('#successNotif').hasClass('show')) {
        setTimeout(function () {
            $('#successNotif').removeClass('show');
        }, 5000);
    }

});

function showSuccessMessage(message) {
        var $notif = $('#successNotif');
        $notif.find('.successMessage').text(message);
        $notif.addClass('show');
        setTimeout(function () {
            $('#successNotif').removeClass('show');
        }, 3000);
    }

    
