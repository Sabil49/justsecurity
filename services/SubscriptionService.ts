// services/SubscriptionService.ts
import { Platform } from "react-native";
import * as IAP from "react-native-iap";
import { apiPost } from "./api";

class SubscriptionService {
  private readonly PRODUCTS = {
    ios: ["com.antivirus.premium.monthly", "com.antivirus.premium.yearly"],
    android: ["premium_monthly", "premium_yearly"],
  };

  async initialize(): Promise<boolean> {
    try {
      await IAP.initConnection();
      console.log("[IAP] Connection established");
      return true;
    } catch (error) {
      console.error("[IAP_INIT_ERROR]", error);
      return false;
    }
  }

  // ✅ v12 uses fetchProducts()
  async getProducts() {
    try {
      const productIds =
        Platform.OS === "ios"
          ? this.PRODUCTS.ios
          : this.PRODUCTS.android;

      const products = await IAP.fetchProducts({ skus: productIds });

      return products;
    } catch (error) {
      console.error("[GET_PRODUCTS_ERROR]", error);
      return [];
    }
  }

  // ✅ v14 uses requestPurchase with platform-specific request
  async purchase(productId: string) {
    try {
      const purchase = await IAP.requestPurchase({
        type: 'subs',
        request: {
          ios: { sku: productId },
          android: { skus: [productId] },
        },
      });

      console.log("[PURCHASE RESULT]", purchase);

      if (!purchase) throw new Error("Purchase failed");

      // Handle both single purchase and array of purchases
      const purchaseItem = Array.isArray(purchase) ? purchase[0] : purchase;

      const receipt = Platform.OS === 'ios'
        ? (purchaseItem as any).transactionReceipt || (purchaseItem as any).receiptData
        : purchaseItem.purchaseToken; // Android uses purchaseToken

      if (!receipt || typeof receipt !== 'string' || receipt.trim() === '') {
        throw new Error(`Missing or invalid receipt data for ${Platform.OS}`);
      }

      const verify = await apiPost('/payment/verify', {
        platform: Platform.OS,
        productId,
        receiptData: receipt,
      });

      if (!verify.data.success) {
        throw new Error("Payment verification failed");
      }
      // CRITICAL: Acknowledge the purchase to prevent refunds/duplicate charges
      try {
        await IAP.finishTransaction({
          purchase: purchaseItem,
          isConsumable: false,  // subscriptions are non-consumable
        });
      } catch (finishError) {
        console.error("[FINISH_TRANSACTION_ERROR]", finishError);
        // Log but don't throw - verification succeeded, acknowledge failure is recoverable
      }

      return {
        productId,
        transactionId: (purchaseItem as any).transactionId,
        receipt,
        signature: (purchaseItem as any).signatureAndroid ?? "",
      };
    } catch (error) {
      console.error("[PURCHASE_ERROR]", error);
      throw error;
    }
  }

  async restorePurchases() {
    try {
      const purchases = await IAP.getAvailablePurchases();

      return purchases;
    } catch (error) {
      console.error("[RESTORE_PURCHASES_ERROR]", error);
      return [];
    }
  }

  async verifySubscription(productId: string): Promise<boolean> {
    try {
      const purchases = await IAP.getAvailablePurchases();
      const hasActiveSubscription = purchases.some(purchase => 
        purchase.productId === productId && 
        (purchase as any).isActive !== false // Check if active
      );
      return hasActiveSubscription;
    } catch (error) {
      console.error("[VERIFY_SUBSCRIPTION_ERROR]", error);
      return false;
    }
  }
}

export const subscriptionService = new SubscriptionService();
