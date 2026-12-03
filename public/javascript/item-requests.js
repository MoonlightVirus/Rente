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


// Post Request AJAX

    $(document).on('submit', 'form#post-request-form', function (event) {
        event.preventDefault();
        var $form = $(this); 
        var actionStuff = $form.attr('action'); 
        var $btn = $('#submit-request-btn');
        var originalText = $btn.text();

        var formData = new FormData($form[0]);

        $btn.prop('disabled', true).text('Posting...');

        $.ajax({
            url: actionStuff,
            type: 'POST',
            data: formData,
            processData: false,    
            contentType: false,    
            headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' }
        })
        .done(function (response) {
            var fine = !(response && response.success === false);

            if (!fine) { 
                restore();
                return; 
            }

            $form[0].reset();
            window.location.href = '/item-requests';
            restore();
        })
        .fail( function() { 
            restore(); 
        });

        function restore() { 
            $btn.prop('disabled', false).text(originalText);
        }
    });

// End of Post Request AJAX


// Close Request AJAX

    $(document).on('submit', 'form.close-request-form', function (event) {
        event.preventDefault();
        var $form = $(this); 
        var actionStuff = $form.attr('action'); 
        var $btn = $form.find('button').first();

        $btn.prop('disabled', true);

        $.post(actionStuff, $form.serialize(), function (response) {

            var fine = !(response && response.success === false);

            if (!fine) { 
                $btn.prop('disabled', false); 
                return; 
            }

            $form.closest('.extra-footer').find('.close-request-form').remove();
            $form.siblings('#edit-post-btn').remove();
            
            window.location.reload();
        }).fail( function() { 
            $btn.prop('disabled', false); 
        });
    });

// End of Close Request AJAX

// Edit Request AJAX

    $(document).on('submit', 'form#edit-request-form', function (event) {
        event.preventDefault();
        var $form = $(this); 
        var actionStuff = $form.attr('action'); 
        var $btn=$form.find('button[type="submit"],button').first();

        $btn.prop('disabled', true);

        $.post(actionStuff, $form.serialize(), function (response) {

            var fine = !(response && response.success === false);

            if (!fine) { 
                $btn.prop('disabled', false); 
                return; 
            }

            $('#request-display').find('.request-title-text').text($form.find('[name="title"]').val());
            $('#request-display').find('.request-details').text($form.find('[name="description"]').val());
            $form.hide(); $('#request-display').show(); $('#edit-post-btn').show(); $('.close-request-form').show();
            $btn.prop('disabled', false);
        }).fail( function() { 
            $btn.prop('disabled', false); 
        });
    });

// End of Edit Request AJAX

// Search Request AJAXXX

    var itemReqTimer = null;

    $(document).on('input', 'form.request-search-form input[name="item_query"]', function() {
        var que = $(this).val().trim();

        if (que === '') {
            $('#posts-list').hide().empty();
            return;
        }

        clearTimeout(itemReqTimer);
        itemReqTimer = setTimeout(function() {
            var url = '/item-requests?item_query=' + encodeURIComponent(que);
            $('#posts-list').load(url + ' #posts-list', function () {});
        }, 200);
    });

    $(document).on('click', function(event) {
        
        if ($('#search').is(':focus')) {
        
            if (!$(event.target).closest('form.request-search-form').length){
                $('#posts-list').hide();    
            }

        }
        
    });

// End of Search Request AAJAX

});
