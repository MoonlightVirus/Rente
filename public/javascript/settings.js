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

});