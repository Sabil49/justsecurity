// utils/crypto.test.ts
import { createHMAC, decryptAesGcm, encryptAesGcm, hashString, verifyHMAC } from './crypto';

/**
 * Unit tests for crypto utilities
 * Run with: npx ts-node utils/crypto.test.ts
 */

async function testAesGcmEncryption() {
  console.log('Testing AES-CBC with HMAC encryption/decryption...');

  const testData = 'Hello, World!';
  const testKey = 'my-secret-key';

  try {
    // Test encryption
    const encrypted = await encryptAesGcm(testData, testKey);
    console.log('✓ Encryption successful');

    // Test decryption
    const decrypted = await decryptAesGcm(encrypted, testKey);
    console.log('✓ Decryption successful');

    // Verify round-trip
    if (decrypted === testData) {
      console.log('✓ Round-trip encryption/decryption works');
    } else {
      console.error('✗ Round-trip failed:', { original: testData, decrypted });
      return false;
    }

    // Test with wrong key
    try {
      await decryptAesGcm(encrypted, 'wrong-key');
      console.error('✗ Decryption with wrong key should fail');
      return false;
    } catch (error) {
      console.log('✓ Decryption with wrong key properly fails');
    }

    // Test different data produces different ciphertext
    const encrypted2 = await encryptAesGcm('Different data', testKey);
    if (encrypted !== encrypted2) {
      console.log('✓ Different data produces different ciphertext');
    } else {
      console.error('✗ Same ciphertext for different data');
      return false;
    }

    return true;
  } catch (error) {
    console.error('✗ AES-GCM test failed:', error);
    return false;
  }
}

async function testHMAC() {
  console.log('Testing HMAC functions...');

  const testData = 'Hello, World!';
  const testSecret = 'my-secret';

  try {
    // Test HMAC creation
    const hmac = createHMAC(testData, testSecret);
    console.log('✓ HMAC creation successful');

    // Test HMAC verification
    const isValid = await verifyHMAC(testData, hmac, testSecret);
    if (isValid) {
      console.log('✓ HMAC verification successful');
    } else {
      console.error('✗ HMAC verification failed');
      return false;
    }

    // Test with wrong secret
    const isValidWrong = await verifyHMAC(testData, hmac, 'wrong-secret');
    if (!isValidWrong) {
      console.log('✓ HMAC verification with wrong secret properly fails');
    } else {
      console.error('✗ HMAC verification should fail with wrong secret');
      return false;
    }

    // Test with wrong data
    const isValidWrongData = await verifyHMAC('wrong-data', hmac, testSecret);
    if (!isValidWrongData) {
      console.log('✓ HMAC verification with wrong data properly fails');
    } else {
      console.error('✗ HMAC verification should fail with wrong data');
      return false;
    }

    return true;
  } catch (error) {
    console.error('✗ HMAC test failed:', error);
    return false;
  }
}

async function testHashing() {
  console.log('Testing hashing functions...');

  const testData = 'Hello, World!';

  try {
    const hash = await hashString(testData);
    console.log('✓ Hashing successful');

    // Test deterministic
    const hash2 = await hashString(testData);
    if (hash === hash2) {
      console.log('✓ Hashing is deterministic');
    } else {
      console.error('✗ Hashing is not deterministic');
      return false;
    }

    // Test different input produces different hash
    const hash3 = await hashString('Different data');
    if (hash !== hash3) {
      console.log('✓ Different data produces different hash');
    } else {
      console.error('✗ Same hash for different data');
      return false;
    }

    return true;
  } catch (error) {
    console.error('✗ Hashing test failed:', error);
    return false;
  }
}

async function runTests() {
  console.log('Running crypto utility tests...\n');

  const results = await Promise.all([
    testAesGcmEncryption(),
    testHMAC(),
    testHashing()
  ]);

  const passed = results.filter(Boolean).length;
  const total = results.length;

  console.log(`\nTest Results: ${passed}/${total} tests passed`);

  if (passed === total) {
    console.log('🎉 All tests passed!');
    process.exit(0);
  } else {
    console.log('❌ Some tests failed!');
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

export { runTests };
