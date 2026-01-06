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
 * Encrypt data using AES-CBC with HMAC authentication
 * Returns format: iv:ciphertext:hmac
 */
export async function encryptAesGcm(
  data: string,
  key: string
): Promise<string> {
  try {
    // Generate a random 16-byte IV for CBC
    const iv = await Crypto.getRandomBytesAsync(16);

    // Derive encryption key and HMAC key from the input key
    const keyHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      key,
      { encoding: Crypto.CryptoEncoding.HEX }
    );

    // Use first 32 chars for encryption key, next 32 for HMAC
    const encKey = keyHash.substring(0, 32);
    const hmacKey = keyHash.substring(32, 64);

    // Encrypt using AES-CBC
    const keyBytes = CryptoJS.enc.Hex.parse(encKey);
    const ivBytes = CryptoJS.lib.WordArray.create(iv);

    const encrypted = CryptoJS.AES.encrypt(data, keyBytes, {
      iv: ivBytes,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    // Create HMAC of iv + ciphertext for authentication
    const hmacData = CryptoJS.lib.WordArray.create()
      .concat(ivBytes)
      .concat(encrypted.ciphertext);

    const hmac = CryptoJS.HmacSHA256(hmacData, hmacKey);

    // Return format: iv:ciphertext:hmac (all base64 encoded)
    const result = [
      CryptoJS.enc.Base64.stringify(ivBytes),
      encrypted.toString(),
      hmac.toString(CryptoJS.enc.Base64)
    ].join(':');

    return result;
  } catch (error) {
    console.error('[ENCRYPT_AES_GCM_ERROR]', error);
    throw error;
  }
}

/**
 * Decrypt data using AES-CBC with HMAC verification
 */
export async function decryptAesGcm(
  encryptedData: string,
  key: string
): Promise<string> {
  try {
    // Parse the encrypted data format: iv:ciphertext:hmac
    const parts = encryptedData.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const [ivB64, ciphertextB64, hmacB64] = parts;

    // Decode components
    const ivBytes = CryptoJS.enc.Base64.parse(ivB64);
    const ciphertextBytes = CryptoJS.enc.Base64.parse(ciphertextB64);
    const expectedHmac = CryptoJS.enc.Base64.parse(hmacB64);

    // Derive keys
    const keyHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      key,
      { encoding: Crypto.CryptoEncoding.HEX }
    );

    const encKey = keyHash.substring(0, 32);
    const hmacKey = keyHash.substring(32, 64);

    // Verify HMAC before decryption
    const hmacData = CryptoJS.lib.WordArray.create()
      .concat(ivBytes)
      .concat(ciphertextBytes);

    const computedHmac = CryptoJS.HmacSHA256(hmacData, hmacKey);

    // Constant-time comparison
    const computedHmacStr = CryptoJS.enc.Base64.stringify(computedHmac);
    const expectedHmacStr = CryptoJS.enc.Base64.stringify(expectedHmac);

    if (computedHmacStr.length !== expectedHmacStr.length) {
      throw new Error('HMAC verification failed');
    }

    let result = 0;
    for (let i = 0; i < computedHmacStr.length; i++) {
      result |= computedHmacStr.charCodeAt(i) ^ expectedHmacStr.charCodeAt(i);
    }

    if (result !== 0) {
      throw new Error('HMAC verification failed');
    }

    // Decrypt
    const keyBytes = CryptoJS.enc.Hex.parse(encKey);
    const decrypted = CryptoJS.AES.decrypt(
      { ciphertext: ciphertextBytes } as any,
      keyBytes,
      {
        iv: ivBytes,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      }
    );

    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('[DECRYPT_AES_GCM_ERROR]', error);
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
     console.error('[BASE64_DECODE_ERROR]', error);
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
