// services/BreachMonitoringService.ts
import * as Crypto from 'expo-crypto';
import { storage } from '../utils/storage';
import { apiGet, apiPost } from './api';

// ---------- SANITIZER AND LOGGER ----------

/**
 * Sanitize error messages and objects to remove PII like email addresses
 */
const sanitizeError = (error: any): string => {
  let message = error instanceof Error ? error.message : String(error);
  
  // Redact email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  message = message.replace(emailRegex, '[REDACTED_EMAIL]');
  
  // Remove any sensitive fields if error is an object
  if (typeof error === 'object' && error !== null) {
    const sanitized = { ...error };
    delete sanitized.email;
    delete sanitized.password;
    delete sanitized.token;
    message = JSON.stringify(sanitized);
  }
  
  return message;
};

/**
 * Structured logger for errors with PII sanitization
 */
const logError = (event: string, errorCode: string, error: any) => {
  const sanitizedMessage = sanitizeError(error);
  console.error(`[${event}] ${errorCode}: ${sanitizedMessage}`);
};

/**
 * Structured logger for warnings with PII sanitization
 */
const logWarn = (event: string, errorCode: string, error: any) => {
  const sanitizedMessage = sanitizeError(error);
  console.warn(`[${event}] ${errorCode}: ${sanitizedMessage}`);
};

export interface BreachInfo {
  id: string;
  name: string;
  title: string;
  domain: string;
  breachDate: string;
  addedDate: string;
  modifiedDate: string;
  pwnCount: number;
  description: string;
  dataClasses: string[];
  isVerified: boolean;
  isFabricated: boolean;
  isSensitive: boolean;
  isRetired: boolean;
  isSpamList: boolean;
  logoPath?: string;
}

export interface BreachCheckResult {
  email: string;
  isBreached: boolean;
  breaches: BreachInfo[];
  totalBreaches: number;
  lastChecked: Date;
}

export interface PasswordStrength {
  score: number;
  strength: 'very-weak' | 'weak' | 'fair' | 'good' | 'strong' | 'very-strong';
  feedback: string[];
  isPwned: boolean;
  pwnedCount?: number;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumbers: boolean;
  hasSpecialChars: boolean;
  length: number;
  estimatedCrackTime: string;
}

export interface MonitoredEmail {
  id: string;
  email: string;
  breachCount: number;
  lastChecked: Date;
  isMonitored: boolean;
  status: 'safe' | 'compromised';
}

export interface UserSubscription {
  type: 'free' | 'premium';
  maxMonitoredEmails: number;
}

// ---------- CONSTANTS ----------


const STORAGE_KEY_MONITORED = 'monitored_emails';
const STORAGE_KEY_SUBSCRIPTION = 'user_subscription';
const CACHE_KEY_PREFIX = 'breach_check_';
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

// ---------- AUTHENTICATION CHECK ----------

/**
 * Check if user is authenticated
 */
const isUserAuthenticated = async (): Promise<boolean> => {
  try {
    const token = await storage.getIdToken();
    return !!token;
  } catch (error) {
    logError('AUTH_CHECK_ERROR', 'Authentication check failed', error);
    return false;
  }
};

// ---------- SUBSCRIPTION MANAGEMENT ----------

/**
 * Get user's subscription details from local storage
 */
export const getUserSubscription = async (): Promise<UserSubscription> => {
  try {
    const stored = await storage.getItem(STORAGE_KEY_SUBSCRIPTION as any);
    if (stored) {
      return JSON.parse(stored);
    }
    
    // Default to free subscription
    return {
      type: 'free',
      maxMonitoredEmails: 1,
    };
  } catch (error) {
    logError('GET_SUBSCRIPTION_ERROR', 'Failed to get user subscription', error);
    return {
      type: 'free',
      maxMonitoredEmails: 1,
    };
  }
};

/**
 * Check if user can add more monitored emails
 */
export const canAddMoreEmails = async (): Promise<boolean> => {
  try {
    const subscription = await getUserSubscription();
    const monitored = await getMonitoredEmails();
    return monitored.length < subscription.maxMonitoredEmails;
  } catch (error) {
    logError('CAN_ADD_MORE_EMAILS_ERROR', 'Failed to check if more emails can be added', error);
    return false;
  }
};

// ---------- EMAIL BREACH MONITORING ----------

/**
 * Check if an email has been involved in data breaches
 * Uses Have I Been Pwned API (requires API key for direct access)
 */
