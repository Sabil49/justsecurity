// utils/permissions.ts
import * as Location from 'expo-location';
import * as MediaLibrary from 'expo-media-library';
import { PermissionsAndroid, Platform } from 'react-native';

export interface PermissionStatus {
  mediaLibrary: boolean;
  location: boolean;
  storage: boolean;
  camera: boolean;
  contacts: boolean;
  microphone: boolean;
}

/**
 * Request media library permissions
 */
export async function requestMediaLibraryPermissions(): Promise<boolean> {
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('[REQUEST_MEDIA_LIBRARY_ERROR]', error);
    return false;
  }
}
/**
 * Request location permissions
 */
export async function requestLocationPermissions(): Promise<boolean> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('[REQUEST_LOCATION_ERROR]', error);
    return false;
  }
}



/**
 * Request storage/media permissions (Android, API-aware)
 */
export async function requestStoragePermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    const apiLevel = Number(Platform.Version);

    // ✅ Android 13+ (API 33+): Granular media permissions
    if (apiLevel >= 33) {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
      ]);

      
      return (
        granted[PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES] === PermissionsAndroid.RESULTS.GRANTED ||
        granted[PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO] === PermissionsAndroid.RESULTS.GRANTED ||
        granted[PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO] === PermissionsAndroid.RESULTS.GRANTED
      ); 
    }
    // ✅ Android 10–12 (API 29–32)
    if (apiLevel >= 29) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }

    // ✅ Android 9 and below (API ≤28)
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    ]);

    return (
      granted[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED &&
      granted[PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE] === PermissionsAndroid.RESULTS.GRANTED
    );
  } catch (error) {
    console.error('[REQUEST_STORAGE_ERROR]', error);
    return false;
  }
}


/**
 * Check all permissions status
 */
export async function checkAllPermissions(): Promise<PermissionStatus> {
  try {
    const mediaLibraryStatus = await MediaLibrary.getPermissionsAsync();
    const locationStatus = await Location.getForegroundPermissionsAsync();

    let storageGranted = true;
    if (Platform.OS === 'android') {
      try {
        const apiLevel = Number(Platform.Version);
        
        if (apiLevel >= 33) {
          const imageGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
          );
          const videoGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO
          );
          const audioGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO
          );
          // Match the grant logic from requestStoragePermissions
          storageGranted = imageGranted || videoGranted || audioGranted;
        } else if (apiLevel >= 29) {
          storageGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
          );
        } else {
          const readGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
          );
          const writeGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
          );
          storageGranted = readGranted && writeGranted;
        }      } catch {
        storageGranted = false;
      }
    }

    return {
      mediaLibrary: mediaLibraryStatus.status === 'granted',
      location: locationStatus.status === 'granted',
      storage: storageGranted,
      camera: false, // Would need separate permission request
      contacts: false, // Would need separate permission request
      microphone: false, // Would need separate permission request
    };
  } catch (error) {
    console.error('[CHECK_ALL_PERMISSIONS_ERROR]', error);
    return {
      mediaLibrary: false,
      location: false,
      storage: false,
      camera: false,
      contacts: false,
      microphone: false,
    };
  }
}

/**
 * Request all necessary permissions
 */
export async function requestAllPermissions(): Promise<PermissionStatus> {
  try {
    const [mediaLibrary, location, storage] = await Promise.allSettled([
      requestMediaLibraryPermissions(),
      requestLocationPermissions(),
      requestStoragePermissions(),
    ]);

    const results = {
      mediaLibrary: mediaLibrary.status === 'fulfilled' && mediaLibrary.value,
      location: location.status === 'fulfilled' && location.value,
      storage: storage.status === 'fulfilled' && storage.value,
      camera: false,
      contacts: false,
      microphone: false,
    };

    return results;
  } catch (error) {
    console.error('[REQUEST_ALL_PERMISSIONS_ERROR]', error);
    return {
      mediaLibrary: false,
      location: false,
      storage: false,
      camera: false,
      contacts: false,
      microphone: false,
    };
  }
}
/**
 * Get human-readable permission explanation
 */
export function getPermissionExplanation(permission: keyof PermissionStatus): string {
  const explanations: Record<keyof PermissionStatus, string> = {
    mediaLibrary: 'Access to photos and videos for scanning',
    location: 'Access to device location for anti-theft features',
    storage: 'Access to device storage for scanning files',
    camera: 'Access to camera for photo security',
    contacts: 'Access to contacts for breach monitoring',
    microphone: 'Access to microphone for security features',
  };

  return explanations[permission] || 'Permission required for security features';
}