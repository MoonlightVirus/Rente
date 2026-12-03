$(document).ready(function () {

    function isFilled() {

        var firstName = validator.trim($('#firstName').val());
        var lastName = validator.trim($('#lastName').val());
        var username = validator.trim($('#username').val());
        var email = validator.trim($('#email').val());
        var password = validator.trim($('#password').val());

        var firstNameEmpty = validator.isEmpty(firstName);
        var lastNameEmpty = validator.isEmpty(lastName);
        var usernameEmpty = validator.isEmpty(username);
        var emailEmpty = validator.isEmpty(email);
        var passwordEmpty = validator.isEmpty(password);

        return !firstNameEmpty && !lastNameEmpty && !usernameEmpty && !emailEmpty && !passwordEmpty;
    }

    function isValidUsername(field, callback) {

        var username = validator.trim($('#username').val());

        $.get('/getCheckUsername', {username: username}, function (result) {
            if(result.username != username) {
                if(field.is($('#username')))
                    $('#usernameError').text('');

                return callback(true);

            }
            else {
                if(field.is($('#username')))
                    $('#usernameError').text('Username already taken.');
                    return callback(false);
                }
            });
    
    }

    function isValidEmail(field, callback) {

        var email = validator.trim($('#email').val());

        $.get('/getCheckEmail', {email: email}, function (result) {
            if(result.email != email) {
                if(field.is($('#email')))
                    $('#emailError').text('');

                return callback(true);

            }
            else {
                if(field.is($('#email')))
                    $('#emailError').text('Email already registered.');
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

        isValidUsername(field, function (validUsername) {

            isValidEmail(field, function(validEmail){

            if(filled && validPassword && validUsername && validEmail)
                $('#signup-btn').prop('disabled', false);

            else
                $('#signup-btn').prop('disabled', true);
            })

        });
    }

    $('#firstName').keyup(function () {

        validateField($('#firstName'), 'First name', $('#firstNameError'));
        console.log('whats happening');
    });

    $('#lastName').keyup(function () {

        validateField($('#lastName'), 'Last name', $('#lastNameError'));
    });

    $('#username').keyup(function () {

        validateField($('#username'), 'Username', $('#usernameError'));
    });

    $('#email').keyup(function () {

        validateField($('#email'), 'Email', $('#emailError'));
    });

    $('#password').keyup(function () {

        validateField($('#password'), 'Password', $('#passwordError'));
    });

});
