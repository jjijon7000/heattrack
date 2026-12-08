
const SUPABASE_URL =
    "https://hyyirzncvhvmtirqzrnc.supabase.co/rest/v1/";

const SUPABASE_KEY =
    "sb_publishable_PKlR-zaFacH5vxZTZAOEPg_T7lX6SGL";

const headers = {
    "apikey": SUPABASE_KEY,
    "Content-Type": "application/json"
};

let readings = [];
let woodAdditions = [];
let connected = false;

const temperatureDisplay =
    document.getElementById("temperature");

const coolingDisplay =
    document.getElementById("cooling-rate");

const woodDisplay =
    document.getElementById("last-wood");

const statusDisplay =
    document.getElementById("heating-status");

const alertBox =
    document.getElementById("alert");

const thresholdInput =
    document.getElementById("threshold");

const activityList =
    document.getElementById("activity-list");

const connectionDisplay =
    document.querySelector(".connection");

const woodButton =
    document.getElementById("wood-button");

// Disable the simulated wood addition button
woodButton.disabled = true;
woodButton.textContent = "Waiting for ESP32";
woodButton.style.opacity = "0.5";
woodButton.style.cursor = "not-allowed";

document.querySelector(".controls p").textContent =
    "Wood additions are recorded using the physical ESP32 button.";

connectionDisplay.textContent = "● Connecting...";

// Create temperature history chart
const chart = new Chart(
    document.getElementById("temperature-chart"),
    {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: "Temperature (°F)",
                data: [],
                borderColor: "#86efac",
                backgroundColor: "rgba(134,239,172,0.1)",
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointRadius: 3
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
                    ticks: {
                        color: "#9aafa0",
                        maxTicksLimit: 8
                    },
                    grid: {
                        color: "#2b4032"
                    }
                },
                y: {
                    ticks: {
                        color: "#9aafa0"
                    },
                    grid: {
                        color: "#2b4032"
                    }
                }
            }
        }
    }
);

// Retrieve data from Supabase
async function fetchTable(table, query) {
    const response = await fetch(
        SUPABASE_URL + table + "?" + query,
        {
            method: "GET",
            headers: headers,
            cache: "no-store"
        }
    );

    if (!response.ok) {
        throw new Error(
            table + ": HTTP " + response.status +
            " " + await response.text()
        );
    }

    return await response.json();
}

// Calculate temperature change per hour
function calculateCoolingRate() {
    if (readings.length < 2) {
        return null;
    }

    const first = readings[0];
    const last = readings[readings.length - 1];

    const hours = (
        new Date(last.created_at) -
        new Date(first.created_at)
    ) / 3600000;

    if (hours <= 0) {
        return null;
    }

    return (
        Number(last.temperature) -
        Number(first.temperature)
    ) / hours;
}

// Format elapsed time
function timeAgo(timestamp) {
    const seconds = Math.max(
        0,
        Math.floor(
            (Date.now() - new Date(timestamp)) / 1000
        )
    );

    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return "Just now";
    if (minutes < 60) return minutes + " min ago";
    if (hours < 24) return hours + " hr ago";

    return days + " days ago";
}

// Update temperature cards
function updateDashboard() {
    if (!connected) return;

    if (readings.length === 0) {
        temperatureDisplay.textContent = "--";
        coolingDisplay.textContent = "--";
        statusDisplay.textContent = "No data";
        alertBox.hidden = true;
    } else {
        const latest = readings[readings.length - 1];
        const temperature = Number(latest.temperature);
        const rate = calculateCoolingRate();
        const threshold = Number(thresholdInput.value);

        temperatureDisplay.textContent =
            temperature.toFixed(1) + "°F";

        coolingDisplay.textContent =
            rate === null
                ? "Not enough data"
                : (rate > 0 ? "+" : "") +
                  rate.toFixed(1) + "°F/h";

        const age = Date.now() -
            new Date(latest.created_at).getTime();

        if (age > 300000) {
            statusDisplay.textContent = "Stale data";
            statusDisplay.style.color = "#fbbf24";
            alertBox.hidden = true;
        } else if (
            thresholdInput.value !== "" &&
            Number.isFinite(threshold) &&
            temperature < threshold
        ) {
            statusDisplay.textContent = "Low";
            statusDisplay.style.color = "#fca5a5";
            alertBox.hidden = false;
        } else {
            statusDisplay.textContent = "Normal";
            statusDisplay.style.color = "#86efac";
            alertBox.hidden = true;
        }
    }

    woodDisplay.textContent =
        woodAdditions.length > 0
            ? timeAgo(woodAdditions[0].created_at)
            : "None";
}

// Update temperature graph
function updateChart() {
    chart.data.labels = readings.map(reading =>
        new Date(reading.created_at).toLocaleString(
            [],
            {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            }
        )
    );

    chart.data.datasets[0].data =
        readings.map(reading =>
            Number(reading.temperature)
        );

    chart.update("none");
}

// Display recorded wood additions
function updateActivity() {
    activityList.replaceChildren();

    if (woodAdditions.length === 0) {
        activityList.textContent =
            "No wood additions recorded yet.";
        return;
    }

    woodAdditions.forEach(event => {
        const item = document.createElement("div");
        item.className = "activity-item";

        const description =
            document.createElement("span");

        description.textContent =
            "🔥 Wood addition event";

        const time =
            document.createElement("span");

        time.className = "activity-time";

        time.textContent =
            new Date(event.created_at).toLocaleString();

        item.append(description, time);
        activityList.appendChild(item);
    });
}

// Load latest database information
async function loadData() {
    try {
        const [temperatureData, woodData] =
            await Promise.all([
                fetchTable(
                    "temperature_readings",
                    "select=*&order=created_at.desc&limit=100"
                ),
                fetchTable(
                    "wood_additions",
                    "select=*&order=created_at.desc&limit=20"
                )
            ]);

        readings = temperatureData.reverse();
        woodAdditions = woodData;
        connected = true;

        connectionDisplay.textContent =
            "● Database Connected";

        connectionDisplay.style.color = "#86efac";

        updateDashboard();
        updateChart();
        updateActivity();

    } catch (error) {
        console.error("Supabase error:", error);

        connected = false;

        connectionDisplay.textContent =
            "● Connection Error";

        connectionDisplay.style.color = "#fca5a5";

        statusDisplay.textContent = "Unavailable";
        statusDisplay.style.color = "#fca5a5";
        temperatureDisplay.textContent = "--";
        coolingDisplay.textContent = "--";
        woodDisplay.textContent = "--";
        alertBox.hidden = true;

    } finally {
        setTimeout(loadData, 5000);
    }
}

// Update when the threshold changes
thresholdInput.addEventListener(
    "input",
    updateDashboard
);

// Start the dashboard
loadData();
