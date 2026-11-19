$(document).ready(function () {
    console.log("Working");
    const paymentfullcard = $("#paymentTypeTemplate");
    const wrapperReference = $(".full-wrapper");

    function formatUTCtoString(dateVal) {
        if (!dateVal) return "Not selected";
        const parsed = new Date(dateVal);
        if (isNaN(parsed.getTime())) return dateVal;
        return parsed.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });
    }

    $("#start-date-text").text(formatUTCtoString(typeof startDate !== "undefined" ? startDate : ""));
    $("#return-date-text").text(formatUTCtoString(typeof returnDate !== "undefined" ? returnDate : ""));

    const radioButtons = [];
    function getAllButtons() {
        radioButtons.length = 0;
        const allPaymentCardReference = $(".payment-wrapper");

        for (let i = 0; i < allPaymentCardReference.length; i++) {
            const currentCard = $(allPaymentCardReference[i]);
            let currentRadioButton = currentCard.find(".button-card");
            radioButtons.push(currentRadioButton.attr("id"));
        }
        return radioButtons;
    }

    function longListToArrayWords(longList) {
        return longList.split("\n").map(line => line.trim()).filter(Boolean);
    }

    function appendToDescriptionArray(descriptionArray, targetWords) {
        let descriptionList = `
            <li>
                <span class="list-line">
                    ${targetWords}
                    <span class="iconOrange" id="icon-check"></span>
                </span>
            </li>
        `;
        descriptionArray.push(descriptionList);
    }

    function arrayToAppendToDescriptionArray(splitList) {
        let descriptionArray = [];
        for (let targetWords of splitList) {
            appendToDescriptionArray(descriptionArray, targetWords);
        }
        return descriptionArray;
    }

    function createNewPaymentCard(modifiedPaymentType, price, subtitles, longList) {
        let newPaymentFullCard = $(paymentfullcard[0].content.cloneNode(true));
        newPaymentFullCard.find(".type").text(modifiedPaymentType);
        newPaymentFullCard.find(".price").text(price);
        newPaymentFullCard.find(".subtitle").text(subtitles);

        const curDescriptionArray = arrayToAppendToDescriptionArray(longListToArrayWords(longList));
        newPaymentFullCard.find(".description-list").html(curDescriptionArray.join(""));

        const buttonIDArray = getAllButtons();
        const lastButtonID = buttonIDArray[buttonIDArray.length - 1];
        const lastNumber = lastButtonID ? parseInt(lastButtonID.replace("button", ""), 10) : 0;
        const newNumber = lastNumber + 1;
        const newButtonID = "button" + newNumber;

        newPaymentFullCard.find(".button-card")
            .attr("id", newButtonID)
            .val(modifiedPaymentType);
        newPaymentFullCard.find(".labelcard").attr("for", newButtonID);

        wrapperReference.append(newPaymentFullCard);
    }

    if (paymentfullcard.length > 0 && wrapperReference.length > 0) {
        createNewPaymentCard(
            "DAILY!",
            "268",
            "Perfect for short-term users!",
            `Access to all daily features
            Unlimited browsing
            Standard customer support
            No recurring payments`
        );

        createNewPaymentCard(
            "Try then Buy!",
            "268",
            "Perfect for short-term users!",
            `Access to all daily features
            Unlimited browsing
            Standard customer support
            No recurring payments`
        );
    }
});