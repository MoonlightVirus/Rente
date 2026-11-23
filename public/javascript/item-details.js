// Item details page scripts

$(document).ready(function () {
    //for img switching
    $('.mini-img').on('click', function () {
        $('#main-img').attr('src', $(this).attr('src'));
        $('.mini-img').removeClass('active');
        $(this).addClass('active');
    });

    //for info-tabs
    const infoTabs = ['description', 'reviews', 'rentalterms'];

    //shows content of selected tab. if theres no #<tabName>, it automatically sets the description tab as the active tab
    //other content of tabs are hidden by default unless selected
    function showTab(name) {
        if (!infoTabs.includes(name)) 
            name = 'description';
        $('.info-tab-panel').attr('hidden', true);
        $('.info-tab-panel[data-panel="' + name + '"]').removeAttr('hidden');
        $('.nav-button').removeAttr('id');
        $('.nav-button[data-tab="' + name + '"]').attr('id', 'button-active');
    }

    $('.nav-button').on('click', function (event) {
        event.preventDefault();
        const name = $(this).data('tab');
        showTab(name);
        history.replaceState(null, '', '#' + name);
    });

    showTab(window.location.hash.slice(1));
    
});