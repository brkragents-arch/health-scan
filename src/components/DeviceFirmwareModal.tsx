import React, { useState } from 'react';
import { FileCode, Copy, Check, Cpu, Zap, Download } from 'lucide-react';
import { SPECTRO_SERVICE_UUID, OPTICAL_STREAM_CHAR_UUID } from '../services/bleService';

interface DeviceFirmwareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DeviceFirmwareModal: React.FC<DeviceFirmwareModalProps> = ({
  isOpen,
  onClose
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const esp32ArduinoCode = `/*
 * AuraSpectra Multi-Wavelength Optical Metabolic Scanner
 * Target: ESP32 / ESP32-S3 / nRF52840 with MAX30102 / MAX30105
 * 
 * Hardware Wiring:
 * ESP32 GPIO21 (SDA) -> Sensor SDA
 * ESP32 GPIO22 (SCL) -> Sensor SCL
 * ESP32 3.3V         -> Sensor VCC
 * ESP32 GND          -> Sensor GND
 */

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <Wire.h>
#include "MAX30105.h"

#define SERVICE_UUID           "${SPECTRO_SERVICE_UUID}"
#define OPTICAL_STREAM_UUID    "${OPTICAL_STREAM_CHAR_UUID}"

MAX30105 particleSensor;
BLEServer* pServer = NULL;
BLECharacteristic* pOpticalChar = NULL;
bool deviceConnected = false;

// 10-byte binary packet structure (Little-Endian)
#pragma pack(push, 1)
struct OpticalPacket {
  uint16_t red;
  uint16_t ir;
  uint16_t green;
  uint16_t nir;
  uint8_t flags;   // bit 0 = fingerPresent
  uint8_t battery; // %
};
#pragma pack(pop)

class ServerCallbacks: public BLEServerCallbacks {
  void onConnect(BLEServer* pServer) {
    deviceConnected = true;
  }
  void onDisconnect(BLEServer* pServer) {
    deviceConnected = false;
    BLEDevice::startAdvertising();
  }
};

void setup() {
  Serial.begin(115200);
  Wire.begin();

  // Initialize MAX30105 / MAX30102 Optical Sensor
  if (!particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("Optical sensor not detected. Check wiring!");
    while (1);
  }

  // Configure optical LEDs: Red (660nm), IR (880-940nm), Green (537nm)
  byte ledBrightness = 0x2A; // ~8.4mA
  byte sampleAverage = 4;
  byte ledMode = 3;          // Multi-LED mode (Red + IR + Green)
  int sampleRate = 100;      // 100 Hz
  int pulseWidth = 411;      // 411 us (18-bit resolution)
  int adcRange = 4096;

  particleSensor.setup(ledBrightness, sampleAverage, ledMode, sampleRate, pulseWidth, adcRange);

  // Initialize Bluetooth Low Energy GATT
  BLEDevice::init("AuraSpectra-Optical");
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new ServerCallbacks());

  BLEService *pService = pServer->createService(SERVICE_UUID);
  pOpticalChar = pService->createCharacteristic(
    OPTICAL_STREAM_UUID,
    BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY
  );
  pOpticalChar->addDescriptor(new BLE2902());

  pService->start();
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  BLEDevice::startAdvertising();

  Serial.println("AuraSpectra Optical BLE Device Ready for Pairing.");
}

void loop() {
  if (deviceConnected) {
    uint32_t rawRed = particleSensor.getRed();
    uint32_t rawIr = particleSensor.getIR();
    uint32_t rawGreen = particleSensor.getGreen();

    // Check finger contact threshold
    bool fingerPresent = (rawIr > 50000);

    // Near-Infrared 810nm differential overtone synthesis
    // In custom multi-spectral arrays (e.g. AS7265x), replace with actual 810nm ADC readout
    uint32_t rawNir = (rawIr * 95 + rawRed * 5) / 100;

    OpticalPacket packet;
    packet.red = (uint16_t)(rawRed >> 2);
    packet.ir = (uint16_t)(rawIr >> 2);
    packet.green = (uint16_t)(rawGreen >> 2);
    packet.nir = (uint16_t)(rawNir >> 2);
    packet.flags = fingerPresent ? 0x01 : 0x00;
    packet.battery = 94;

    pOpticalChar->setValue((uint8_t*)&packet, sizeof(packet));
    pOpticalChar->notify();

    delay(20); // 50 Hz streaming rate
  } else {
    delay(100);
  }
}
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(esp32ArduinoCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([esp32ArduinoCode], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'AuraSpectra_ESP32_Firmware.ino');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-950/80 border border-purple-600/40 text-purple-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Hardware & Firmware Guide (ESP32)</h3>
              <p className="text-xs text-slate-400">Ready-to-flash C++ sketch for MAX30102/MAX30105 BLE spectrophotometer</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Info badges */}
        <div className="grid grid-cols-3 gap-2 text-xs flex-shrink-0">
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono">SERVICE UUID</span>
            <p className="font-mono text-cyan-400 text-[11px] truncate">{SPECTRO_SERVICE_UUID}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono">STREAM CHARACTERISTIC</span>
            <p className="font-mono text-cyan-400 text-[11px] truncate">{OPTICAL_STREAM_CHAR_UUID}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono">STREAMING RATE</span>
            <p className="font-mono text-emerald-400 text-[11px]">50 Hz / 10-byte binary</p>
          </div>
        </div>

        {/* Code display */}
        <div className="flex-1 min-h-0 relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400 font-mono">
            <span>AuraSpectra_ESP32_Firmware.ino</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1 text-purple-400 hover:text-purple-300 transition ml-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .INO</span>
              </button>
            </div>
          </div>

          <pre className="p-4 text-[11px] font-mono text-slate-300 overflow-y-auto flex-1 leading-relaxed">
            <code>{esp32ArduinoCode}</code>
          </pre>
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-2 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
          >
            Close Guide
          </button>
        </div>

      </div>
    </div>
  );
};