export const checkEmailBreach = async (
  email: string
): Promise<BreachCheckResult> => {
  const normalizedEmail = email.toLowerCase().trim();
  try {
    // Call backend API (which has HIBP API key)
    const response = await apiPost('/breach/check-email', {
      email: normalizedEmail,
    });

    const breaches = response.data.breaches || [];

    const result: BreachCheckResult = {
      email: normalizedEmail,
      isBreached: breaches.length > 0,
      breaches,
      totalBreaches: breaches.length,
      lastChecked: new Date(),
    };

    // Cache result locally
    await cacheBreachResult(normalizedEmail, result);

    return result;
  } catch (error) {
    logError('CHECK_EMAIL_BREACH_ERROR', 'Failed to check email breach', error);

    // Try to return cached result if available
    const cached = await getCachedBreachResult(normalizedEmail);
    if (cached) {
      return cached;
    }

    throw error;
  }
};


/**
 * Get all monitored emails from local storage
 */
export const getMonitoredEmails = async (): Promise<MonitoredEmail[]> => {
  try {
    const stored = await storage.getItem(STORAGE_KEY_MONITORED as any);
    if (stored) {
      const emails = JSON.parse(stored);
      return emails.map((e: any) => ({
        ...e,
        lastChecked: new Date(e.lastChecked),
      }));
    }
    return [];
  } catch (error) {
    logError('GET_MONITORED_EMAILS_ERROR', 'Failed to get monitored emails', error);
    return [];
  }
};

/**
 * Add email to monitoring list (requires authentication)
 */
export const addEmailToMonitoring = async (
  email: string
): Promise<MonitoredEmail> => {
  try {
    // Check if user is authenticated
    const isAuthenticated = await isUserAuthenticated();
    if (!isAuthenticated) {
      throw new Error('Please login to monitor emails');
    }

    // Check if user can add more emails (based on subscription)
    const canAdd = await canAddMoreEmails();
    if (!canAdd) {
      throw new Error('Maximum number of monitored emails reached. Upgrade to Premium for unlimited monitoring.');
    }

    // Check if email already exists
    const existing = await getMonitoredEmails();
    const duplicate = existing.find(e => e.email.toLowerCase() === email.toLowerCase());
    if (duplicate) {
      throw new Error('This email is already being monitored');
    }

    // Check for breaches
    const breachResult = await checkEmailBreach(email);

    const monitoredEmail: MonitoredEmail = {
      id: generateId(),
      email: email.toLowerCase().trim(),
      breachCount: breachResult.totalBreaches,
      lastChecked: new Date(),
      isMonitored: true,
      status: breachResult.isBreached ? 'compromised' : 'safe',
    };

    // Save to local storage
    const updated = [...existing, monitoredEmail];
    await storage.setItem(
      STORAGE_KEY_MONITORED as any,
      JSON.stringify(updated)
    );

    return monitoredEmail;
  } catch (error: any) {
    logError('ADD_EMAIL_MONITORING_ERROR', 'Failed to add email to monitoring', error);
    throw error;
  }
};

/**
 * Remove email from monitoring
 */
export const removeEmailMonitoring = async (emailId: string): Promise<void> => {
  try {
    const existing = await getMonitoredEmails();
    const updated = existing.filter(e => e.id !== emailId);
    await storage.setItem(
      STORAGE_KEY_MONITORED as any,
      JSON.stringify(updated)
    );
  } catch (error) {
    logError('REMOVE_EMAIL_MONITORING_ERROR', 'Failed to remove email monitoring', error);
    throw error;
  }
};

/**
 * Refresh breach status for a monitored email
 */
export const refreshEmailStatus = async (
  emailId: string
): Promise<MonitoredEmail | null> => {
  try {
    const existing = await getMonitoredEmails();
    const email = existing.find(e => e.id === emailId);
    
    if (!email) {
      return null;
    }

    const breachResult = await checkEmailBreach(email.email);

    const updated: MonitoredEmail = {
      ...email,
      breachCount: breachResult.totalBreaches,
      lastChecked: new Date(),
      status: breachResult.isBreached ? 'compromised' : 'safe',
    };

    // Update in storage
    const updatedList = existing.map(e => e.id === emailId ? updated : e);
    await storage.setItem(
      STORAGE_KEY_MONITORED as any,
      JSON.stringify(updatedList)
    );

    return updated;
  } catch (error) {
    logError('REFRESH_EMAIL_STATUS_ERROR', 'Failed to refresh email status', error);
    return null;
  }
};

/**
 * Refresh all monitored emails
 */
