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

    $(document).on('change', '#id-file-input', function(event) {
        var file = event.target.files && event.target.files[0];

        if (!file) {
            $('#id-preview').hide().attr('src', '');
            return;
        }


        if (!file.type.startsWith('image/')) {
            var reader = new FileReader();

            reader.onload = function (e) {
                $('#id-preview').attr('src', e.target.result).show();   
            };

            reader.readAsDataURL(file);
        } else {
            $('#id-preview').hide().attr('src', '');
        }

    });

});