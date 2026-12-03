// Profile pages (listings/history) scripts

$(document).ready(function () {
    // Make listing cards clickable
    $(document).on('click', '.history-card[data-item-id]', function (event) {
        if ($(event.target).closest('button, a, .rate-modal, form').length) {
            return;
        }
        var itemId = $(this).data('item-id');
        if (itemId) {
            window.location.href = '/item-details/' + itemId;
        }
    });

    // Open rate renter modal
    $(document).on('click', '.rate-renter-btn', function (event) {
        event.stopPropagation();
        var rentalId = $(this).data('rental-id');
        if (rentalId) {
            $('#rate-modal-' + rentalId).css('display', 'flex');
        }
    });

    // Close rate renter modal
    $(document).on('click', '.rate-modal .cancel-btn', function (event) {
        event.stopPropagation();
        $(this).closest('.rate-modal').hide();
    });

    $(document).on('change', '#upload-pfp-input', function(event) {
        var file = event.target.files && event.target.files[0];

        if (!file || !file.type.startsWith('image/')) {
            return;
        }

        var reader = new FileReader();

        reader.onload = function (e) {
            $('.pfp-img').attr('src', e.target.result);
            $('.profile-picture img').attr('src', e.target.result)
        }

        reader.readAsDataURL(file);

    });

});
