// List items Js stuff

$(document).ready(function(){
    const fileSelected = [];
    const transfer = new DataTransfer();

    /**
     * this will sync the file input with fileSelected so form shows the photos shown in the previews
     * we call this each time user add or remove photos in a listing
     */
    function syncInputFiles() {
        transfer.items.clear();
        fileSelected.forEach(function (file) {
            transfer.items.add(file);
        });
        var input = document.getElementById('item-pic-input');
        if (input) {
            input.files = transfer.files;
        }
    }

    $('#item-pic-input').on('change', function(event){
        var newFiles = Array.from(event.target.files);

        newFiles.forEach(file => {
            if(fileSelected.length < 5 && file.type.startsWith('image/')){
                fileSelected.push(file);
            }
        });
        syncInputFiles();
        renderImagePreviews();
    });

    function renderImagePreviews() {
        var $grids = $('#image-preview-grid');
        $grids.empty();

        if (fileSelected.length === 0) {
            $('#photo-upload-label').text('Choose Photos');
            return;
        }

        var labelText = "";
        if (fileSelected.length > 1) {
            labelText = fileSelected.length + " Photos Selected";
        } else {
            labelText = fileSelected.length + " Photo Selected";
        }
        $('#photo-upload-label').text(labelText);

        fileSelected.forEach((file, index) => {
            var reader = new FileReader();

            reader.onload = function (event) {
                let coverBadgeHtml = "";
                if (index === 0) {
                    coverBadgeHtml = '<span class="cover-photo-badge">Cover</span>';
                }

                var previewHtml = `
                    <div class="image-preview-item" data-index="${index}">
                        <img src="${event.target.result}" alt="Preview ${index + 1}">
                        ${coverBadgeHtml}
                        <button type="button" class="remove-pic-btn" data-index="${index}">&times;</button>
                    </div>`;
                $grids.append(previewHtml);
            };

            // used this as reference, its quite interesting
            // https://developer.mozilla.org/en-US/docs/Web/API/FileReader/readAsDataURL

            reader.readAsDataURL(file);
        });
    }

    $(document).on('click', '.remove-pic-btn', function () {
        var indexToRemove = $(this).data('index');
        fileSelected.splice(indexToRemove, 1);
        syncInputFiles();
        renderImagePreviews();
    });


    // The form now posts to /list-items route via marketplaceController.postListItem.
    
    $('#list-item-form').on('submit', function (event) {
        // Only require at least one picture when creating a new listing.
        // The edit form does not include the image upload input.
        event.preventDefault();
        if ($('#item-pic-input').length && fileSelected.length == 0) {
            event.preventDefault();
            alert('Please upload at least one picture of your item.');
            return;
        }

        var minDays = parseInt($('#min-duration').val(), 10);
        var maxDays = parseInt($('#max-duration').val(), 10);

        if (minDays > maxDays) {
            event.preventDefault();
            alert('Minimum rental period cannot be greater than maximum rental period.');
            return;
        }

        var $submitBtn = $('#publish-item-btn');
        $submitBtn.text('Publishing Listing...').prop('disabled', true);
    });


    $('.mini-img').on('click', function () {
        $('#main-img').attr('src', $(this).attr('src'));
        $('.mini-img').removeClass('active');
        $(this).addClass('active');
    });

    //try-before-buy price setting only appears if its radio option is checked

    $("input[name='listingType']").click(function() {
        if($("input[value='Try-Before-Buy']").is(':checked')){
            $('#tbb-location-container').prop('hidden', false);
        }
        else{
            $('#tbb-location-container').prop('hidden', true);
        }
    });

    //for edit-listing, tbb price shows up automatically bc tbb radio option is checked
    if($("input[value='Try-Before-Buy']").is(':checked')){
        $('#tbb-location-container').prop('hidden', false);
    }
    else{
        $('#tbb-location-container').prop('hidden', true);
    }

    // Edit listing form AJAZ

    $(document).on('submit', 'form#edit-item-form', function (event) {
        event.preventDefault();

        var $form = $(this);
        var actionStuff = $form.attr('action');

        var minDays = parseInt($form.find('[name="minDays"]').val(), 10);
        var maxDays = parseInt($form.find('[name="maxDays"]').val(), 10);
        if (minDays > maxDays) { 
            alert('Minimum rental period cannot be greater than maximum rental period.'); 
            return; 
        }

        var $submitBtn = $('#publish-item-btn');
        var originalText = $submitBtn.text();
        $submitBtn.prop('disabled', true).text('Saving...');

        function restore() { 
            $submitBtn.prop('disabled', false).text(originalText); 
        }   

        $.post(actionStuff, $form.serialize(), function (response) {         
            var fine = !(response && response.success === false);
            if (!fine) { 
                restore(); 
                return; 
            }

            window.location.href = '/item-details/' + response.itemId;
            restore();
        })
        .fail(function () { 
            restore(); 
        });
    });
    

});