document.addEventListener('DOMContentLoaded', function() {
    const orange = '#F68B1F';
    const gridColor = '#C9C9C9';
    const textColor = '#7A5A45';

    Chart.defaults.font.family='sans-serif';
    Chart.defaults.font.weight='bold';
    Chart.defaults.color=textColor;


    /* dummy data */

    const yearlyProfLabel = ['MAY','JUNE','JULY','AUG','SEP','OCT','NOV'];
    const yearlyProfData=[200, 4800, 900,2200, 3000, 6000, 4000, 500];

    const monthProfLbl = ['WK 1', 'WK 2', 'WK 3', 'WK 4'];
    const monthProfData = [300,400,200,1500];

    const itemNames = ['DSLR Camera', 'E-Bike', 'Badminton Racket', 'Hair Dryer', 'Baby Stroller', 'Ring Light'];
    const yearlyRentedData = [39, 33, 27, 23, 19, 13];
    const monthlyRentedData = [6, 5, 4, 3, 3, 2];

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
            rentedChart.data.datasets[0].data = yearlyRentedData;
        } else {
            rentedChart.data.datasets[0].data = monthlyRentedData;
        }
        rentedChart.update();
    });


});