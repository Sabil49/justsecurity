declare module 'expo-network' {
  export type NetworkStateType = 'UNKNOWN' | 'WIFI' | 'CELLULAR' | 'NONE';

  export interface NetworkState {
    isConnected: boolean;
    isInternetReachable: boolean | null;
    type: NetworkStateType;
    details: any | null;
  }

  export function getNetworkStateAsync(): Promise<NetworkState>;
  export function getIpAddressAsync(): Promise<string>;
  export function getMacAddressAsync(): Promise<string>;
  export function isAirplaneModeEnabledAsync(): Promise<boolean>;
}
