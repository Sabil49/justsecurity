// modules/AppManagerModule.ts
import { NativeModules } from "react-native";
const { AppManagerModule } = NativeModules;

if (!AppManagerModule) {
  throw new Error(
    "AppManagerModule native module is not available. Ensure it is properly linked."
  );
}
export interface NativeAppDetails {
    appName: string;
    packageName: string;
}

async function getAppDetails(packageName: string): Promise<NativeAppDetails> {
    if (!packageName || typeof packageName !== 'string') {
        throw new Error('packageName must be a non-empty string');
    }
    
        try {
            return await AppManagerModule.getAppDetails(packageName);
        } catch (error) {
            const message = `Failed to get app details for package "${packageName}"`;
            if (error instanceof Error) {
                error.message = `${message}: ${error.message}`;
                throw error;
            }
            throw new Error(`${message}: ${String(error)}`);
        }
    }

export default {
    getAppDetails
};
 
