/* --- JS for all the Settings Pages --- */

$(document).ready(function() {

    var currentAction = null;
    var currentDevice = null;

    // Opens the Warning message when user wants to remove device/s
    function openWarningMessage(title, message, event_type, $element = null){
        $('#warn-title').text(title);
        $('#warn-message').text(message);
        currentAction = event_type;
        currentDevice = $element;
        $('#confirm-warn').addClass('show');
    }

    function closeWarningMessage(){
        $('#confirm-warn').removeClass('show');
        currentAction = null;
        currentDevice = null;
    }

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

    $('.remove-btn').on('click', function() {
        var $deviceItem = $(this).closest('.device-item');
        openWarningMessage('Remove Device', 'Are you sure you want to remove this device session?', 'remove-single', $deviceItem);
    });

    $('.logout-all-btn').on('click', function() {
        var $otherDevices = $('.device-item').has('.remove-btn');
        openWarningMessage('Log Out All Devices', 'Are you sure you want to remove all other active devices?', 'remove-all');
    });

    // main removal program
    $('#warn-confirm-btn').on('click', function() {
        if(currentAction == 'remove-single' && currentDevice) {
            currentDevice.fadeOut(300, function(){
                $(this).remove();
            });
        } else if(currentAction == 'remove-all') {
            $('.device-item').has('.remove-btn').fadeOut(300, function(){
                $(this).remove();
            });
        }
        closeWarningMessage();
    });

    $('#warn-cancel-btn', '#warn-close-btn').on('click', function(){
        closeWarningMessage();
    });

    $(document).on('click', '#confirm-warn', function (event) {
        if ($(event.target).is('#confirm-warn')) {
            closeModal();
        }
    });

});