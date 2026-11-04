// List items Js stuff, Although it doesn't really add stuff in the marketplace because I need memory/storage manip

$(document).ready(function(){
    const fileSelected = [];

    $('#item-pic-input').on('change', function(event){
        var newFiles = Array.from(event.target.files);

        newFiles.forEach(file => {
            if(fileSelected.length < 5 && file.type.startsWith('image/')){
                fileSelected.push(file);
            }
        });
        renderImagePreviews();
        $(this).val('');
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
        renderImagePreviews();
    });


    // Doesn't really publish the items, just performative rn
    $('#list-item-form').on('submit',  function (event) {
        event.preventDefault();

        if (fileSelected.length == 0) {
            alert('Please upload at least one picture of your item.');
            return;
        }

        var minDays = parseInt($('#min-duration').val(), 10);
        var maxDays = parseInt($('#max-duration').val(), 10);

        if (minDays > maxDays) {
            alert('Minimum rental period cannot be greater than maximum rental period.');
            return;
        }

        var $submitBtn = $('#publish-item-btn');
        var originalText = $submitBtn.text();

        $submitBtn.text('Publishing Listing...').prop('disabled', true);

        setTimeout(function () {
            $submitBtn.text('Listing Published!').css('background-color', 'var(--statgreen)');

            setTimeout(function () {
                window.location.href = '../marketplace/marketplace.html';
            }, 1200);
        }, 1000);
    });


});