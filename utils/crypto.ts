// utils/crypto.ts
import { Buffer } from 'buffer';
import CryptoJS from 'crypto-js';
import * as Crypto from 'expo-crypto';
/**
 * Hash file content using SHA-256
 */
export async function hashFileContent(content: string): Promise<string> {
  try {
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      content,
      { encoding: Crypto.CryptoEncoding.HEX }
    );
    return hash;
  } catch (error) {
    console.error('[HASH_FILE_CONTENT_ERROR]', error);
    throw error;
  }
}

/**
 * Hash a string using SHA-256
 */
export async function hashString(str: string): Promise<string> {
  return hashFileContent(str);
}

/**
 * Generate random bytes as hex string
 */
export async function generateRandomBytes(length: number = 32): Promise<string> {
  try {
    // Generate half the length in bytes since each byte becomes 2 hex chars
    const bytes = await Crypto.getRandomBytesAsync(Math.ceil(length / 2));
    const hexArray = Array.from(bytes, byte => byte.toString(16).padStart(2, '0'));
    return hexArray.join('').slice(0, length);
  } catch (error) {
    console.error('[GENERATE_RANDOM_BYTES_ERROR]', error);
    throw error;
  }
}

/**
 * Encrypt data using SHA-256 HMAC with a key
 */
export async function encryptData(data: string, key: string): Promise<string> {
  try {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      key + data, // simple HMAC-like approach
      { encoding: Crypto.CryptoEncoding.HEX }
    );
    return digest;
  } catch (error) {
    console.error('[ENCRYPT_DATA_ERROR]', error);
    throw error;
  }
}

/**
 * Decode data from Base64
 */
export function base64Decode(encoded: string): string {
  try {
    return Buffer.from(encoded, 'base64').toString('utf-8');
  } catch (error) {
    console.error('[DECRYPT_DATA_ERROR]', error);
    throw error;
  }
}

/**
 * Encode data to Base64
 */
export function base64Encode(data: string): string {
  return Buffer.from(data, 'utf8').toString('base64');
}

/**
 * Create HMAC signature
 */
export function createHMAC(data: string, secret: string): string {
  return CryptoJS.HmacSHA256(data, secret).toString(CryptoJS.enc.Hex);
}

/**
 * Verify HMAC signature
 */
export async function verifyHMAC(
  data: string,
  signature: string,
  secret: string
): Promise<boolean> {
  try {
    const computed = createHMAC(data, secret);    // Constant-time comparison to prevent timing attacks
    if (computed.length !== signature.length) {
      return false;
    }
    let result = 0;
    for (let i = 0; i < computed.length; i++) {
      result |= computed.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    return result === 0;
  } catch (error) {
    console.error('[VERIFY_HMAC_ERROR]', error);
    return false;
  }
}
