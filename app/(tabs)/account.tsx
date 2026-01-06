// app/(tabs)/account.tsx - FIXED NAVIGATION
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

interface SettingRowProps {
  icon: string;
  label: string;
  onPress: () => void;
}
export default function AccountScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { subscription } = useSubscription();
  
  const loginRouter = () => {
    // Use replace instead of push to avoid navigation issues
    router.replace({
      pathname: '/(auth)/register',
      params: { skip: 'true', mode: 'register' }
    });
  }
  
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.innerContainer}>
          <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
          
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text style={styles.title}>Account</Text>
            </View>

            <View style={styles.userCard}>
              <View style={styles.avatar}>
                <LinearGradient colors={['#ffffff', '#d6d7d8']} style={styles.avatarGradient}>
                  <Text style={styles.avatarText}>👤</Text>
                </LinearGradient>
              </View>

              <View style={styles.userInfo}>
                {user && !user.isAnonymous ? (
                  <Text style={styles.userName}>{user.name || 'User'}</Text>
                ) : (
                  <TouchableOpacity 
                    accessibilityLabel="Sign in to your account"
                    accessibilityRole="button"
                    onPress={loginRouter}
                  >
                    <Text style={styles.userName}>Sign In</Text>
                  </TouchableOpacity>
                )}              </View>
              
              <TouchableOpacity 
                accessibilityLabel="Edit Account"
                accessibilityRole="button"
                style={styles.editButton} 
                onPress={() => 
                  Alert.alert('Edit Account', 'Account editing feature is coming soon.')
                }
              >
                <Text style={styles.editIcon}>✏️</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>SUBSCRIPTION</Text>

              <View style={styles.subscriptionCard}>
                <View style={styles.subscriptionInfo}>
                  <Text style={styles.subscriptionTier}>
                    {subscription?.tier === "premium" ? "✨ Premium" : "Free"}
                  </Text>
<Text style={styles.subscriptionStatus}>{subscription?.status ?? 'Unknown'}</Text>                </View>

                <TouchableOpacity 
                  accessibilityLabel="Manage Subscription"
                  accessibilityRole="button"
                  style={styles.manageButton} 
                  onPress={() => router.push('/paywall/premium')}
                >
                  <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.manageButtonGradient}>
                    <Text style={styles.manageButtonText}>Manage</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>MORE</Text>
              <SettingRow 
                icon="ℹ️" 
                label="About" 
                onPress={() => Alert.alert('About', 'JustSecurity App v1.0.0\n© 2025 Bold Security Inc.')} 
              />
              <SettingRow 
                icon="🔒" 
                label="Privacy Policy" 
                onPress={() => Alert.alert('Privacy Policy', 'Privacy policy content will be displayed here.')} 
              />
            </View>

            {user?.isAnonymous === false && (
              <TouchableOpacity 
                accessibilityLabel="Log Out"
                accessibilityRole="button"
                style={styles.logoutButton} 
                onPress={logout}
              >
                <Text style={styles.logoutButtonText}>Sign Out</Text>
              </TouchableOpacity>
            )}

            <View style={styles.bottomSpacer} />
          </ScrollView>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

interface SettingRowProps {
  icon: string;
  label: string;
  onPress: () => void;
}

export function SettingRow({ icon, label, onPress }: SettingRowProps) {
  return (
    <TouchableOpacity 
      accessibilityLabel={`Open ${label}`}
      accessibilityRole="button"
      style={styles.row} 
      onPress={onPress} 
      activeOpacity={0.85}
    >
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative' },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  scrollView: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30 },
  title: { fontSize: 32, fontWeight: '800', color: '#fff' },
  userCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 20, 
    backgroundColor: 'rgba(30, 41, 59, 0.8)', 
    borderRadius: 16, 
    marginHorizontal: 20, 
    marginBottom: 32, 
    borderWidth: 1, 
    borderColor: 'rgba(71, 85, 105, 0.3)' 
  },
  avatar: { width: 64, height: 64, borderRadius: 32, marginRight: 16, overflow: 'hidden' },
  avatarGradient: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 32 },
  userInfo: { flex: 1 },
  userName: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 4 },
  userEmail: { fontSize: 14, color: '#64748b' },
  editButton: { padding: 8 },
  editIcon: { fontSize: 20 },
  section: { marginBottom: 32, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: '#64748b', letterSpacing: 1.5, marginBottom: 16 },
  subscriptionCard: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: 'rgba(30, 41, 59, 0.8)', 
    padding: 20, 
    borderRadius: 16, 
    borderWidth: 1, 
    borderColor: 'rgba(71, 85, 105, 0.3)' 
  },
  subscriptionInfo: { flex: 1 },
  subscriptionTier: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 4 },
  subscriptionStatus: { fontSize: 14, color: '#64748b' },
  manageButton: { borderRadius: 10, overflow: 'hidden' },
  manageButtonGradient: { paddingVertical: 10, paddingHorizontal: 20 },
  manageButtonText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  row: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: 'rgba(30, 41, 59, 0.8)', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 8, 
    borderWidth: 1, 
    borderColor: 'rgba(71, 85, 105, 0.3)' 
  },
  icon: { fontSize: 20, marginRight: 12 },
  label: { flex: 1, fontSize: 16, color: '#fff', fontWeight: '600' },
  chevron: { fontSize: 20, color: '#64748b' },
  logoutButton: { 
    marginHorizontal: 20, 
    marginVertical: 20, 
    backgroundColor: '#ef4444', 
    paddingVertical: 16, 
    borderRadius: 12, 
    alignItems: 'center', 
    shadowColor: '#ef4444', 
    shadowOpacity: 0.4, 
    shadowRadius: 20, 
    shadowOffset: { width: 0, height: 8 } 
  },
  logoutButtonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  bottomSpacer: { height: 40 },
});