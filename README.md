# Arduino Lab Monitor

A React, TypeScript, and Vite dashboard for read-only lab telemetry.

## Start locally

Use Node.js 22.18 or later. From this folder run:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the printed URL in desktop Chrome. `npm run build` checks TypeScript and produces `dist/`. `npm test` checks serial parsing, saved configurations, sample pairing, calculations, and CSV output.

## USB setup

1. In Arduino IDE select **Arduino UNO R4 WiFi**. For the included sketch, install **DHT sensor library** by Adafruit and **Adafruit Unified Sensor** through Library Manager.
2. Connect four DHT22 data lines to D2–D5, share ground, and supply power appropriate to the sensors. For bare sensors, add a pull-up from each data line to its supply. Open `arduino/Dht22Telemetry/Dht22Telemetry.ino` and upload.
3. Close the Arduino IDE Serial Monitor and any other program using that port. In the dashboard select the board's baud rate (115200 for the sketch), click **Connect USB**, and choose the board's port. USB takes over from the demo. After unplugging, reconnect the board and click **Connect USB** again.
4. Send one flat JSON object per newline, such as `{"inlet_temp_c":43.2,"flow_lpm":2.1}`. Send numeric measurements as JSON numbers. Omit failed readings or send `null`. Boolean or text status fields work with the Status field type. Each line is an independent sample.

The sketch emits temperature and humidity only. The demo's distance and pump channels need separate firmware fields to show physical readings. See the [Chrome Web Serial guide](https://developer.chrome.com/docs/capabilities/serial) for browser support and permission details.

## Serial Monitor

After connecting USB, open **Serial Monitor** to read output from the same port. Plain text, partial prints, and JSON appear as they arrive. Use **Auto-scroll** to follow new output and **Clear output** to empty the display. The monitor is read-only. Keep each dashboard JSON sample on its own line so debug prints and telemetry can share the port.

## Add a sensor and plot it

1. Open **Flow Bench** and keep Demo mode active. In **Setup**, choose **Add sensor → Custom**. Name it **Custom Flow**, name its channel **Flow**, set units to `L/min`, and choose `flow_lpm` from **Detected fields** or type it into **Serial field**. Save.
2. In **Live View**, select **Custom Flow · Flow (L/min)** on X and **Pressure Drop · ΔP (kPa)** on Y. The result is a scatter plot using same-sample pairs. Pressure Drop is configured as upstream minus downstream. To create a calculation, add a channel, choose **Subtract channels**, and pick two numeric sources with matching units.
3. Choose **Elapsed time (s)** on X for a line chart. **Add Y channel** overlays additional channels of the same unit. A channel becomes stale after six seconds without a reading.

Projects, uploaded thumbnails, mappings, and chart selections save in the current browser and origin. Use the same browser profile and URL to access them again. Create and switch projects from the sidebar and rename the active project with the pencil next to its title.

## Record and export

In **Live View**, start a run, add timestamped markers, and edit the run name or notes. Stop and export CSV when finished. A run uses the channel configuration captured at Start, and switching projects stops the active run. CSV includes every sample in the run with a UTC timestamp, elapsed seconds, and configured channel values. Missing values are blank. Run data stays in memory until reload or replacement. Export before closing the tab or starting another run for that project.

The demo verifies the dashboard workflow without hardware. A physical UNO R4 WiFi is needed to verify device selection, sustained USB reads, unplug and reconnect, and the DHT22 sketch and wiring on the board.


## Solar PV model comparison

Create a project and add channels mapped to these exact newline-delimited JSON field names:

| Channel | Serial field | Unit |
| --- | --- | --- |
| Plane-of-array irradiance | `pv_poa_wm2` | W/m² |
| PV module temperature | `pv_module_temp_c` | °C |
| Soiling ratio | `pv_soiling_ratio` | 0–1 |
| PV voltage | `pv_voltage_v` | V |
| PV current | `pv_current_a` | A |

Example telemetry line:

```json
{"pv_poa_wm2":812.4,"pv_module_temp_c":52.1,"pv_soiling_ratio":0.97,"pv_voltage_v":31.4,"pv_current_a":7.8}
```

The Live View shows the Solar Studio surrogate prediction, measured DC power (voltage × current), and measured-minus-predicted difference. When all five fields are configured, runs also include these three derived columns in CSV. The model expects the fields above; soiling ratio must come from a measurement or a documented estimate. The current included DHT22 sketch does not measure irradiance, soiling, voltage, or current; use suitable sensors and update the sketch for the actual hardware.

The model is a compact cubic regression fitted to Solar Studio's bundled `historical-extended-hourly.csv` simulation output. Its chronological holdout daylight metrics were MAE 0.84 W, RMSE 1.05 W, and R² 0.99992. These metrics measure agreement with the simulator only. The app suppresses predictions outside the bundled data range (POA 0–1,224 W/m², module temperature 17.3–71.1 °C, soiling ratio 0.909–1.0) to avoid presenting extrapolations as valid. This model is for monitoring and data collection; do not use it to command a converter or inverter. Export field runs, compare predictions against measurements, then train and evaluate a field-data model on later runs before considering any control.
