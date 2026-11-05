$(document).ready(function(){

    let uploadedImageBase64 = "";

    $(document).on('change', '#post-attach-pic', function(event){
        var file = event.target.files && event.target.files[0];
        if (file) {
            $('#file-namepreview').text(file.name); // changes the file name preview sa attach photo button

            if (file.type.startsWith('image/')) {
                var reader = new FileReader();
                reader.onload = function (event) {
                    uploadedImageBase64 = event.target.result;
                };
                reader.readAsDataURL(file);         // reads the image file the user uploaded then stores it in reader
            }
        } else {
            $('#file-namepreview').text('No file chosen');
            uploadedImageBase64 = "";
        }
    });

    $('.open-post-btn').on('click', function(){
        window.location.replace("../marketplace/sample-expanded-post.html");
    });

    $(document).on('submit', '#post-request-form', function (event){
        event.preventDefault();

        var title = $('#title-post').val();
        var description = $('#desc-post').val();
        var category = $('#post-category').val();

        if(!category) {
            alert('Select a category for your post first!');
            return;
        }

        // This is for attaching an image in a post
        let imageHtml = "";
        if (uploadedImageBase64 !== "") {
            imageHtml = `<img class="request-attached-image" src="${uploadedImageBase64}" alt="${title}">`;
        }

        const newPostWrapper = `
            <div class="request-wrapper">
                <div class="post-header">
                    <img class="poster-avatar" src="../../../assets/images/profile-picture-placeholder.jpg" alt="Profile Picture">
                    <h3 class="poster-name">You</h3>
                    <p class="request-date">Just Now</p>
                </div>

                <div class="post-body">
                    <h4 class="request-title-text">${title}</h4>
                    <p class="request-details">${description}</p>
                    ${imageHtml}
                    <div class="post-category">${category}</div>
                </div>

                <div class="post-footer">
                    <p class="offers-count">Offers: <span>0</span></p>
                    <button class="reusable-btn open-post-btn" type="button">Open Post</button>
                </div>
            </div>`;

            $('#posts-list').prepend(newPostWrapper);

            $('#post-request-form')[0].reset();
            $('#file-namepreview').text('No file chosen');
            uploadedImageBase64 = "";

    });


    // sample expanded post comment js

    $(document).on('submit', '#offer-form', function(event){
        event.preventDefault();

        let commentText = $('#offer-text-input').val().trim();

        if(!commentText){
            return;
        }

        const newCommentCard = `
            <div class="comment-card">
                <img class="comment-avatar" src="../../../assets/images/profile-picture-placeholder.jpg" alt="Lister Avatar">
                <div class="comment-body">
                    <div class="comment-header">
                        <h4 class="comment-author">You <span class="badge-lister">Lister</span></h4>
                        <span class="comment-time">Just Now</span>
                    </div>
                    <p class="comment-text">${commentText}</p>
                </div>
            </div>
        `;

        $('#comments-feed-list').append(newCommentCard);

        let currentCount = parseInt($('#comments-count-num').text(), 10);
        $('#comments-count-num').text(currentCount+1);

        $('#offer-text-input').val('');

    });

});