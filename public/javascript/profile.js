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

    $(document).on('change', '#upload-pfp-input', function (event) {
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

    /* Wax Payment Part
    
     */




    var paymentList = $('#payment-account-list'); // get the loaded list
    var paymentForm = $('.edit-profile-form'); //get the whole form

    //helper classes for payment loading sprites
    var paymentSpriteClasses = {
    Alibaba: 'alibaba',
    GCash: 'gcash',
    PayMaya: 'paymaya',
    BPI: 'bpi',
    BDO: 'bdo',
    Metrobank: 'metrobank'
    };

    function addPaymentSprite(card) {
        var paymentCard = $(card);
        var spriteClass = paymentSpriteClasses[
            paymentCard.attr('data-payment-method')
        ];

        if (!spriteClass) {
            return;
        }

        $('<span>')
            .addClass('paymentsprite payment-account-icon ' + spriteClass)
            .attr('aria-hidden', 'true')
            .prependTo(paymentCard);
    }

    paymentList.find('.payment-account-card').each(function () {
        addPaymentSprite(this);
    });

    //helper classes
    if (paymentList.length && paymentForm.length) { //truthy
        var paymentMethod = $('#payment-method');
        var accountName = $('#payment-account-name');
        var accountNumber = $('#payment-account-number');

        var addButton = $('#payment-account-add-btn');
        var postFields = $('#target-payment-options-appended');

        function isPaymentAccountValid() {
            var tempMethod = paymentMethod.val().trim();
            var tempName = accountName.val().trim();
            var tempNumber = accountNumber.val().trim();

            return tempMethod.length > 0 && tempName.length > 0 && tempNumber.length >= 4 && tempNumber.length <= 24;
        }

        function updateAddButton() {
            var reachedLimit = paymentList.find('.payment-account-card').length >= 10
            addButton.prop('disabled', !isPaymentAccountValid() || reachedLimit);

        }

        
        function createPaymentCard(method, name, number) {
            var tempPaymentOptionsCard = $('<article>').addClass('payment-account-card').attr({
                'data-payment-method': method,
                'data-account-name': name,
                'data-account-number': number
            })
            var tempDetailGroup = $('<div>').append(
                $('<h4>').text(method)
            )
            if (name)
                tempDetailGroup.append($('<p>').text(name));
            if (number)
                tempDetailGroup.append($('<p>').text(number));

            var removeButton = $('<button>').addClass('payment-account-remove-btn').attr('type', 'button').text('Remove');
            addPaymentSprite(tempPaymentOptionsCard);
            return tempPaymentOptionsCard.append(tempDetailGroup, removeButton);
        }
        function addPaymentCard() {
            
            if (addButton.prop('disabled'))
                return;

            var method = paymentMethod.val().trim();
            var name = accountName.val().trim();
            var number = accountNumber.val().trim();

            paymentList.append(createPaymentCard(method, name, number));

            paymentMethod.val('');
            accountName.val('');
            accountNumber.val('');
            updateAddButton();
        }
        function removePaymentCard(button) {
            button.closest('.payment-account-card').remove();
            updateAddButton();
        }

        function serializePaymentAccounts() {
            postFields.empty();

            paymentList.find('.payment-account-card').each(function (index) {
                var currentCard = $(this);

                var values = {
                    paymentMethod: currentCard.attr('data-payment-method'),
                    accountName: currentCard.attr('data-account-name'),
                    accountNumber: currentCard.attr('data-account-number')

                };
                $.each(values, function (fieldName, value) {
                    if (!value)
                        return;

                    $('<input>').attr({
                        type: 'hidden',
                        name: 'paymentAccountDetails[' + index + '][' + fieldName + ']'
                    }).val(value).appendTo(postFields);
                });
            });
        }

        paymentMethod.on('change', updateAddButton);
        accountName.add(accountNumber).on('input', updateAddButton);
        addButton.on('click', addPaymentCard);

        paymentList.on('click', '.payment-account-remove-btn', function () {
            removePaymentCard($(this));
        });

        paymentForm.on('submit', serializePaymentAccounts);

        
    }

    /* Wax Payment Part
    
    */

    var profileForm = $('.edit-profile-form');
    if (!profileForm.length) {
        return;
    }

    function isFilled() {
        var username = validator.trim($('#username-input').val());
        var email = validator.trim($('#email-input').val());
        var displayName = validator.trim($('#display-input').val());
        var bio = validator.trim($('#about-input').val());

        var usernameEmpty = validator.isEmpty(username);
        var emailEmpty = validator.isEmpty(email);
        var displayNameEmpty = validator.isEmpty(displayName);
        var bioEmpty = validator.isEmpty(bio);

        return !usernameEmpty && !emailEmpty && !displayNameEmpty && !bioEmpty;
    }

    function isValidUsername(field, callback) {
        var username = validator.trim($('#username-input').val());

        if (validator.isEmpty(username)) {
            return callback(false);
        }

        $.get('/getCheckUsername', { username: username }, function (result) {
            if (username !== validator.trim($('#username-input').val())) {
                return;
            }

            if (result.username !== username) {
                if (field.is($('#username-input'))) {
                    $('#usernameError').text('');
                }
                return callback(true);
            }

            if (field.is($('#username-input'))) {
                $('#usernameError').text('Username already taken.');
            }
            return callback(false);
        }).fail(function () {
            if (username !== validator.trim($('#username-input').val())) {
                return;
            }

            if (field.is($('#username-input'))) {
                $('#usernameError').text('Could not check username. Please try again.');
            }
            return callback(false);
        });
    }

    function isValidEmail(field, callback) {
        var email = validator.trim($('#email-input').val());

        if (validator.isEmpty(email)) {
            return callback(false);
        }

        $.get('/getCheckEmail', { email: email }, function (result) {
            if (email !== validator.trim($('#email-input').val())) {
                return;
            }

            if (result.email !== email) {
                if (field.is($('#email-input'))) {
                    $('#emailError').text('');
                }
                return callback(true);
            }

            if (field.is($('#email-input'))) {
                $('#emailError').text('Email already registered.');
            }
            return callback(false);
        }).fail(function () {
            if (email !== validator.trim($('#email-input').val())) {
                return;
            }

            if (field.is($('#email-input'))) {
                $('#emailError').text('Could not check email. Please try again.');
            }
            return callback(false);
        });
    }

    function validateField(field, fieldName, error) {
        var value = validator.trim(field.val());
        var empty = validator.isEmpty(value);

        if (empty) {
            field.val('');
            error.text(fieldName + ' should not be empty.');
        } else {
            error.text('');
        }

        var filled = isFilled();

        isValidUsername(field, function (validUsername) {
            isValidEmail(field, function (validEmail) {
                if (filled && validUsername && validEmail) {
                    $('#profile-save-btn').prop('disabled', false);
                } else {
                    $('#profile-save-btn').prop('disabled', true);
                }
            });
        });
    }

    $('#username-input').keyup(function () {
        validateField($('#username-input'), 'Username', $('#usernameError'));
    });

    $('#email-input').keyup(function () {
        validateField($('#email-input'), 'Email', $('#emailError'));
    });

    $('#display-input').keyup(function () {
        validateField($('#display-input'), 'Display name', $('#displayError'));
    });

    $('#about-input').keyup(function () {
        validateField($('#about-input'), 'Bio', $('#aboutError'));
    });

    validateField($('#username-input'), 'Username', $('#usernameError'));
    validateField($('#email-input'), 'Email', $('#emailError'));
    validateField($('#display-input'), 'Display name', $('#displayError'));
    validateField($('#about-input'), 'Bio', $('#aboutError'));

});
