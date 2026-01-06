import { ScanResult } from "@/services/ScanService";

// types/navigation.ts
export type RootStackParamList = {
  ScanCentre: undefined;
  ScanProgress: { scanType: "smart" | "deep" | "file" | "network" };
  DeepScan: undefined;
  FileScan: undefined;
  NetworkInspector: undefined;
  ScanHelp: undefined;
  Subscription: undefined;
  ScanResults: { results: ScanResult[]; scanType: "smart" | "deep" | "file" | "network" };
};
