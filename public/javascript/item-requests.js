/**
 * This file is for posting item requests and comments in each
 * refer to marketplaceController.postItemRequest and marketplaceController.postRequestComment
 * FOR IMAGES: multer library (inside routes.js) is gonna read image to memoery, then controller stores image as URI on the post
 */

$(document).ready(function(){

    // Toggle inline edit mode on the expanded request post
    $(document).on('click', '#edit-post-btn', function () {
        $('#request-display').hide();
        $('#edit-post-btn').hide();
        $('.close-request-form').hide();
        $('#edit-request-form').show();
    });

    $(document).on('click', '#cancel-edit-btn', function () {
        $('#edit-request-form').hide();
        $('#edit-post-btn').show();
        $('.close-request-form').show();
        $('#request-display').show();
    });

    $(document).on('change', '#post-attach-pic', function(event){
        var file = event.target.files && event.target.files[0];

        if (file) {
            $('#file-namepreview').text(file.name);
        } else {
            $('#file-namepreview').text('No file chosen');
        }
    });

    $(document).on('submit', '#post-request-form', function(){
        $('#submit-request-btn').text('Posting...').prop('disabled', true);
    });

    $(document).on('submit', '#offer-form', function(){
        $(this).find('.submit-offer-btn').text('Posting...').prop('disabled', true);
    });

});
