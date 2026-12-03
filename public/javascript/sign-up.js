$(document).ready(function () {

    function isFilled() {

        var firstName = validator.trim($('#firstName').val());
        var lastName = validator.trim($('#lastName').val());
        var username = validator.trim($('#username').val());
        var email = validator.trim($('#email').val());
        var password = validator.trim($('#password').val());
        var confirmPassword = validator.trim($('#confirmPassword').val());

        var firstNameEmpty = validator.isEmpty(firstName);
        var lastNameEmpty = validator.isEmpty(lastName);
        var usernameEmpty = validator.isEmpty(username);
        var emailEmpty = validator.isEmpty(email);
        var passwordEmpty = validator.isEmpty(password);
        var confirmPasswordEmpty = validator.isEmpty(confirmPassword);

        return !firstNameEmpty && !lastNameEmpty && !usernameEmpty && !emailEmpty && !passwordEmpty && !confirmPasswordEmpty;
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

    function isValidConfirmPassword(field) {

        var validPassword = false;

        var confirmPassword = validator.trim($('#confirmPassword').val());
        var isValidLength = validator.isLength(confirmPassword, {min: 8});

        if(isValidLength) {

            if(field.is($('#confirmPassword')))
                $('#confirmPasswordError').text('');

            validPassword = true;
        }

        else {

            if(field.is($('#confirmPassword')))
                $('#confirmPasswordError').text(`Passwords should contain at least 8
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

    $('#confirmPassword').keyup(function () {

        validateField($('#confirmPassword'), 'Confirm Password', $('#confirmPasswordError'));
    });

});
