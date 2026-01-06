// app/paywall/premium.tsx - BOLD SECURITY THEME
import { subscriptionService } from '@/services/SubscriptionService';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Product = {
  productId: string;
  title: string;
  description: string;
  price: string;
  period: 'monthly' | 'yearly';
};

const FEATURES = [
  { icon: '🛡️', title: 'Breach Monitor', desc: 'Get alerted on data breaches' },
  { icon: '🔍', title: 'Auto Scan', desc: 'Real-time malware detection' }, 
  { icon: '🌐', title: 'Safe Browsing', desc: 'Block malicious websites' },
  { icon: '⚙️', title: 'Network Inspect', desc: 'Monitor network threats' },
];

export default function PremiumPaywallScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const initSuccess = await subscriptionService.initialize();
      if (!initSuccess) {
        throw new Error('IAP initialization failed');
      }
      const iapProducts = await subscriptionService.getProducts();
      if (!iapProducts || iapProducts.length === 0) {
        throw new Error("No products available");
      }
      const mapped: Product[] = iapProducts.map((p) => ({
        productId: p.id,
        title: p.title,
        description: p.description,
        price: p.price ? String(p.price) : '$0.00',
        period: p.id.includes('yearly') ? 'yearly' : 'monthly',
      }));
      setProducts(mapped);
      const yearly = mapped.find(p => p.period === 'yearly');
      if (yearly) setSelectedProduct(yearly.productId);
    } catch (error) {
      console.error('[LOAD_PRODUCTS_ERROR]', error);
      Alert.alert('Error', 'Failed to load subscription options');
    } finally {
      setLoading(false);
    }
  };

  const verifySubscriptionAfterPurchase = async (productId: string): Promise<boolean> => {
    try {
      // Wait a moment for IAP to process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const isVerified = await subscriptionService.verifySubscription(productId);
      return isVerified;
    } catch (error) {
      console.error('[VERIFY_AFTER_PURCHASE_ERROR]', error);
      return false;
    }
  };

  const handlePurchase = async () => {
    if (!selectedProduct) return;

    setPurchasing(true);
    try {
      await subscriptionService.purchase(selectedProduct);
      
      // Verify subscription status after purchase
      const isVerified = await verifySubscriptionAfterPurchase(selectedProduct);
      
      if (isVerified) {
        Alert.alert(
          'Success!',
          'Your subscription is now active',
          [{ text: 'OK', onPress: () => router.push('/(tabs)') }]
        );
      } else {
        Alert.alert('Verification Pending', 'Your purchase is being processed. Please check back in a few minutes or contact support.');
      }
    } catch (error) {
      console.error('[PURCHASE_ERROR]', error);
      Alert.alert('Purchase Failed', 'Please try again later');
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    try {
      const purchases = await subscriptionService.restorePurchases();
      if (purchases.length > 0) {
        Alert.alert('Success', 'Your purchases have been restored', [
          { text: 'OK', onPress: () => router.push('/(tabs)') }
        ]);
      } else {
        Alert.alert('No Purchases', 'No previous purchases found');
      }
    } catch (error) {
      console.error('[RESTORE_ERROR]', error);
      Alert.alert('Error', 'Failed to restore purchases');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
    <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.replace('/(tabs)')}>
            <View style={styles.closeButtonCircle}>
              <Text style={styles.closeText}>✕</Text>
            </View>
          </TouchableOpacity>
          
          <View style={styles.badge}>
            <LinearGradient colors={['#fbbf24', '#f59e0b']} style={styles.badgeGradient}>
              <Text style={styles.badgeText}>⭐ PREMIUM</Text>
            </LinearGradient>
          </View>
          
          <Text style={styles.headerTitle}>Unlock Full Protection</Text>
          <Text style={styles.headerSubtitle}>Stay safe with advanced security features</Text>
        </View>

        <View style={styles.featuresContainer}>
          {FEATURES.map((feature, index) => (
            <View key={index} style={styles.featureCard}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDesc}>{feature.desc}</Text>
              </View>
              <Text style={styles.checkmark}>✓</Text>
            </View>
          ))}
        </View>

        <View style={styles.pricingContainer}>
          <Text style={styles.pricingTitle}>Choose Your Plan</Text>
          {products.map((product) => (
            <TouchableOpacity
              key={product.productId}
              style={[styles.productCard, selectedProduct === product.productId && styles.productCardSelected, product.period === 'yearly' && styles.productCardHighlighted]}
              onPress={() => setSelectedProduct(product.productId)}
              activeOpacity={0.85}
            >
              {product.period === 'yearly' && (
                <View style={styles.bestValue}>
                  <Text style={styles.bestValueText}>BEST VALUE</Text>
                </View>
              )}
              <View style={styles.productHeader}>
                <Text style={styles.productPeriod}>{product.period === 'yearly' ? 'Yearly' : 'Monthly'}</Text>
                <Text style={styles.productPrice}>{product.price}</Text>
              </View>
              {product.period === 'yearly' && <Text style={styles.savings}>Save 40%</Text>}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.guaranteeContainer}>
          <Text style={styles.guaranteeIcon}>💰</Text>
          <Text style={styles.guaranteeText}>30-Day Money-Back Guarantee</Text>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity style={[styles.purchaseButton, purchasing && styles.purchaseButtonDisabled]} onPress={handlePurchase} disabled={purchasing || !selectedProduct}>
            <LinearGradient colors={['#10b981', '#059669']} style={styles.purchaseButtonGradient}>
              {purchasing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.purchaseButtonText}>Start Premium</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.restoreButton} onPress={handleRestore}>
            <Text style={styles.restoreButtonText}>Restore Purchases</Text>
          </TouchableOpacity>

          <View style={styles.termsContainer}>
            <Text style={styles.termsText}>
              By continuing, you agree to our{' '}
              <Text 
                style={styles.termsLink} 
                onPress={() => Linking.openURL('https://yourapp.com/terms')}
              >
                Terms of Service
              </Text>
              {' '}and{' '}
              <Text 
                style={styles.termsLink}
                onPress={() => Linking.openURL('https://yourapp.com/privacy')}
              >
                Privacy Policy
              </Text>
            </Text>
          </View>        </View>
      </ScrollView>
    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  scrollView: { flex: 1},
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  header: { alignItems: 'center', paddingBottom: 10, position: 'relative' },
  closeButton: { position: 'absolute', top: 0, right: 20 },
  closeButtonCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 20, color: '#fff', fontWeight: '700' },
  badge: { borderRadius: 20, overflow: 'hidden', marginBottom: 16 },
  badgeGradient: { paddingHorizontal: 20, paddingVertical: 8 },
  badgeText: { fontSize: 14, fontWeight: '800', color: '#000', letterSpacing: 0.5 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 2, textAlign: 'center' },
  headerSubtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },
  featuresContainer: { paddingHorizontal: 20, paddingBottom: 20, },
  featureCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, marginBottom: 12, },
  featureIcon: { fontSize: 32, marginRight: 16 },
  featureContent: { flex: 1 },
  featureTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  featureDesc: { fontSize: 13, color: '#94a3b8' },
  checkmark: { fontSize: 24, color: '#10b981' },
  pricingContainer: { paddingHorizontal: 20, paddingBottom: 20 },
  pricingTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 16, textAlign: 'center' },
  productCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 20, marginBottom: 12, borderWidth: 2, borderColor: 'transparent' },
  productCardSelected: { borderColor: '#10b981' },
  productCardHighlighted: { backgroundColor: 'rgba(16, 185, 129, 0.1)' },
  bestValue: { position: 'absolute', top: -10, right: 20, backgroundColor: '#ef4444', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  bestValueText: { fontSize: 10, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  productHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPeriod: { fontSize: 18, fontWeight: '700', color: '#fff' },
  productPrice: { fontSize: 24, fontWeight: '800', color: '#fff' },
  savings: { fontSize: 14, color: '#10b981', marginTop: 4, fontWeight: '700' },
  guaranteeContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  guaranteeIcon: { fontSize: 24, marginRight: 8 },
  guaranteeText: { fontSize: 14, color: '#94a3b8' },
  actionsContainer: { paddingHorizontal: 20, paddingBottom: 40},
  purchaseButton: { borderRadius: 12, overflow: 'hidden', marginBottom: 16, shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  purchaseButtonGradient: { paddingVertical: 18, alignItems: 'center' },
  purchaseButtonDisabled: { opacity: 0.6 },
  purchaseButtonText: { fontSize: 18, fontWeight: '800', color: '#fff' },
  restoreButton: { paddingVertical: 12, alignItems: 'center' },
  restoreButtonText: { fontSize: 14, color: '#3b82f6', fontWeight: '700' },
  termsText: { fontSize: 11, color: '#475569', textAlign: 'center', marginTop: 20, lineHeight: 16 },
  termsLink: { textDecorationLine: 'underline', color: '#3b82f6' },
  termsContainer: { paddingHorizontal: 30, marginTop: 10 },
});