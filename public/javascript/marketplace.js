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

  // const queryCategory = new URLSearchParams(window.location.search).get('category');

  // $('#categories-div li > a').removeAttr('id');

  // $('#categories-div li > a').each(function () {
  //   const hrefCategory = new URL(this.href).searchParams.get('category');
  //   if (hrefCategory === queryCategory) {
  //     $(this).attr('id', 'active-category');
  //   }
  // });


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
    window.location.href = $(this).val();
  });
  
});