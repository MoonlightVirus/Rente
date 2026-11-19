// Item details page scripts

$(document).ready(function () {
    $('.mini-img').on('click', function () {
        $('#main-img').attr('src', $(this).attr('src'));
        $('.mini-img').removeClass('active');
        $(this).addClass('active');
    });
});
