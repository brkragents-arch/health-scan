# AuraSpectra AI: Multi-Wavelength Optical Metabolic Scanner & AI Agent

[![Web Bluetooth](https://img.shields.io/badge/Web_Bluetooth-GATT-blue.svg)](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)
[![Multi-Wavelength](https://img.shields.io/badge/Spectroscopy-660nm_|_810nm_|_940nm_|_525nm-red.svg)](#)
[![AI Agent](https://img.shields.io/badge/AI_Agent-AuraSpectra-cyan.svg)](#)

AuraSpectra AI is an advanced biomedical web application and AI agent that connects via **Web Bluetooth (BLE)** to a multi-wavelength optical sensor placed on the fingertip. It captures real-time photon absorption variations across multiple light wavelengths, pre-processes and filters the signal, and autonomously calibrates the physiological data to compute:

- 🩸 **Blood Glucose Level** in **mg/dL** (and mmol/L)
- 🩺 **Cuffless Blood Pressure** (**Systolic / Diastolic** in mmHg)
- 💓 **Pulse / Heart Rate** in **BPM** & **HRV (RMSSD)**
- 🫁 **Oxygen Saturation (SpO2)** in **%**
- 🧠 **Autonomic Nervous System & Baevsky Stress Index** (Sympathetic vs Parasympathetic balance)
- ⚡ **Bioelectrical Impedance Smart Scale Biometrics**: Weight, Body Fat %, Skeletal Muscle Mass, Total Body Water, Visceral Fat Level (1-59), Basal Metabolic Rate (BMR), Metabolic Age, and Cellular Phase Angle ($\theta$)
- 📜 **Historical Reading Logs** with visual glycemic trajectories, time-in-range analytics, and CSV/JSON/Print export

---

## 🔬 Multi-Wavelength Optical Spectroscopy: How It Works

When multiple wavelengths of light shine through your fingertip, each wavelength interacts with blood and tissue components differently:

```
                  ┌─────────────────────────────────────────────────────────┐
                  │                 FINGERTIP MICROVASCULATURE              │
                  │                                                         │
  🔴 660 nm (Red) ───► Absorbed strongly by Deoxygenated Hemoglobin (Hb)    │
  🟣 940 nm (IR)  ───► Deep tissue penetration; Oxygenated Hemoglobin (HbO2)│
  🟢 525 nm (Grn) ───► Superficial microvascular pulsation & high SNR HRV  │
  🟡 810 nm (NIR) ───► Hemoglobin Isobestic Point (Hb & HbO2 absorb equally)│
                  │    Directly isolates glucose overtone refraction!       │
                  └────────────────────────────┬────────────────────────────┘
                                               │
                                               ▼
                              [ Photodiode Transimpedance ADC ]
                                               │
                                               ▼
                                  [ Web Bluetooth API (BLE) ]
                                               │
                                               ▼
                            ┌──────────────────────────────────────┐
                            │      AuraSpectra AI Agent Engine     │
                            │  • IIR Bandpass Filtering (0.5-5Hz)  │
                            │  • Pulse Wave Velocity & Crest Time  │
                            │  • Differential NIR Glucose Refract  │
                            │  • Beer-Lambert SpO2 Calibration     │
                            │  • Baevsky Autonomic Stress Model    │
                            └──────────────────────────────────────┘
```

### 1. Blood Glucose Detection via Near-Infrared (810 nm Isobestic Point)
- **The Physics**: D-glucose molecules exhibit overtone vibrational absorption in the near-infrared spectrum (800–1000 nm). Furthermore, glucose dissolved in blood plasma and interstitial fluid alters the **refractive index mismatch** between red blood cells and fluid ($n = 1.35 + 1.51 \times 10^{-5} \cdot [Glucose]$), altering the reduced scattering coefficient ($\Delta \mu_s'$).
- **The Isobestic Advantage**: At the **810 nm isobestic point**, oxyhemoglobin and deoxyhemoglobin have identical optical absorption. This eliminates oxygenation fluctuations, isolating the optical density shifts caused by glucose concentration.
- **Differential Calculation**:
  $$\Delta OD = \log\left(\frac{I_{810}}{I_{940}}\right)$$
  The AI Agent applies an individualized optical transfer function ($\beta \cdot \Delta OD + \alpha$) to convert photon scattering into calibrated blood glucose in **mg/dL**.

### 2. Cuffless Blood Pressure via Pulse Wave Analysis
- Blood pressure is estimated without an inflatable cuff by analyzing the arterial photoplethysmogram morphology:
  - **Crest Time ($CT$)**: Time from pulse onset to the systolic percussion peak. Stiffer, hypertensive arteries exhibit faster wave propagation and shorter crest times.
  - **Augmentation Index ($AI_x$) & Reflection Index ($RI$)**: Quantifies the peripheral reflected pressure wave from the renal and lower arterial bifurcations.
  - **Pulse Wave Velocity (PWV) Proxy**: Combined with instantaneous heart rate and user baseline parameters to estimate Systolic and Diastolic pressure.

### 3. Autonomic Stress & Heart Rate Variability (HRV)
- Autonomic balance is extracted from beat-to-beat ($RR$) intervals on the high-SNR **525 nm Green** channel.
- Computes **RMSSD** (Root Mean Square of Successive Differences in ms) and the **Baevsky Stress Index**:
  $$SI = \frac{AMo\%}{2 \cdot Mo \cdot MxDMn}$$
  - **< 50**: Deep Vagal Tone / Parasympathetic Dominance (Meditation, deep rest)
  - **50 – 150**: Homeostatic Balance
  - **150 – 300**: Moderate Sympathetic Activation (Mental workload, excitement)
  - **> 300**: High Sympathetic Strain / Fight-or-Flight (Acute stress, cortisol surge)

---

## ⚡ Bioelectrical Impedance Analysis (BIA): Modern Smart Scale Science

Smart body composition scales pass a safe, imperceptible high-frequency alternating electrical micro-current (typically **50 kHz, ~500µA**) through the body via dual-foot electrodes.

```
          [ SMART SCALE 50 kHz AC MICRO-CURRENT (500µA) ]
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
   [ SKELETAL MUSCLE & WATER ]             [ ADIPOSE BODY FAT ]
   • ~73% water content                   • ~10-15% water content
   • Electrolyte-rich (Na+, K+)           • Anhydrous triglyceride lipids
   • Low Electrical Resistance (R)        • High Electrical Resistance (R)
   • Fast current conduction              • Insulating barrier
            │                                     │
            └──────────────────┬──────────────────┘
                               ▼
        [ CELL MEMBRANES: CAPACITIVE REACTANCE (Xc) ]
        • Lipid bilayers store electrical charge
        • Cellular Phase Angle: θ = arctan(Xc / R)
        • Measures membrane integrity, vitality & hydration
```

### Biometrics Estimated via BIA:
1. **Body Fat % & Fat Mass (kg)**: Calculated by subtracting Fat-Free Mass from total weight. Fat is non-conductive and yields high resistance ($R$).
2. **Skeletal Muscle Mass (SMM in kg)**: Highly conductive tissue. Serves as your body's primary post-prandial **glucose disposal sink** (&gt;80% of GLUT-4 uptake).
3. **Visceral Fat Level (1–59 Rating)**: Intra-abdominal fat surrounding vital organs. Strongly correlated with hepatic insulin resistance and arterial hypertension.
4. **Total Body Water (TBW % & Liters)**: Extracellular vs Intracellular fluid balance. Low TBW elevates blood viscosity and alters optical PPG crest times.
5. **Basal Metabolic Rate (BMR)**: Daily caloric expenditure at rest via the Katch-McArdle formula:
   $$BMR = 370 + (21.6 \times \text{FFM}_{\text{kg}})$$
6. **Metabolic Biological Age**: Biological score comparing BMR to population baselines.
7. **Cellular Phase Angle ($\theta$)**: Clinical gold-standard index for cellular membrane capacitance and nutritional vitality. Healthy adult range: **6.0° to 8.5°**.

### Cross-Modal AI Agent Synergy (Optical + BIA):
- **Visceral Fat ↔ Optical Blood Glucose**: The AI correlates elevated visceral fat with delayed post-prandial glucose clearance detected by the 810nm NIR sensor.
- **Hydration (TBW) ↔ Cuffless Blood Pressure**: Dehydration thickens blood plasma, steepening arterial pulse wave reflection ($RI$). The AI cross-calibrates optical blood pressure with your scale's hydration status!

---

## 🚀 Features

1. **Real-Time 4-Channel Oscilloscope**:
   - Ultra-smooth 60 FPS HTML5 Canvas rendering of all 4 wavelengths (Red 660nm, IR 940nm, Green 525nm, NIR 810nm).
   - Toggle individual channels on/off, adjust vertical gain, and toggle the biomedical grid.
   - Real-time pulse detection and dicrotic notch visualization.

2. **Web Bluetooth (GATT) Hardware Connectivity**:
   - Direct connection to ESP32 / Arduino / nRF52 BLE spectrophotometer prototypes.
   - Streams 50 Hz 10-byte binary packets over the custom SpectroPulse GATT characteristic.
   - Also compatible with standard Bluetooth SIG Heart Rate and Pulse Oximeter profiles.

3. **High-Fidelity Bio-Simulator**:
   - Test and explore the app instantly without needing physical hardware connected!
   - 5 switchable physiological presets:
     - **Optimal Fasting**: 88 mg/dL, 118/76 mmHg, 68 BPM, SpO2 99%
     - **Post-Meal Glycemia**: 168 mg/dL, 126/82 mmHg, 76 BPM, elevated NIR absorbance
     - **Acute Stress & Sympathetic**: 136 mg/dL, 146/94 mmHg, 98 BPM, high arterial stiffness
     - **Deep Vagal Relaxation**: 84 mg/dL, 104/66 mmHg, 54 BPM, high HRV (RMSSD >65ms)
     - **Mild Hypoglycemia**: 62 mg/dL, 110/72 mmHg, 84 BPM, adrenergic tremor
   - Realistic finger contact toggle and noise generation.

4. **Autonomous AI Diagnostic Agent ("AuraSpectra AI")**:
   - Real-time clinical briefing that explains the biological meaning of the optical readings.
   - Interactive conversational chat with suggested quick queries.
   - Text-to-speech audio readout (Web Speech API).
   - Works 100% offline via built-in Heuristic Clinical Intelligence, with optional Gemini API Key integration.

5. **Historical Logs, Analytics & Export**:
   - Persistent LocalStorage and IndexedDB database of all readings.
   - Glycemic & Blood Pressure trajectory trendlines with target homeostatic bands.
   - Time-in-Range (TIR %), average glucose, glycemic variability (SD), and BP classification distribution.
   - One-click export to **CSV**, **JSON**, and printable **Clinical Summary Report**.

6. **Individualized Bio-Optical Calibration**:
   - Accounts for Fitzpatrick Skin Phototype (Types I through VI) to compensate for baseline melanin absorption.
   - User age, gender, and reference glucometer/cuff benchmarks to calculate individual optical transfer slopes.

7. **ESP32 / Arduino Firmware Sketch Included**:
   - Complete C++ source code ready to flash onto an ESP32 connected to MAX30102 / MAX30105 or multi-LED photodiode front-ends.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons
- **Hardware Protocol**: Web Bluetooth API (GATT Services & Characteristics)
- **DSP & Biomath Engine**: IIR digital bandpass filtering, Beer-Lambert calibration, Pulse Wave Analysis
- **Build Tool**: Vite 6

---

## 🏃 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- Google Chrome, Microsoft Edge, or any browser supporting the [Web Bluetooth API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API)

### Installation & Run

1. Clone or navigate to the repository directory:
   ```bash
   cd "Health Scan"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Launch development server:
   ```bash
   npm run dev
   ```

4. Open your browser at `http://localhost:3000`.

---

## 📡 Bluetooth GATT Specification

- **Service UUID**: `0000ff00-0000-1000-8000-00805f9b34fb`
- **Optical Stream Characteristic (Notify)**: `0000ff01-0000-1000-8000-00805f9b34fb`
- **Command Characteristic (Write)**: `0000ff02-0000-1000-8000-00805f9b34fb`

### Packet Format (10 Bytes Little-Endian at 50 Hz):
| Offset | Type | Description |
|---|---|---|
| `0..1` | `uint16_t` | Red (660nm) optical ADC reading |
| `2..3` | `uint16_t` | Infrared (940nm) optical ADC reading |
| `4..5` | `uint16_t` | Green (525nm) optical ADC reading |
| `6..7` | `uint16_t` | NIR (810nm) optical ADC reading |
| `8` | `uint8_t` | Flags (`bit 0` = fingerPresent, `bit 1` = ambientAlert) |
| `9` | `uint8_t` | Battery Level (`0-100%`) |

---

## ⚖️ Research & Educational Disclaimer
This system is designed for physiological research, biomedical demonstration, and personal wellness monitoring. It does not replace professional clinical diagnostic equipment.
