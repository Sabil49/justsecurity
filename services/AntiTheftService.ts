// services/AntiTheftService.ts
import {
  clear,
  getDeviceId,
  getItem,
  removeItem,
  setItem,
  storage,
  STORAGE_KEYS,
} from '@/utils/storage';
import { Audio } from 'expo-av';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Directory, Paths } from 'expo-file-system/next';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Alert, Linking, Platform } from 'react-native';
import { apiPost } from './api';

export interface AntiTheftCommand {
  id: string;
  commandType: 'locate' | 'ring' | 'lock' | 'wipe';
  metadata?: any;
}

// Internal state
let currentSound: Audio.Sound | null = null;
let notificationSubscription: Notifications.EventSubscription | null = null;
let ringTimeoutId: ReturnType<typeof setTimeout> | null = null;

function parseAntiTheftCommand(data: any): AntiTheftCommand {
  if (!data.commandId || typeof data.commandId !== 'string') {
    throw new Error('Invalid or missing commandId');
  }
  
  const validTypes = ['locate', 'ring', 'lock', 'wipe'] as const;
  if (!validTypes.includes(data.commandType)) {
    throw new Error(`Invalid commandType: ${data.commandType}`);
  }
  
  let metadata = {};
  if (typeof data.metadata === 'string') {
    try {
      metadata = JSON.parse(data.metadata);
    } catch (err) {
      console.error('[METADATA_PARSE_ERROR]', err);
      // Continue with empty metadata rather than crashing
    }
  } else if (data.metadata) {
    metadata = data.metadata;
  }
  
  return {
    id: data.commandId,
    commandType: data.commandType,
    metadata,
  };
}
async function initialize(): Promise<void> {
  try {
    await registerPushToken();

    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const data = notification.request.content.data;

        if (data?.type === 'anti_theft_command') {
          try {
            await handleCommand(parseAntiTheftCommand(data));
          } catch (err) {
            console.error('[COMMAND_PARSE_ERROR]', err);
          }

          return {
            shouldShowAlert: false,
            shouldPlaySound: false,
            shouldSetBadge: false,
            shouldShowBanner: false,
            shouldShowList: false,
          };
        }

        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        };
      },
    });

    notificationSubscription =
      Notifications.addNotificationResponseReceivedListener(
        async (response) => {
          const data = response.notification.request.content.data;

          if (data?.type === 'anti_theft_command') {
            try {
              await handleCommand(parseAntiTheftCommand(data));
            } catch (err) {
              console.error('[COMMAND_PARSE_ERROR]', err);
            }
          }
        }
      );

    console.log('[ANTI_THEFT_INITIALIZED]');
  } catch (err) {
    console.error('[ANTI_THEFT_INIT_ERROR]', err);
  }
}

function cleanup(): void {
  if (notificationSubscription) {
    notificationSubscription.remove();
    notificationSubscription = null;
  }
  if (currentSound) {
    currentSound.unloadAsync().catch(console.error);
    currentSound = null;
  }
}

async function registerPushToken(): Promise<void> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    const { accessToken } = await storage.getAuthTokens();
    
    if (!accessToken) {
      console.warn('[PUSH_TOKEN] No auth token found, skipping push token registration');
      return;
    }
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Push notification permission not granted');
      return;
    }

    const projectId = process.env.EXPO_PUBLIC_PROJECT_ID;
    if (!projectId) {
      console.error('EXPO_PUBLIC_PROJECT_ID not set');
      return;
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({ projectId })
    ).data;

    const deviceIdValue = await getDeviceId();
    
    // apiPost automatically adds Authorization header from interceptor
    await apiPost('/device/register', {
      deviceId: deviceIdValue,
      deviceName: Device.deviceName || 'Unknown Device',
      platform: Platform.OS,
      osVersion: String(Platform.Version),
       appVersion: Constants.expoConfig?.version || '1.0.0',
      pushToken: token,
    });

    console.log('[PUSH_TOKEN_REGISTERED]', token);

    await setItem(STORAGE_KEYS.PUSH_TOKEN, token);
  } catch (err) {
    console.error('[REGISTER_PUSH_TOKEN_ERROR]', err);
  }
}

async function handleCommand(command: AntiTheftCommand): Promise<void> {
  console.log('[ANTI_THEFT_COMMAND]', command);

  switch (command.commandType) {
    case 'locate':
      return handleLocate(command);
    case 'ring':
      return handleRing();
    case 'lock':
      return handleLock(command);
    case 'wipe':
      return handleWipe();
  }
}

