
# 🌿 HeatTrack — Greenhouse Monitoring Dashboard

HeatTrack is a web-based monitoring dashboard designed to help Berea College greenhouse workers monitor the performance of their wood heating system.

Developed as part of our CSC 300 Embedded Systems project, the website displays live temperature readings, heating status, cooling predictions, and wood addition events collected by our ESP32-S3 monitoring device.

**Developers:** Julio & Dee  
**Course:** CSC 300 — Embedded Systems  
**Institution:** Berea College  
**Group:** 9

## Live Website

- [HeatTrack Dashboard](https://jjijon7000.github.io/heattrack/)
- [How It Works — Project Guide](https://jjijon7000.github.io/heattrack/#how-it-works)

## Purpose

The greenhouse uses wood heating to maintain its temperature. However, workers do not always have an easy way to track temperature changes or determine how effectively the heating system is performing throughout the day.

HeatTrack provides a centralized dashboard where workers can view greenhouse conditions and make more informed decisions about when to add wood.

The system does not automatically control the heater or add wood. All heating decisions remain with the workers.

## Features

- Live temperature readings from three monitoring locations:
  - Near the heater
  - Center of the greenhouse
  - Far end of the greenhouse
- Celsius and Fahrenheit display options
- Temperature history graphs
- Current heating status
- Low-temperature warnings
- Sensor error detection
- Cooling rate calculations
- Estimated time until the low-temperature threshold
- Wood addition count and event history
- Online and offline connection indicators
- Responsive design for computers, tablets and phones
- How It Works section explaining the system and expected circuit behavior

## How the System Works

The ESP32-S3 collects temperature readings from three NTC thermistor sensors installed at different locations in the greenhouse.

The device processes these readings, determines the current heating status, and sends the information over Wi-Fi to a Supabase database.

The website retrieves the stored information and automatically updates the dashboard.

```text
Temperature Sensors
        |
        v
     ESP32-S3
        |
        | Wi-Fi
        v
 Supabase Database
        |
        | REST API
        v
 HeatTrack Website
   (GitHub Pages)
```

When a worker adds wood to the heating system, they press the physical button on the circuit. This records the wood addition, acknowledges an active buzzer alarm, and resets the cooling prediction.

The event is uploaded to Supabase and displayed on the website.

## Expected Circuit Behavior

| Status | Temperature Condition | LED | Buzzer |
|---|---|---|---|
| Starting | Device initializing | Yellow | Off |
| Normal | All sensors valid and at least 25°C (77°F) | Green | Off |
| Warning | Lowest temperature from 22°C to below 25°C, with all sensors valid | Yellow | Off |
| Low Temperature | Any valid sensor below 22°C (71.6°F) | Red | Beeps until acknowledged or condition clears |
| Sensor Error | One or more invalid sensor readings, without an active low-temperature condition | Yellow | Off |

Low temperature has the highest priority when determining the circuit status.

Additional information about the circuit and its expected behavior can be found in the How It Works section of the website.

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive layout |
| JavaScript | Dashboard functionality and data retrieval |
| Chart.js | Temperature history visualization |
| Supabase | Database storage and REST API |
| GitHub Pages | Website hosting |
| ESP32-S3 | Embedded system controller |
| C++ / Arduino | Embedded system programming |
| Wi-Fi | Communication between the ESP32 and Supabase |

## Repository Structure

```text
heattrack/
├── index.html    # Dashboard and project guide
├── style.css     # Website styling
├── app.js        # Database connection and dashboard logic
└── README.md     # Website documentation
```

## Data Management

Temperature readings and wood addition events are stored in a Supabase database.

### temperature_readings

Stores information including:

- Temperature readings from all three sensors
- Lowest recorded temperature
- Heating status
- Cooling rate
- Estimated time until low temperature
- Wood addition count
- Sensor error status
- Temperature thresholds
- Reading timestamp

### wood_additions

Stores individual wood addition events and their timestamps.

The ESP32 uploads temperature readings approximately every 10 seconds when connected to the internet.

The website periodically retrieves new data to keep the dashboard updated.

## Security

Supabase Row Level Security (RLS) is used to protect the database.

The public website has read-only access, while the ESP32 uses a dedicated authenticated account to upload information.

Private credentials, Wi-Fi passwords, and database passwords are not stored in this website repository.

## Running the Website Locally

1. Clone this repository:

   ```bash
   git clone https://github.com/jjijon7000/heattrack.git
   ```

2. Open the project folder.
3. Open index.html in a web browser or use the Live Server extension in Visual Studio Code.

An internet connection is required to retrieve live information from Supabase.

No additional software installation or backend server is required to use the hosted website.

## Deployment

The website is hosted using GitHub Pages.

Changes committed to the configured publishing branch are automatically deployed by GitHub Pages.

Live website:

https://jjijon7000.github.io/heattrack/

## Known Limitations

- Live website updates require an internet connection.
- The physical circuit continues monitoring when Wi-Fi is unavailable, but website readings may become outdated.
- Temperature history may contain gaps during network interruptions.
- Cooling predictions are estimates based on recent temperature changes.
- All three sensors must be working for cooling predictions to operate correctly.
- The physical device's wood count resets when it restarts, although previously uploaded events remain in the database.
- Unsent events stored in device memory may be lost if the device loses power.

## Future Improvements

- Export temperature history as a CSV file.
- Compare heating performance before and after wood additions.
- Add more greenhouse monitoring locations.
- Improve offline data storage and synchronization.
- Provide longer-term heating performance reports.

## Related Project Repository

The ESP32 firmware, circuit design, PCB layout, enclosure design, and complete project documentation are maintained in our CSC 300 project repository.

[CSC 300 Embedded Systems — Project 2, Group 9](https://github.com/CSC300-Embedded-Systems/csc-300-embedded-systems-project-2-group-9/tree/project-default)

Access to the class repository may be restricted.

## Authors

- Julio
- Dee

Developed for CSC 300 — Embedded Systems at Berea College.

---

HeatTrack — Helping greenhouse workers make informed heating decisions.
