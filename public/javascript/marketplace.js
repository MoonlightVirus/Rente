$(document).ready(function () {
    //highlights 'All' category in marketplace if there are no params in URL
    //highlights selected category if clicked
    //highlighted category is removed if filters are used, visually allowing user to click 'All' category

    if(window.location.search === ''){
      $('#categories-div li:first-child a').attr('id', 'active-category');
    }

    const queryCategory = new URLSearchParams(window.location.search).get('category');

    if(queryCategory){
      $('#categories-div li > a').each(function () {
        const hrefCategory = new URL(this.href).searchParams.get('category');
        if (hrefCategory === queryCategory) {
          $('#categories-div li > a').removeAttr('id');
          $(this).attr('id', 'active-category');
        }
      });
    }


    // Clicking a lister name navigates to their profile without breaking the item link
    $(document).on('click', '.lister-link', function (event) {
      event.preventDefault();
      event.stopPropagation();
      var href = $(this).data('href');
      if (href) {
        window.location.href = href;
      }
    });

  // Changes URL based on individual filter
    $('#item-filter > select').change(function(){
      const url = $(this).val();

      $.get(url, function(response) {
        var temp = document.createElement('div');
        temp.innerHTML = response;

        var $newTiles = $(temp).find('#all-item-tiles');

        if ($newTiles.length) {
            $('#all-item-tiles').html($newTiles.html());

            $('#all-item-tiles').css({
                display: 'grid',
                'grid-template-columns': 'repeat(auto-fill, minmax(16vw, 1fr))',
                gap: '1em',
                width: '100%',
                padding: '1em',
                'box-sizing': 'border-box'
            });
        }
    });
      
      if (window.history.pushState) {
          window.history.pushState(null, null, url);
      }
  });

    var searchTimer = null;

    // AJAX for search bar 
    
    $(document).on('input', 'form.headerSearch input.headerSearchBar', function () {
        var searchQuery = $(this).val().trim();

        if (searchQuery === '') {
          $('#searchResultContainer').hide().empty();
          return;
        }

        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
            $.get('/marketplace/search', {search: searchQuery}, function (data) {
                $('#searchResultContainer').html(data).show();
            });
        }, 200);

    });

    $(document).on('submit', 'form.headerSearch', function (event) {
        event.preventDefault();
    });

    $(document).on('click', function (event) {
        if (!$(event.target).closest('form.headerSearch').length) {
            $('#searchResultContainer').hide();
        }
    });
  
});