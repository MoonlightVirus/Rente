//jquery for highlighting selected category

$(document).ready(function () {
  const params = new URLSearchParams(window.location.search);
  const current = params.get('category');

  $('#categories-div li > a').removeAttr('id');

  $('#categories-div li > a').each(function () {
    const selectedCategory = new URL(this.href).searchParams.get('category');
    if (selectedCategory === current) {
      $(this).attr('id', 'active-category');
    }
  });


  // Clicking a lister name navigates to their profile without breaking the item link
  $(document).on('click', '.lister-link', function (event) {
    event.preventDefault();
    event.stopPropagation();
    var href = $(this).data('href');
    if (href) {
      window.location.href = href;
    }
  });
  
});