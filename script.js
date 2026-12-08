
let temperature = 72.4;
let lastWoodAddition = null;

const readings = [];
const labels = [];

const temperatureDisplay = document.getElementById("temperature");
const coolingDisplay = document.getElementById("cooling-rate");
const woodDisplay = document.getElementById("last-wood");
const statusDisplay = document.getElementById("heating-status");
const alertBox = document.getElementById("alert");
const thresholdInput = document.getElementById("threshold");
const activityList = document.getElementById("activity-list");

// Create sample temperature history
for (let i = 11; i >= 0; i--) {
    const time = new Date(Date.now() - i * 300000);

    labels.push(time.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    }));

    readings.push({
        time: time.getTime(),
        temperature: Number((temperature + i * 0.08).toFixed(1))
    });
}

// Create temperature graph
const chart = new Chart(
    document.getElementById("temperature-chart"),
    {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Temperature (°F)",
                data: readings.map(r => r.temperature),
                borderColor: "#86efac",
                backgroundColor: "rgba(134, 239, 172, 0.1)",
                borderWidth: 2,
                fill: true,
                tension: 0.35,
                pointRadius: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: "#9aafa0"
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#9aafa0" },
                    grid: { color: "#2b4032" }
                },
                y: {
                    ticks: { color: "#9aafa0" },
                    grid: { color: "#2b4032" }
                }
            }
        }
    }
);

// Calculate temperature change per hour
function calculateCoolingRate() {
    if (readings.length < 2) return 0;

    const first = readings[0];
    const last = readings[readings.length - 1];

    const hours = (last.time - first.time) / 3600000;

    if (hours <= 0) return 0;

    return (last.temperature - first.temperature) / hours;
}

// Update dashboard
function updateDashboard() {
    const rate = calculateCoolingRate();
    const threshold = Number(thresholdInput.value);

    temperatureDisplay.textContent =
        temperature.toFixed(1) + "°F";

    coolingDisplay.textContent =
        (rate > 0 ? "+" : "") + rate.toFixed(1) + "°F/h";

    if (temperature < threshold) {
        statusDisplay.textContent = "Low";
        statusDisplay.style.color = "#fca5a5";
        alertBox.hidden = false;
    } else {
        statusDisplay.textContent = "Normal";
        statusDisplay.style.color = "#86efac";
        alertBox.hidden = true;
    }

    if (lastWoodAddition !== null) {
        const minutes = Math.floor(
            (Date.now() - lastWoodAddition) / 60000
        );

        woodDisplay.textContent =
            minutes === 0 ? "Just now" : minutes + " min ago";
    }
}

// Simulate temperature readings
function simulateTemperature() {
    const change = (Math.random() - 0.55) * 0.2;

    temperature += change;

    readings.push({
        time: Date.now(),
        temperature: Number(temperature.toFixed(1))
    });

    labels.push(new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }));

    if (readings.length > 30) {
        readings.shift();
        labels.shift();
    }

    chart.data.datasets[0].data =
        readings.map(r => r.temperature);

    chart.update();

    updateDashboard();
}

// Record simulated wood addition
function logWoodAddition() {
    lastWoodAddition = Date.now();

    if (!activityList.querySelector(".activity-item")) {
        activityList.textContent = "";
    }

    const item = document.createElement("div");
    item.className = "activity-item";

    const description = document.createElement("span");
    description.textContent = "🔥 Wood addition recorded (demo)";

    const time = document.createElement("span");
    time.className = "activity-time";
    time.textContent = new Date().toLocaleTimeString();

    item.append(description, time);
    activityList.prepend(item);

    updateDashboard();
}

document.getElementById("wood-button")
    .addEventListener("click", logWoodAddition);

thresholdInput.addEventListener("input", updateDashboard);

updateDashboard();

// Update simulated temperature every five seconds
setInterval(simulateTemperature, 5000);
