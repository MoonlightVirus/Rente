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
});