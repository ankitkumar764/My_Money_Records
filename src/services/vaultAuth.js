/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/services/vaultAuth.js
 * Layer: Layer 2 — Services & Security Integrations (Crypto + Biometrics)
 *
 * MOTO:
 * Provide salted SHA-256 vault password hashing/verification and native
 * device biometric (Fingerprint / Face ID) enrollment and authentication so
 * sensitive Account and Savings screens stay protected offline.
 * ============================================================================
 */

import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';

// === 1. Timing-Safe String Comparison Helper ===
// Simple Samajh: Do hash strings ko character-by-character barabar time me check karta hai taaki koi timing trick se password guess na kar sake.
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

// === 2. Password Salting & SHA-256 Digest ===
// Simple Samajh: Password ko plain-text ("1234") save karne ke bajaye, ek random "salt" mila kar SHA-256 hash me lock karte hain.
export async function hashVaultPassword(password) {
  const randomBytes = await Crypto.getRandomBytesAsync(16); // 16 random bytes ka salt
  const saltHex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hashHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${saltHex}:${password}`
  );
  // Final format "salt:hash" database me save hota hai
  return `${saltHex}:${hashHex}`;
}

// Simple Samajh: Login/Unlock ke waqt purana salt nikal kar naye password ka hash banate hain aur saved hash se match karte hain.
export async function verifyVaultPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [saltHex, expectedHashHex] = storedHash.split(':');
  if (!saltHex || !expectedHashHex) return false;
  const actualHashHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${saltHex}:${password}`
  );
  return constantTimeEqual(actualHashHex, expectedHashHex);
}

// === 3. Device Biometric Hardware & Prompt Flows ===
// Simple Samajh: Check karta hai ki user ke phone me Fingerprint/Face ID sensor hai aur usne phone settings me fingerprint add kiya hai ya nahi.
export async function isBiometricSupported() {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return enrolled;
  } catch {
    return false;
  }
}

// Simple Samajh: Settings ya setup me fingerprint ON karte waqt phone ka native Fingerprint popup dikhata hai.
export async function registerFingerprintCredential() {
  try {
    const supported = await isBiometricSupported();
    if (!supported) {
      return {
        ok: false,
        error: 'Device fingerprint / Face ID is unavailable or not enrolled on this device.',
      };
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Verify biometric to enable Vault Lock',
      fallbackLabel: 'Use Device Passcode',
      cancelLabel: 'Cancel',
    });
    if (!result.success) {
      return {
        ok: false,
        error: 'Biometric verification was cancelled.',
      };
    }
    return { ok: true, credentialId: 'expo_local_auth_enabled' };
  } catch {
    return {
      ok: false,
      error: 'Could not enable biometric authentication.',
    };
  }
}

// Simple Samajh: Account ya Savings tab kholte waqt fingerprint scan verify karta hai.
export async function verifyFingerprintCredential() {
  try {
    const supported = await isBiometricSupported();
    if (!supported) {
      return {
        ok: false,
        error: 'Biometric hardware unavailable. Enter your Vault Password instead.',
      };
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock MyMoney Vault',
      fallbackLabel: 'Use Password',
      cancelLabel: 'Cancel',
    });
    if (!result.success) {
      return {
        ok: false,
        error: 'Fingerprint verification was cancelled or did not match.',
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Could not verify fingerprint. Enter your Vault Password instead.',
    };
  }
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (services/vaultAuth.js)
 * ============================================================================
 * - `expo-crypto` (`getRandomBytesAsync`, `digestStringAsync`): Generates 16-byte random salts and SHA-256 digests natively.
 * - Salted Hash Format (`saltHex:hashHex`): Prevents rainbow-table attacks and ensures identical passwords produce different hashes.
 * - Bitwise XOR (`^`) in `constantTimeEqual`: Compares full hash strings in fixed time to eliminate timing side-channel leaks.
 * - `expo-local-authentication`: Abstracts Android BiometricPrompt and iOS Touch ID / Face ID behind a unified async API.
 * ============================================================================
 */
