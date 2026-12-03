
const { check } = require('express-validator');

const validation = {

    signupValidation: function () {

        var validation = [

            
            check('firstName', 'First name should not be empty.').notEmpty(),

            check('lastName', 'Last name should not be empty.').notEmpty(),

            check('username', 'Username should not be empty.').notEmpty(),

            check('email', 'Email should not be empty.').notEmpty(),

            check('password', 'Password should contain at least 8 characters.')
            .isLength({min: 8}),

        ];

        return validation;
    },

    loginValidation: function() {

        var validation = [

            check('email', 'Email should not be empty.').notEmpty(),

            check('password', 'Password should contain at least 8 characters.')
            .isLength({min: 8}),

        ];

        return validation;

    },

    changePassValidation: function() {

        var validation = [
            check('currentPassword', 'Current password should not be empty').notEmpty(),

            check('newPassword', 'New password should contain atleast 8 characters.').isLength({min: 8})

        ];
        return validation;
    }
}


module.exports = validation;
