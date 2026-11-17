document.addEventListener('DOMContentLoaded', function() {
    const orange = '#F68B1F';
    const gridColor = '#C9C9C9';
    const textColor = '#7A5A45';

    Chart.defaults.font.family='sans-serif';
    Chart.defaults.font.weight='bold';
    Chart.defaults.color=textColor;


    /* Chart data is rendered into #dashboard-data by
       dashboardController.getDashboardLister (see dashboard-lister.hbs). */
    const dataEl = document.getElementById('dashboard-data');
    const dashboardData = dataEl ? JSON.parse(dataEl.textContent) : {};

    const earnings = dashboardData.earnings || {};
    const mostRented = dashboardData.mostRented || {};

    const yearlyProfLabel = (earnings.yearly && earnings.yearly.labels) || [];
    const yearlyProfData = (earnings.yearly && earnings.yearly.values) || [];

    const monthProfLbl = (earnings.monthly && earnings.monthly.labels) || [];
    const monthProfData = (earnings.monthly && earnings.monthly.values) || [];

    const yearlyRented = mostRented.yearly || { labels: [], values: [] };
    const monthlyRented = mostRented.monthly || { labels: [], values: [] };

    const itemNames = yearlyRented.labels;
    const yearlyRentedData = yearlyRented.values;
    const monthlyRentedData = monthlyRented.values;

    /*profit chart*/
    const profitCanvas = document.getElementById('profit-chart-js');
    const profitChart = new Chart(profitCanvas, {
        type:'line',
        data: {
            labels: yearlyProfLabel,
            datasets:[{
                data:yearlyProfData,
                borderColor:orange,
                borderWidth:2,
                tension: 0.4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false, plugins: {legend: {display: false}},
            scales: {x:{grid:{display:false}}, y: {beginAtZero:true, grid: {color:gridColor},border:{display:false}}}
        }
    });


    $('#profit-chart .toggle-btn').on('click', function () {
        $('#profit-chart .toggle-btn').removeClass('active');
        $(this).addClass('active');
        if ($(this).text() === 'Yearly') {
            profitChart.data.labels = yearlyProfLabel;
            profitChart.data.datasets[0].data = yearlyProfData;
        } else {
            profitChart.data.labels = monthProfLbl;
            profitChart.data.datasets[0].data = monthProfData;
        }
        profitChart.update();
    });

    /*most rented */
    const rentedCanvas = document.getElementById('most-rented-chart-js');
    const rentedChart = new Chart(rentedCanvas, {
        type: 'bar',
        data: {
            labels: itemNames,
            datasets: [{
                data: yearlyRentedData,
                backgroundColor: orange
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {legend: { display: false }},
            scales: {x: {beginAtZero: true, grid: { color: gridColor }, border: { display: false }},
                        y: {grid: { display: false }}
            }
        }
    });

    $('#most-rented-chart .toggle-btn').on('click', function () {
        $('#most-rented-chart .toggle-btn').removeClass('active');
        $(this).addClass('active');

        if ($(this).text() === 'Yearly') {
            rentedChart.data.labels = yearlyRented.labels;
            rentedChart.data.datasets[0].data = yearlyRentedData;
        } else {
            rentedChart.data.labels = monthlyRented.labels;
            rentedChart.data.datasets[0].data = monthlyRentedData;
        }
        rentedChart.update();
    });


});