async function handleLocate(command: AntiTheftCommand): Promise<void> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      console.error('Location permission denied');
      return;
    }

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High
    });

    const deviceIdValue = await getDeviceId();

    // apiPost automatically adds Authorization header from interceptor
    await apiPost('/device/location', {
      deviceId: deviceIdValue,
      commandId: command.id,
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy,
      timestamp: new Date(loc.timestamp).toISOString(),
    });

    console.log('[LOCATION_SENT]');
  } catch (err) {
    console.error('[LOCATE_ERROR]', err);
  }
}

async function handleRing(): Promise<void> {
  try {
    // Stop any existing sound and timeout first
    if (currentSound) {
      await stopRinging();
    }

    // Clear any existing timeout
    if (ringTimeoutId) {
      clearTimeout(ringTimeoutId);
      ringTimeoutId = null;
    }

    const { sound } = await Audio.Sound.createAsync(
      require('../assets/sounds/alarm.mp3'),
      { shouldPlay: true, isLooping: true, volume: 1.0 }
    );

    currentSound = sound;

    Alert.alert(
      'Device Ringing',
      'Your device is ringing via anti-theft protection',
      [{ text: 'Stop Ringing', onPress: stopRinging }],
      { cancelable: false }
    );

    // Set timeout to auto-stop ringing after 30 seconds
    ringTimeoutId = setTimeout(() => stopRinging(), 30000);
  } catch (err) {
    console.error('[RING_ERROR]', err);
  }
}
async function stopRinging(): Promise<void> {
  // Clear any existing timeout
  if (ringTimeoutId) {
    clearTimeout(ringTimeoutId);
    ringTimeoutId = null;
  }

  if (!currentSound) return;
  try {
    await currentSound.stopAsync();
    await currentSound.unloadAsync();
  } catch (err) {
    console.error('[STOP_RING_ERROR]', err);
  } finally {
    currentSound = null;
  }
}

async function handleLock(command: AntiTheftCommand): Promise<void> {
  try {
    const message =
      command.metadata?.lockMessage || 'This device has been locked remotely';
    const phoneNumber = command.metadata?.phoneNumber;

    await setItem(STORAGE_KEYS.DEVICE_LOCKED, 'true');
    await setItem(STORAGE_KEYS.LOCK_MESSAGE, message);

    if (phoneNumber) {
      await setItem(STORAGE_KEYS.LOCK_PHONE_NUMBER, phoneNumber);
    }

    Alert.alert(
      'Device Locked',
      message,
      phoneNumber
        ? [
            {
              text: 'Call Owner',
               onPress: () => {
                Linking.openURL(`tel:${phoneNumber}`).catch((err) =>
                  console.error('[CALL_OWNER_ERROR]', err)
                );
              },
            },
          ]
        : [],
      { cancelable: false }
    );

    console.log('[DEVICE_LOCKED]');
  } catch (err) {
    console.error('[LOCK_ERROR]', err);
  }
}

async function handleWipe(): Promise<void> {
  Alert.alert(
    "Device Wipe Requested",
    "This will delete all app data. This action cannot be undone.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Wipe Data",
        style: "destructive",
        onPress: async () => {
          try {
            // Clear app-level storage (SecureStore / AsyncStorage / etc.)
            await clear();

            if (Paths.document) {
              const quarantineDir = new Directory(
                `${Paths.document}/quarantine`
              );

              // ✅ Correct existence check
              const exists = quarantineDir.exists;

              if (exists) {
                await quarantineDir.delete();
              }
            }

            console.log("[DEVICE_WIPED]");

            Alert.alert("Data Wiped", "All app data has been removed.");
          } catch (err) {
            console.error("[WIPE_ERROR]", err);
            Alert.alert(
              "Wipe Failed",
              "An error occurred while wiping device data."
            );
          }
        },
      },
    ]
  );
}

async function isDeviceLocked() {
  return (await getItem(STORAGE_KEYS.DEVICE_LOCKED)) === 'true';
}
async function getLockMessage() {
  return (await getItem(STORAGE_KEYS.LOCK_MESSAGE)) || 'Device is locked';
}
async function getLockPhoneNumber() {
  return await getItem(STORAGE_KEYS.LOCK_PHONE_NUMBER);
}
async function unlockDevice() {
  await removeItem(STORAGE_KEYS.DEVICE_LOCKED);
  await removeItem(STORAGE_KEYS.LOCK_MESSAGE);
  await removeItem(STORAGE_KEYS.LOCK_PHONE_NUMBER);
  console.log('[DEVICE_UNLOCKED]');
}

async function reportLocation() {
  await handleLocate({
    id: `manual-${Date.now()}`,
    commandType: 'locate',
  });
}

export const antiTheftService = {
  initialize,
  cleanup,
  handleCommand,
  reportLocation,
  isDeviceLocked,
  getLockMessage,
  getLockPhoneNumber,
  unlockDevice,
};