export const refreshAllEmails = async (): Promise<MonitoredEmail[]> => {
  try {
    const existing = await getMonitoredEmails();
    const updated: MonitoredEmail[] = [];

    for (const email of existing) {
      const breachResult = await checkEmailBreach(email.email);
      updated.push({
        ...email,
        breachCount: breachResult.totalBreaches,
        lastChecked: new Date(),
        status: breachResult.isBreached ? 'compromised' : 'safe',
      });
    }

    // Save updated list
    await storage.setItem(
      STORAGE_KEY_MONITORED as any,
      JSON.stringify(updated)
    );

    return updated;
  } catch (error) {
    logError('REFRESH_ALL_EMAILS_ERROR', 'Failed to refresh all emails', error);
    throw error;
  }
};

// ---------- HELPER FUNCTIONS ----------

/**
 * Generate unique ID
 */
const generateId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

/**
 * Check for common password patterns
 */
const hasCommonPatterns = (password: string): boolean => {
  const commonPatterns = [
    /^password/i,
    /123456/,
    /qwerty/i,
    /abc123/i,
    /letmein/i,
    /welcome/i,
    /monkey/i,
    /dragon/i,
    /master/i,
    /sunshine/i,
    /princess/i,
    /admin/i,
    /\b(\w)\1{2,}\b/, // Repeated characters (aaa, 111)
    /^(.)\1+$/, // All same character
  ];

  return commonPatterns.some((pattern) => pattern.test(password));
};

/**
 * Get breach details for a specific breach name
 */
export const getBreachDetails = async (
  breachName: string
): Promise<BreachInfo | null> => {
  try {
    const response = await apiGet(
      `/breach/details/${encodeURIComponent(breachName)}`
    );

    return response.data.breach;
  } catch (error) {
    logError('GET_BREACH_DETAILS_ERROR', 'Failed to get breach details', error);
    return null;
  }
};

// ---------- CACHE MANAGEMENT ----------

const cacheBreachResult = async (
  email: string,
  result: BreachCheckResult
): Promise<void> => {
  try {
    const cacheKey = `${CACHE_KEY_PREFIX}${email}`;
    await storage.setItem(cacheKey as any, JSON.stringify(result), { ttl: CACHE_DURATION / 1000 });
  } catch (error) {
    logError('CACHE_BREACH_RESULT_ERROR', 'Failed to cache breach result', error);
  }
};

const getCachedBreachResult = async (
  email: string
): Promise<BreachCheckResult | null> => {
  try {
    const cacheKey = `${CACHE_KEY_PREFIX}${email}`;
    const cached = await storage.getItem(cacheKey as any);

    if (cached) {
      const parsed = JSON.parse(cached);
      return {
        ...parsed,
        lastChecked: new Date(parsed.lastChecked),
      };
    }

    return null;
  } catch (error) {
    logError('GET_CACHED_BREACH_RESULT_ERROR', 'Failed to get cached breach result', error);
    return null;
  }
};

// ---------- PASSWORD SECURITY ----------

/**
 * Check password strength
 */
export const checkPasswordStrength = async (
  password: string
): Promise<PasswordStrength> => {
  const length = password.length;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /[0-9]/.test(password);
  const hasSpecialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  let score = 0;
  const feedback: string[] = [];

  if (length >= 12) {
    score += 30;
  } else if (length >= 8) {
    score += 20;
    feedback.push('Consider using at least 12 characters');
  } else {
    score += 10;
    feedback.push('Password is too short. Use at least 8 characters');
  }

  if (hasUppercase) score += 15;
  else feedback.push('Add uppercase letters');

  if (hasLowercase) score += 15;
  else feedback.push('Add lowercase letters');

  if (hasNumbers) score += 15;
  else feedback.push('Add numbers');

  if (hasSpecialChars) score += 15;
  else feedback.push('Add special characters');

  const varietyCount = [hasUppercase, hasLowercase, hasNumbers, hasSpecialChars].filter(Boolean).length;
  if (varietyCount === 4) score += 10;

  if (hasCommonPatterns(password)) {
    score -= 20;
    feedback.push('Avoid common patterns');
  }

  let isPwned = false;
  let pwnedCount = 0;

  try {
    const pwnedResult = await checkPasswordPwned(password);
    isPwned = pwnedResult.isPwned;
    pwnedCount = pwnedResult.count;

    if (isPwned) {
      score = Math.max(0, score - 30);
      feedback.push(`Password found in ${pwnedCount.toLocaleString()} breaches!`);
    }
  } catch (error) {
    logWarn('PWNED_CHECK_ERROR', 'Failed to check if password is pwned', error);
  }

  let strength: PasswordStrength['strength'];
  if (score >= 90) strength = 'very-strong';
  else if (score >= 75) strength = 'strong';
  else if (score >= 60) strength = 'good';
  else if (score >= 40) strength = 'fair';
  else if (score >= 20) strength = 'weak';
  else strength = 'very-weak';

  return {
    score: Math.min(100, Math.max(0, score)),
    strength,
    feedback: feedback.length > 0 ? feedback : ['Password looks good!'],
    isPwned,
    pwnedCount: isPwned ? pwnedCount : undefined,
    hasUppercase,
    hasLowercase,
    hasNumbers,
    hasSpecialChars,
    length,
    estimatedCrackTime: estimateCrackTime(password),
  };
};

