// services/api.ts
import axios, { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;
if (!API_BASE_URL) {
  throw new Error('API Base URL is not defined');
}

// Shared refresh promise to prevent concurrent refresh attempts
let refreshPromise: Promise<string> | null = null;

// ============================================================================
// Event Emitter
// ============================================================================

type EventCallback = (...args: any[]) => void;

interface EventListeners {
  [event: string]: EventCallback[];
}

const eventListeners: EventListeners = {};

/**
 * Subscribe to an event
 */
export function onEvent(event: string, callback: EventCallback): void {
  if (!eventListeners[event]) {
    eventListeners[event] = [];
  }
  eventListeners[event].push(callback);
}

/**
 * Unsubscribe from an event
 */
export function offEvent(event: string, callback?: EventCallback): void {
  if (!eventListeners[event]) return;
  
  if (!callback) {
    delete eventListeners[event];
    return;
  }
  
  eventListeners[event] = eventListeners[event].filter(fn => fn !== callback);
}

/**
 * Emit an event
 */
export function emitEvent(event: string, ...args: any[]): void {
  const handlers = eventListeners[event];
  if (!handlers) return;
  
  handlers.forEach((fn) => {
    try {
      fn(...args);
    } catch (e) {
      console.error(`Error in event handler for "${event}":`, e);
    }
  });
}

// ============================================================================
// Token Management
// ============================================================================

/**
 * Get the current auth token
 */
export async function getAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync('authToken');
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
}

/**
 * Get the current refresh token
 */
export async function getRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync('refreshToken');
  } catch (error) {
    console.error('Error getting refresh token:', error);
    return null;
  }
}

/**
 * Set the auth token
 */
export async function setAuthToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync('authToken', token);
  } catch (error) {
    console.error('Error setting auth token:', error);
    throw error;
  }
}

/**
 * Set the refresh token
 */
export async function setRefreshToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync('refreshToken', token);
  } catch (error) {
    console.error('Error setting refresh token:', error);
    throw error;
  }
}

/**
 * Clear all auth tokens
 */
export async function clearAuthTokens(): Promise<void> {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync('authToken'),
      SecureStore.deleteItemAsync('refreshToken')
    ]);
  } catch (error) {
    console.error('Error clearing auth tokens:', error);
  }
}
// ============================================================================
// Axios Instance
// ============================================================================

let axiosInstance: AxiosInstance | null = null;

/**
 * Get or create the axios instance
 */
function getAxiosInstance(): AxiosInstance {
  if (axiosInstance) {
    return axiosInstance;
  }

  const instance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
  });

  // Request interceptor: Add auth token
  instance.interceptors.request.use(
    async (config) => {
      const token = await getAuthToken();
      
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor: Handle 401 and refresh token
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
      
     // Only attempt refresh on 401 and if not already retried
     if (error.response?.status !== 401 || originalRequest._retry) {
       return Promise.reject(error);
     }
     
     originalRequest._retry = true;

     if (refreshPromise) {
       // Wait for ongoing refresh
       try {
         const token = await refreshPromise;
         if (!originalRequest.headers) {
           originalRequest.headers = {};
         }
         originalRequest.headers.Authorization = `Bearer ${token}`;
         return instance(originalRequest);
       } catch {
         // Refresh failed, reject the original error
         return Promise.reject(error);
       }
     } else {
       // Start new refresh
       refreshPromise = (async () => {
         const refreshToken = await getRefreshToken();
         if (!refreshToken) {
           throw new Error('No refresh token');
         }
         const response = await axios.post<{ token: string }>(
           `${API_BASE_URL}/auth/refresh`,
           { refreshToken }
         );
         const { token } = response.data;
         await setAuthToken(token);
         return token;
       })();

       try {
         const token = await refreshPromise;
         if (!originalRequest.headers) {
           originalRequest.headers = {};
         }
         originalRequest.headers.Authorization = `Bearer ${token}`;
         return instance(originalRequest);
       } catch {
         // Refresh failed, clear tokens and emit logout
         await clearAuthTokens();
         emitEvent('logout');
         return Promise.reject(error);
       } finally {
         refreshPromise = null;
       }
     }
    }
  );
  

  axiosInstance = instance;
  return instance;
}

/**
 * Reset the axios instance (useful for testing or logout)
 */
export function resetAxiosInstance(): void {
  axiosInstance = null;
}

// ============================================================================
// API Request Functions
// ============================================================================

/**
 * Perform a GET request
 */
export async function apiGet<T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {
  const instance = getAxiosInstance();
  return instance.get<T>(url, config);
}

/**
 * Perform a POST request
 */
export async function apiPost<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {
  const instance = getAxiosInstance();
  return instance.post<T>(url, data, config);
}

/**
 * Perform a PUT request
 */
export async function apiPut<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {
  const instance = getAxiosInstance();
  return instance.put<T>(url, data, config);
}

/**
 * Perform a PATCH request
 */
export async function apiPatch<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {
  const instance = getAxiosInstance();
  return instance.patch<T>(url, data, config);
}

/**
 * Perform a DELETE request
 */
export async function apiDelete<T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<T>> {
  const instance = getAxiosInstance();
  return instance.delete<T>(url, config);
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Get data directly (returns data instead of full response)
 */
export async function fetchData<T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiGet<T>(url, config);
  return response.data;
}

/**
 * Post data directly (returns data instead of full response)
 */
export async function postData<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiPost<T>(url, data, config);
  return response.data;
}

/**
 * Put data directly (returns data instead of full response)
 */
export async function putData<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiPut<T>(url, data, config);
  return response.data;
}

/**
 * Patch data directly (returns data instead of full response)
 */
export async function patchData<T = any>(
  url: string,
  data?: any,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiPatch<T>(url, data, config);
  return response.data;
}

/**
 * Delete and return data directly
 */
export async function deleteData<T = any>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiDelete<T>(url, config);
  return response.data;
}

// ============================================================================
// Error Handling Utilities
// ============================================================================

/**
 * Check if error is an Axios error
 */
export function isAxiosError(error: any): error is AxiosError {
  return axios.isAxiosError(error);
}
/**
 * Extract error message from API error
 */
export function getErrorMessage(error: any): string {
  if (isAxiosError(error)) {
    if (error.response?.data) {
      const data = error.response.data as any;
      if (data.message) {
        return data.message;
      }
      if (data.error) {
        return data.error;
      }
    }
    if (error.message) {
      return error.message;
    }
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'An unexpected error occurred';
}

/**
 * Get HTTP status code from error
 */
export function getErrorStatus(error: any): number | null {
  if (isAxiosError(error) && error.response) {
    return error.response.status;
  }
  return null;
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: any): boolean {
  if (isAxiosError(error)) {
    return !error.response && error.message === 'Network Error';
  }
  return false;
}

/**
 * Check if error is a timeout error
 */
export function isTimeoutError(error: any): boolean {
  if (isAxiosError(error)) {
    return error.code === 'ECONNABORTED' || error.message.includes('timeout');
  }
  return false;
}

// ============================================================================
// Backward Compatibility (Optional)
// ============================================================================

/**
 * Legacy API client object for backward compatibility
 * @deprecated Use individual functions instead
 */
export const api = {
  get: apiGet,
  post: apiPost,
  put: apiPut,
  patch: apiPatch,
  delete: apiDelete,
};

/**
 * Legacy EventEmitter object for backward compatibility
 * @deprecated Use onEvent, offEvent, emitEvent functions instead
 */
export const EventEmitter = {
  on: onEvent,
  off: offEvent,
  emit: emitEvent,
};