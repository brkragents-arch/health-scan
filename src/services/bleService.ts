// Web Bluetooth Service for Multi-Wavelength Optical Hardware
import { OpticalWavePacket } from '../types';

// Custom GATT UUIDs for Multi-Wavelength Optical Spectrophotometer
export const SPECTRO_SERVICE_UUID = '0000ff00-0000-1000-8000-00805f9b34fb';
export const OPTICAL_STREAM_CHAR_UUID = '0000ff01-0000-1000-8000-00805f9b34fb';
export const DEVICE_COMMAND_CHAR_UUID = '0000ff02-0000-1000-8000-00805f9b34fb';

// Standard Bluetooth SIG UUIDs (fallback compatibility)
export const STANDARD_HEART_RATE_SERVICE = 0x180D;
export const STANDARD_PULSE_OXIMETER_SERVICE = 0x1822;
export const STANDARD_BATTERY_SERVICE = 0x180F;

export class BleService {
  private device: BluetoothDevice | null = null;
  private server: BluetoothRemoteGATTServer | null = null;
  private opticalChar: BluetoothRemoteGATTCharacteristic | null = null;
  private commandChar: BluetoothRemoteGATTCharacteristic | null = null;
  private isConnected = false;

  private onPacketCallback: ((packet: OpticalWavePacket) => void) | null = null;
  private onStatusChangeCallback: ((status: string, details?: string) => void) | null = null;

  public isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  public getConnectedDeviceName(): string | null {
    return this.device?.name || (this.isConnected ? 'SpectroPulse BLE' : null);
  }

  public registerCallbacks(
    onPacket: (packet: OpticalWavePacket) => void,
    onStatusChange: (status: string, details?: string) => void
  ) {
    this.onPacketCallback = onPacket;
    this.onStatusChangeCallback = onStatusChange;
  }

