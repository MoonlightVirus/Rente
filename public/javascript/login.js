$(document).ready(function () {

    function isFilled() {

        var email = validator.trim($('#email').val());
        var password = validator.trim($('#password').val());

        var emailEmpty = validator.isEmpty(email);
        var passwordEmpty = validator.isEmpty(password);

        return !emailEmpty && !passwordEmpty;
    }

    function isValidEmail(field, callback) {

        var email = validator.trim($('#email').val());

        $.get('/getCheckEmail_Login', {email: email}, function (result) {
            if(result.email === email) {
                if(field.is($('#email')))
                    $('#emailError').text('');

                return callback(true);

            }
            else {
                if(field.is($('#email')))
                    $('#emailError').text('Email has not been registered.');
                    return callback(false);
                }
            });
    
    }

    function isValidPassword(field) {

        var validPassword = false;

        var password = validator.trim($('#password').val());
        var isValidLength = validator.isLength(password, {min: 8});

        if(isValidLength) {

            if(field.is($('#password')))
                $('#passwordError').text('');

            validPassword = true;
        }

        else {

            if(field.is($('#password')))
                $('#passwordError').text(`Passwords should contain at least 8
                    characters.`);
        }
        return validPassword;
    }


    function validateField(field, fieldName, error) {

        var value = validator.trim(field.val());
        var empty = validator.isEmpty(value);

        if(empty) {
            field.val('');
            error.text(fieldName + ' should not be empty.');
        }
        else
            error.text('');

        var filled = isFilled();
        var validPassword = isValidPassword(field);

        isValidEmail(field, function(validEmail){

            if(filled && validPassword && validEmail)
                $('.login-btn').prop('disabled', false);

            else
                $('.login-btn').prop('disabled', true);
        });

    }

    $('#email').keyup(function () {

        validateField($('#email'), 'Email', $('#emailError'));
    });

    $('#password').keyup(function () {

        validateField($('#password'), 'Password', $('#passwordError'));
    });

});
