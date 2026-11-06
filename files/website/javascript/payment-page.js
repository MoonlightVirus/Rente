$(document).ready(function () {
    console.log("Working")
    loadHeader()
    const paymentfullcard = $("#paymentTypeTemplate");
    const wrapperReference = $(".full-wrapper");


    const radioButtons = [];
    function getAllButtons(){
        radioButtons.length=0;
        const allPaymentCardReference = $(".payment-wrapper");

        for (let i = 0; i < allPaymentCardReference.length; i++){
            const currentCard = $(allPaymentCardReference[i]);
            let currentRadioButton = currentCard.find(".button-card")

            radioButtons.push(currentRadioButton.attr("id"));
        }
        return radioButtons
    }
  
    function loadHeader(){
        $(".paymentHeader-placeholder").load(
            "header-payment.html"
        );
    }

    function longListToArrayWords(longList){
        return longList.split("\n")
    }

    function appendToDescriptionArray(descriptionArray, targetWords){
    
        let descriptionList = `
            <li>
                <span class="list-line">
                    `+ targetWords + `
                    <span class="iconOrange" id="icon-check"></span>
                </span>
            </li>
        `;        
        descriptionArray.push(descriptionList)
    }

    function arrayToAppendToDescriptionArray(splitList){
        let descriptionArray = [];
        for (let targetWords of splitList){
            appendToDescriptionArray(descriptionArray, targetWords)
        }
        return descriptionArray
    }
    function createNewPaymentCard(modifiedPaymentType, price, subtitles, longList){
        let newPaymentFullCard = $(paymentfullcard[0].content.cloneNode(true));
        let curDescriptionArray = []
        newPaymentFullCard.find(".type").text(modifiedPaymentType)
        newPaymentFullCard.find(".price").text(price)
        newPaymentFullCard.find(".subtitle").text(subtitles)
        curDescriptionArray = arrayToAppendToDescriptionArray(longListToArrayWords(longList));
        newPaymentFullCard.find(".description-list").html(curDescriptionArray.join(""));

        const buttonIDArray = getAllButtons()
        const lastButtonID = buttonIDArray[buttonIDArray.length - 1];
        const lastNumber = parseInt(lastButtonID.replace("button", ""));
        const newNumber = lastNumber + 1;
        const newButtonID = "button" + newNumber

        newPaymentFullCard.find(".button-card").attr("id", newButtonID)
        newPaymentFullCard.find(".labelcard").attr("for", newButtonID)
        wrapperReference.append(newPaymentFullCard)
    }
    if (paymentfullcard.length > 0 && wrapperReference.length > 0) {
        createNewPaymentCard(
            "DAILY!",
            "₱268",
            "Perfect for short-term users!",
            `Access to all daily features
            Unlimited browsing
            Standard customer support
            No recurring payments`
        );

        createNewPaymentCard(
            "Try then Buy!",
            "Final Price 268",
            "Perfect for short-term users!",
            `Access to all daily features
            Unlimited browsing
            Standard customer support
            No recurring payments`
        );
    }
    
    loadFooter();
});