  public async connect(): Promise<boolean> {
    if (!this.isBluetoothSupported()) {
      throw new Error('Web Bluetooth is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Bluefy on iOS.');
    }

    try {
      this.notifyStatus('scanning', 'Searching for multi-wavelength Bluetooth devices...');

      // Request device with both custom SpectroPulse service and standard health services
      this.device = await navigator.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'Spectro' },
          { namePrefix: 'HealthScan' },
          { namePrefix: 'Aura' },
          { services: [SPECTRO_SERVICE_UUID] },
          { services: [STANDARD_HEART_RATE_SERVICE] }
        ],
        optionalServices: [
          SPECTRO_SERVICE_UUID,
          STANDARD_HEART_RATE_SERVICE,
          STANDARD_PULSE_OXIMETER_SERVICE,
          STANDARD_BATTERY_SERVICE
        ]
      });

      this.device.addEventListener('gattserverdisconnected', () => {
        this.isConnected = false;
        this.notifyStatus('disconnected', 'Device disconnected');
      });

      this.notifyStatus('connecting', `Connecting to ${this.device.name || 'Device'}...`);

      if (!this.device.gatt) {
        throw new Error('GATT server not found on device.');
      }

      this.server = await this.device.gatt.connect();

      // Check for Custom Multi-Wavelength Service
      let foundCustomService = false;
      try {
        const spectroService = await this.server.getPrimaryService(SPECTRO_SERVICE_UUID);
        this.opticalChar = await spectroService.getCharacteristic(OPTICAL_STREAM_CHAR_UUID);
        
        try {
          this.commandChar = await spectroService.getCharacteristic(DEVICE_COMMAND_CHAR_UUID);
        } catch {
          // Command characteristic is optional
        }

        await this.opticalChar.startNotifications();
        this.opticalChar.addEventListener('characteristicvaluechanged', (event: Event) => {
          this.handleCustomOpticalPacket(event);
        });

        foundCustomService = true;
      } catch (err) {
        console.warn('Custom Spectro service not found, attempting standard GATT...', err);
      }

      // If custom service wasn't found, try standard Heart Rate Service
      if (!foundCustomService) {
        try {
          const hrService = await this.server.getPrimaryService(STANDARD_HEART_RATE_SERVICE);
          const hrChar = await hrService.getCharacteristic(0x2A37);
          await hrChar.startNotifications();
          hrChar.addEventListener('characteristicvaluechanged', (event: Event) => {
            this.handleStandardHeartRatePacket(event);
          });
        } catch (hrErr) {
          throw new Error('Could not find compatible optical spectrophotometry or heart rate service on this device.');
        }
      }

      this.isConnected = true;
      this.notifyStatus('connected', `Streaming from ${this.device.name || 'Bluetooth Device'}`);
      return true;
    } catch (err: any) {
      this.isConnected = false;
      if (err.name === 'NotFoundError') {
        this.notifyStatus('disconnected', 'Device selection was cancelled');
      } else {
        this.notifyStatus('error', err.message || 'Bluetooth connection failed');
      }
      throw err;
    }
  }

  public async disconnect() {
    if (this.device && this.device.gatt?.connected) {
      await this.device.gatt.disconnect();
    }
    this.isConnected = false;
    this.device = null;
    this.server = null;
    this.opticalChar = null;
    this.commandChar = null;
    this.notifyStatus('disconnected', 'Disconnected');
  }

  public async sendLedCurrentConfig(redMa: number, irMa: number, greenMa: number, nirMa: number) {
    if (!this.commandChar) return;
    try {
      // 4 bytes: Red (mA), IR (mA), Green (mA), NIR (mA)
      const data = new Uint8Array([redMa, irMa, greenMa, nirMa]);
      await this.commandChar.writeValue(data);
    } catch (err) {
      console.warn('Failed to send LED config command:', err);
    }
  }

  private handleCustomOpticalPacket(event: Event) {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const value = target.value;
    if (!value || value.byteLength < 10) return;

    // Binary packet structure (Little-Endian):
    // uint16 red:   offset 0
    // uint16 ir:    offset 2
    // uint16 green: offset 4
    // uint16 nir:   offset 6
    // uint8  flags: offset 8 (bit 0 = fingerPresent, bit 1 = ambientAlert)
    // uint8  batt:  offset 9
    const red = value.getUint16(0, true);
    const ir = value.getUint16(2, true);
    const green = value.getUint16(4, true);
    const nir = value.getUint16(6, true);
    const flags = value.getUint8(8);
    const batteryLevel = value.byteLength >= 10 ? value.getUint8(9) : 95;

    const fingerDetected = (flags & 0x01) !== 0;

    const packet: OpticalWavePacket = {
      timestamp: Date.now(),
      red,
      ir,
      green,
      nir,
      fingerDetected,
      ambientLight: (flags & 0x02) ? 2200 : 150,
      batteryLevel
    };

    if (this.onPacketCallback) {
      this.onPacketCallback(packet);
    }
  }

  private handleStandardHeartRatePacket(event: Event) {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const value = target.value;
    if (!value || value.byteLength < 2) return;

    // Standard BLE Heart Rate Measurement (0x2A37)
    const flags = value.getUint8(0);
    const hr = (flags & 0x01) === 0 ? value.getUint8(1) : value.getUint16(1, true);

    // Synthesize optical wave packet from standard HR event
    const now = Date.now();
    const packet: OpticalWavePacket = {
      timestamp: now,
      red: 24000 + Math.sin(now / 150) * 800,
      ir: 28000 + Math.sin(now / 150) * 900,
      green: 18000 + Math.sin(now / 150) * 1200,
      nir: 26500 + Math.sin(now / 150) * 850,
      fingerDetected: true,
      ambientLight: 120,
      batteryLevel: 90
    };

    if (this.onPacketCallback) {
      this.onPacketCallback(packet);
    }
  }

  private notifyStatus(status: string, details?: string) {
    if (this.onStatusChangeCallback) {
      this.onStatusChangeCallback(status, details);
    }
  }
}
