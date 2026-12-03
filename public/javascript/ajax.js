$(document).ready(function () {

// Delete Listing AJAX

    var activeForm = null;

    $(document).on('submit', 'form.delete-listing-form', function (event) {
        event.preventDefault();              
        activeForm = this;
        $('#delete-confirm').addClass('show'); 
    });

    $(document).on('click', '#delete-cancel', function () {
        $('#delete-confirm').removeClass('show');
        activeForm = null;
    });

    $(document).on('click', '#delete-ok', function () {
        $('#delete-confirm').removeClass('show');
        
        var $form = $(activeForm);
        activeForm = null;

        if (!$form.length) {
            return;
        }

        var actionStuff = $form.attr('action');
        var $card = $form.closest('.history-card');
        var $btn = $form.find('button[type="submit"], button').first();

        $btn.prop('disabled', true);

        $.post(actionStuff, function (response) {
            var fine = true;
            if (response && response.success === false) {
                fine = false;
            }

            if (!fine) {
                $btn.prop('disabled', false);
                return;
            }

            if ($card.length) {
                $card.fadeOut(300, function () {
                    $(this).remove();
                    var remainingCards = $('.history-card[data-item-id]').length;
                    $('.history-count').text(remainingCards + ' Items Listed');
                    if (remainingCards === 0) {
                        $('.history-container').html('<p class="no-listings">No listings yet.</p>');
                    } 
                });
            } else {
                window.location.href = '/profile/listings';
            }
        })
        .fail(function () {
            $btn.prop('disabled', false);
        });
    });

// End of Delete Listing AJAX


// Post Review AJAX

    $(document).on('submit', 'form#item-review-form', function (event) {  
        event.preventDefault();

        var $form = $(this);
        var actionStuff = $form.attr('action');
        var $btn = $form.find('button[type="submit"], button').first();

        var rating = Number($form.find('[name="rating"]').val());
        if (!rating || rating < 1 || rating > 5) { 
            return; 
        }

        $btn.prop('disabled', true);

        $.post(actionStuff, $form.serialize(), function (response) {
            var fine = true;
            if (response && response.success === false) { 
                fine = false; 
            }

            if (!fine) { 
                $btn.prop('disabled', false); 
                return; 
            }

            var url = window.location.pathname;

            $('#item-reviews-div').load(url + ' #item-reviews-div', function () {
                $('.empty-reviews').remove();
                $('#review-form').remove();                 
                $('.nav-button[data-tab="reviews"]').trigger('click');  
            });

            $('#item-rating').load(url + ' #item-rating');  
        })
        .fail(function () { $btn.prop('disabled', false); });
    });

// End of Post Review AJAX

// Post comment / offer AJAX

    $(document).on('submit', 'form#offer-form', function (event) {
        event.preventDefault();

        var $form = $(this);
        var actionStuff = $form.attr('action');
        var $btn = $form.find('button[type="submit"], button').first();

        var body = $form.find('[name="body"]').val().trim();
        if (!body) { 
            return; 
        }                

        var restoreText = $btn.text();
        $btn.prop('disabled', true);
        $btn.text('Posting...');         
        
        function restore() { 
            $btn.prop('disabled', false); 
            $btn.text(restoreText)
        }

        $.post(actionStuff, $form.serialize(), function (response) {
            var fine = true;
            if (response && response.success === false) { 
                fine = false; 
            }

            if (!fine) { 
                restore(); return; 
            }

            var url = window.location.pathname;

            // reload the comments list from server HTML
            $('#comments-feed-list').load(url + ' #comments-feed-list', function () {
                $('.empty-comments').remove();
                $('#comments-count-num').text($('#comments-feed-list .comment-card').length);
            });

            $('#comments-count-num').text('');  

            $form[0].reset();                   
            restore();
        })
        .fail(function () { 
            restore(); 
        });

    });

// End of Post comment / offer AJAX

// Rate Renter AJAX

    $(document).on('submit', 'form[action$="/rate-renter"]', function (event) {
        event.preventDefault();

        var $form = $(this);
        var actionStuff = $form.attr('action');
        var $btn = $form.find('button[type="submit"], button').first();

        var score = Number($form.find('[name="score"]').val());
        if (!score || score < 1 || score > 5) { 
            return; 
        }   

        $btn.prop('disabled', true);

        $.post(actionStuff  , $form.serialize(), function (response) {
            var fine = true;
            if (response && response.success === false) { 
                fine = false; 
            }

            if (!fine) { 
                $btn.prop('disabled', false); 
                return;
            }

            var $modal = $form.closest('.rate-modal');
            if ($modal.length) {
                $modal.hide();
                $modal.siblings('.history-card-footer').remove();
            }

            window.location.reload();
        })
        .fail(function () { 
            $btn.prop('disabled', false); 
        });
    });

// End of Rate Renter AJAX

// History Profile Search Query AJAX

    var historySearchTimer = null;

    $(document).on('input', 'form.history-search-input-wrapper input[name="search"]', function() {
        var que = $(this).val().trim();

        if (que === '') {
            $('#history-profile-list').hide().empty();
            return;
        }

        clearTimeout(historySearchTimer);
        historySearchTimer = setTimeout(function() {
            var url = $(this).closest('form').attr('action');
            $('#history-profile-list').load(url + ' #history-profile-list', function () {});
        }, 200);
    });

// End of History Profile AJAX

// Profile Listings Search Query AJAX

    var listingsSearchTimer = null;

    $(document).on('input', 'form.history-search-input-wrapper input[name="search"]', function() {
        var que = $(this).val().trim();

        if (que === '') {
            $('#listings-profile-list').hide().empty();
            return;
        }

        clearTimeout(listingsSearchTimer);
        listingsSearchTimer = setTimeout(function() {
            var url = $(this).closest('form').attr('action');
            $('#listings-profile-list').load(url + ' #listings-profile-list', function () {});
        }, 200);
    });

// End of Profile Listings AJAX

// Lister Profile Search Query AJAX

    var listerSearchTimer = null;

    $(document).on('input', 'form.history-search-input-wrapper input[name="search"]', function() {
        var que = $(this).val().trim();

        if (que === '') {
            $('#lister-profile-list').hide().empty();
            return;
        }

        clearTimeout(listerSearchTimer);
        listerSearchTimer = setTimeout(function() {
            var url = $(this).closest('form').attr('action');
            $('#lister-profile-list').load(url + ' #lister-profile-list', function () {});
        }, 200);
    });

// End of Lister Profile AJAX

// Account Deletion AJAX

    $(document).on('click', '.delete-account-btn', function () {
        if (!confirm('Are you sure you want to delete your account? This cannot be undone.')) {
            return;
        }

        var $btn = $(this);
        $btn.prop('disabled', true).text('Deleting...');

        $.post('/settings/account/delete', function (response) {
            var fine = true;
            if (response && response.success === false) {
                fine = false;
            }

            if (!fine) {
                $btn.prop('disabled', false).text('Delete Account');
                return;
            }

            showSuccessMessage('Account created successfully.');
            setTimeout(function () {
                window.location.href = response.redirect || '/login';
            }, 1500);
        })
        .fail(function () {
            $btn.prop('disabled', false).text('Delete Account');
        });
    });

// End of Account Deletion AJAX

});