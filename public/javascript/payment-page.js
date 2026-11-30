$(document).ready(function () {
    const MS_PER_DAY = 24*60 * 60 * 1000;

    console.log("Working");

    const itemID = $('#payment-options-form input[name="itemId"]').val();

    const estimateModel = {
        dailyRate: 0,
        deposit: 0,
        minDays: 1,
        maxDays: 30,
        selectedDays: 0,
        rentalFee: 0,
        estimatedFee: 0
    }; //setup a temporary model for the frontend js


    let pricingLoaded = false; //has the frontend loaded the json to the model?
    let pricingRequest = false; //is the frontend fetching something
    function _displayMoney(targetValue){
        return Number(targetValue || 0).toLocaleString('en-PH', {minimumFractionDigits: 2, maximumFractionDigits: 2})
    }
    function _loadPricing(){
        return $.getJSON(`/payment/pricing/${itemID}`);
    }
    function _updateView(targetModel){
        let v_selectedDays = targetModel.selectedDays;
        let v_rentalFee = targetModel.rentalFee;
        let v_estimatedFee = targetModel.estimatedFee;

        $('#estimated-fee').removeClass('estimate-error');
    }
    function _calculateFees(){
        const startVal = $('#startDate').val(); //get start dates and end dates val from html dates
        const endVal = $('#returnDate').val();


        let selectedDays;
        let rentalFee;
        let estimatedFee;

        function zero(){
            estimateModel.selectedDays = 0;
            estimateModel.rentalFee = 0;
            estimateModel.estimatedFee = 0;
        }

        if(!startVal || !endVal){
            zero();
            return; //if theres no dates, return a version of the estimate being al 0
        }

            const start = new Date(startVal + 'T00:00:00'); //if it passed checks start parsing both dates at midnight
            const end = new Date(endVal + 'T00:00:00');
            const days = Math.ceil((end - start) / MS_PER_DAY); //convert the milliseconds to actual days

        if(!Number.isFinite(days) || days <= 0){
            zero();
            return;
        }
    estimateModel.selectedDays = days;
    estimateModel.rentalFee = days * estimateModel.dailyRate;
    estimateModel.estimatedFee = estimateModel.rentalFee + estimateModel.deposit;
    }

    async function updateEstimate(){
        if(pricingLoaded){
            _calculateFees();
            _updateView(estimateModel);
            return;
        }
        if(pricingRequest)
            return;

        pricingRequest = true;

        try{
            let tempPricing = await _loadPricing(); // no need for a callback function, just call an await

            estimateModel.dailyRate = tempPricing.dailyRate;
            estimateModel.deposit = tempPricing.deposit;
            estimateModel.minDays = tempPricing.minDays;
            estimateModel.maxDays = tempPricing.maxDays;
            pricingLoaded = true;
            _calculateFees();
            _updateView();
        }catch(error){
            $('#estimated-fee').text('(Couldn\'t load fee)').addClass('.estimate-error');

        }finally{
            pricingRequest = false;
        }

    }



    $('#startDate, #returnDate').on('input change keyup', updateEstimate);

    updateEstimate();

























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