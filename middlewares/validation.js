
const { check } = require('express-validator');
const User = require('../models/UserModel.js');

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

    },

    editProfileValidation: function () {
        var validation = [
            check('username', 'Username should not be empty.')
                .trim()
                .notEmpty()
                .bail()
                .custom(async function (username, context) {
                    const existingUser = await User.findOne({
                        username: username.toLowerCase(),
                        _id: { $ne: context.req.userId }
                    }).select('_id').lean();

                    if (existingUser) {
                        throw new Error('Username already taken.');
                    }
                    return true;
                }),
            check('email', 'Email should not be empty.')
                .trim()
                .notEmpty()
                .bail()
                .custom(async function (email, context) {
                    const existingUser = await User.findOne({
                        email: email.toLowerCase(),
                        _id: { $ne: context.req.userId }
                    }).select('_id').lean();

                    if (existingUser) {
                        throw new Error('Email already registered.');
                    }
                    return true;
                }),
            check('display', 'Display name should not be empty.')
                .trim()
                .notEmpty(),
            check('about', 'Bio should not be empty.')
                .trim()
                .notEmpty()
        ];
        return validation;
    }
}


module.exports = validation;
