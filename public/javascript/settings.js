/* --- JS for all the Settings Pages --- */

$(document).ready(function() {
    $('.toggle-password-btn').on('click', function() {
        var $btn = $(this);
        var $input = $btn.siblings('.username-input');

        if ($input.attr('type') === 'password') {
            $input.attr('type', 'text');
            $btn.text('Hide');
        } else {
            $input.attr('type', 'password');
            $btn.text('Show');
        }
    });

    $('#id-file-input').on('change', function () {
        var file = this.files && this.files[0];

        if (!file) {
            $('#id-preview').hide().attr('src', '');
            return;
        }


        if (file.type.startsWith('image/')) {
            var reader = new FileReader();

            reader.onload = function (e) {
                $('#id-preview').attr('src', e.target.result).show();   
            };

            reader.readAsDataURL(file);
        } else {
            $('#id-preview').hide().attr('src', '');
        }

    });

    var pwForm = $('form[action="/settings/account/password"]');

    function passFilled() {
        var currentPassword = validator.trim(pwForm.find('#currentPassword').val());
        var newPassword = validator.trim(pwForm.find('#newPassword').val());

        var currentEmpty = validator.isEmpty(currentPassword);
        var newEmpty = validator.isEmpty(newPassword);

        return !currentEmpty && !newEmpty;
    }

    function isValidNewPassword(field) {
        var validPass = false;

        var password = validator.trim(pwForm.find('#newPassword').val());
        var isValidLength = validator.isLength(password, { min: 8 });

        if (isValidLength) {
            if (field.is(pwForm.find('#newPassword')))
                $('#newPasswordError').text('');

            validPass = true;
        }
        else {
            if (field.is(pwForm.find('#newPassword')))
                $('#newPasswordError').text('Password should contain at least 8 characters.');
        }

        return validPass;
    }

    function validatePwField(field, fieldName, error) {
        var pwVal = validator.trim(field.val());
        var empty = validator.isEmpty(pwVal);

        if (empty) {
            field.val('');
            error.text(fieldName + ' should not be empty.');
        }
        else
            error.text('');

        var filled = passFilled();
        var validPassword = isValidNewPassword(field);

        if (filled && validPassword)
            $('#change-password-btn').prop('disabled', false);
        else
            $('#change-password-btn').prop('disabled', true);
    }

    pwForm.find('#currentPassword').keyup(function () {
        validatePwField($('#currentPassword'), 'Current password', $('#currentPasswordError'));
    });

    pwForm.find('#newPassword').keyup(function () {
        validatePwField($('#newPassword'), 'Password', $('#newPasswordError'));
    });

    pwForm.on('submit', function (event) { 
        var filled = passFilled();
        var validPass = isValidNewPassword(pwForm.find('#newPassword'));

        if (!(filled && validPass)) {
            event.preventDefault();  
            return;
        }

        $.post(pwForm.attr('action'), pwForm.serialize(), function (response) {
            var fine = !(response && response.success === false);

            if (!fine) {
                if (response && response.errors) {
                    if (response.errors.currentPassword) {
                        $('#currentPasswordError').text(response.errors.currentPassword);
                    }

                    if (response.errors.newPassword) {
                        $('#newPasswordError').text(response.errors.newPassword);
                    }

                }

                return;
            }

            $('#successNotif').find('.successMessage').text('Password changed successfully.');
            $('#successNotif').addClass('show');
            setTimeout(function () { $('#successNotif').removeClass('show'); }, 3000);
            pwForm[0].reset();
            $('#change-password-btn').prop('disabled', true);   
        })
        .fail(function () {
            $('#newPasswordError').text('Error Changing Password!');
        });
    });

});