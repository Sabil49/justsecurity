// providers/IAPProvider.tsx
import { subscriptionService } from "@/services/SubscriptionService";
import React, { useEffect } from "react";
import * as IAP from "react-native-iap";

export function IAPProvider({ children }: { children: React.ReactNode }) {
 useEffect(() => {
   let isMounted = true;

    const init = async () => {
     try {
       await subscriptionService.initialize();
     } catch (error) {
       console.error('Failed to initialize IAP:', error);
       // Optionally notify user or trigger error recovery
     }
    };


   if (isMounted) {
     init();
   }

    return () => {
     isMounted = false;
      IAP.endConnection();
    };
  }, []);

  return <>{children}</>;
}