/**
 * Check if password has been exposed in data breaches
 * Uses k-anonymity model (only sends first 5 chars of SHA-1 hash)
 */
export const checkPasswordPwned = async (
  password: string
): Promise<{ isPwned: boolean; count: number }> => {
  try {
    // Hash password with SHA-1
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA1,
      password,
      { encoding: Crypto.CryptoEncoding.HEX }
    );

    const hashUpper = hash.toUpperCase();
    const prefix = hashUpper.substring(0, 5);
    const suffix = hashUpper.substring(5);

    // Call backend API which proxies to HIBP Pwned Passwords API
    // Only send prefix to preserve k-anonymity
    const response = await apiGet(`/breach/password-range/${prefix}`);

    // Check if our suffix exists in the returned list
    const hashes: Record<string, number> = response.data.hashes || {};
    const count = hashes[suffix] || 0;

    return {
      isPwned: count > 0,
      count: count,
    };
  } catch (error) {
    logError('CHECK_PASSWORD_PWNED_ERROR', 'Failed to check password pwned status', error);
    return { isPwned: false, count: 0 };
  }
};



/**
 * Estimate time to crack password
 */
const estimateCrackTime = (password: string): string => {
  const length = password.length;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumbers = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  let charsetSize = 0;
  if (hasLowercase) charsetSize += 26;
  if (hasUppercase) charsetSize += 26;
  if (hasNumbers) charsetSize += 10;
  if (hasSpecial) charsetSize += 32;
    
  // Fallback for passwords with unrecognized characters
  if (charsetSize === 0) {
    charsetSize = 95; // Assume full printable ASCII
  }
  // Assume 10 billion guesses per second
  const guessesPerSecond = 10_000_000_000;
  const possibleCombinations = Math.pow(charsetSize, length);
  const secondsToCrack = possibleCombinations / guessesPerSecond / 2; // Average case

  if (secondsToCrack < 1) return 'Instant';
  if (secondsToCrack < 60) return 'Less than a minute';
  if (secondsToCrack < 3600) return `${Math.floor(secondsToCrack / 60)} minutes`;
  if (secondsToCrack < 86400) return `${Math.floor(secondsToCrack / 3600)} hours`;
  if (secondsToCrack < 2592000) return `${Math.floor(secondsToCrack / 86400)} days`;
  if (secondsToCrack < 31536000) return `${Math.floor(secondsToCrack / 2592000)} months`;

  const years = Math.floor(secondsToCrack / 31536000);
  if (years < 1000) return `${years} years`;
  const centuries = Math.floor(years / 100);
  return `${centuries} centuries`;
}
export const generateSecurePassword = async (length: number = 16): Promise<string> => {
  if (length < 4) {
    throw new Error('Password length must be at least 4 characters');
  }
  
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  const allChars = uppercase + lowercase + numbers + special;
  
  // Generate random bytes
  const randomBytes = await Crypto.getRandomBytesAsync(length);
  
  // Ensure at least one of each character type
  const password: string[] = [
    uppercase[randomBytes[0] % uppercase.length],
    lowercase[randomBytes[1] % lowercase.length],
    numbers[randomBytes[2] % numbers.length],
    special[randomBytes[3] % special.length],
  ];
  
  // Fill remaining with random chars
  for (let i = 4; i < length; i++) {
    password.push(allChars[randomBytes[i] % allChars.length]);
  }
  
  // Fisher-Yates shuffle using remaining random bytes
  const shuffleBytes = await Crypto.getRandomBytesAsync(length);
  for (let i = password.length - 1; i > 0; i--) {
    const j = shuffleBytes[i] % (i + 1);
    [password[i], password[j]] = [password[j], password[i]];
  }
  
  return password.join('');
};
export const breachMonitoringService = {
  getUserSubscription,
  canAddMoreEmails,
  checkEmailBreach,
  getMonitoredEmails,
  addEmailToMonitoring,
  removeEmailMonitoring,
  refreshEmailStatus,
  refreshAllEmails,
  checkPasswordStrength,
  generateSecurePassword,
};

export default breachMonitoringService;