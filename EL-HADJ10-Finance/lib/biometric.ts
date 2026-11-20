import { registerPlugin } from "@capacitor/core";

export type BiometricAvailability = { biometric: boolean; credential: boolean; available: boolean };
export type BiometricResult = { success: boolean; error?: string; code?: number };

interface BiometricAuthPlugin {
  isAvailable(): Promise<BiometricAvailability>;
  authenticate(): Promise<BiometricResult>;
}

export const biometric = registerPlugin<BiometricAuthPlugin>("BiometricAuth");
