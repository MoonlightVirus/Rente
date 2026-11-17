// Request posts are now real forms:
//   #post-request-form -> POST /item-requests          (marketplaceController.postItemRequest)
//   #offer-form        -> POST /item-requests/:id/comments (marketplaceController.postRequestComment)
//
// The only thing left for the browser to do is preview the attached photo and
// stop double submits. Attachments are not persisted yet (there is no upload
// endpoint), so the file input is preview-only and has no `name` attribute.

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
