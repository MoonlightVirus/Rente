/**
 * This file is for posting item requests and comments in each
 * refer to marketplaceController.postItemRequest and marketplaceController.postRequestComment
 * FOR IMAGES: multer library (inside routes.js) is gonna read image to memoery, then controller stores image as URI on the post
 */

$(document).ready(function(){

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
