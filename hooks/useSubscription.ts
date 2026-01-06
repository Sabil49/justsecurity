// hooks/useSubscription.ts
import { apiGet } from "@/services/api";
import { storage } from "@/utils/storage";
import { useCallback, useEffect, useState } from "react";

interface Subscription {
  id: string;
  tier: "free" | "premium";
  status: "active" | "trial" | "expired" | "cancelled";
  trialEndsAt?: string;
  currentPeriodEnd?: string;
}


export function useSubscription() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSubscription = useCallback(async () => {
     try {
       const { accessToken } = await storage.getAuthTokens();
       

      if (!accessToken) {
        setLoading(false);
        return;
      }

       const response = await apiGet('/subscription/current', {
         headers: {
           Authorization: `Bearer ${accessToken}`,
         },
       });

       setSubscription(response.data.subscription);
     } catch (err) {
       console.error("[LOAD_SUB_ERROR]", err);
     } finally {
       setLoading(false);
     }
  }, []);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);
  const isPremium =
    subscription?.tier === "premium" && subscription?.status === "active";

  const isTrialActive =
    subscription?.status === "trial" &&
    subscription?.trialEndsAt &&
    new Date(subscription.trialEndsAt) > new Date();

  return { subscription, loading, isPremium, isTrialActive, refresh: loadSubscription };
}
