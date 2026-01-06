// app/webshield/policies.tsx - COMPLETE FIXED VERSION
import { usePolicyManager } from '@/hooks/webshield/usePolicyManager';
import { PolicyItem } from '@/types/webshieldtypes';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

type TabType = 'allow' | 'block';

export default function PoliciesScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('allow');
  const { policies, removeDomain, addToAllowlist, addToBlocklist } = usePolicyManager();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [editingItem, setEditingItem] = useState<PolicyItem | null>(null);
  const [editUrl, setEditUrl] = useState('');

  const currentList = activeTab === 'allow' ? policies.allowlist : policies.blocklist;

  const handleAddUrl = async () => {
    if (!newUrl.trim()) {
      Alert.alert('Error', 'Please enter a valid URL');
      return;
    }

    try {
      if (activeTab === 'allow') {
        await addToAllowlist(newUrl);
      } else {
        await addToBlocklist(newUrl);
      }
      setNewUrl('');
      setShowAddModal(false);
      Alert.alert('Success', 'Website added successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to add website');
    }
  };

  const handleEdit = (item: PolicyItem) => {
    setEditingItem(item);
    setEditUrl(item.domain);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editUrl.trim() || !editingItem) return;

    // Skip if URL hasn't changed
    if (editUrl.trim() === editingItem.domain) {
      setShowEditModal(false);
      setEditingItem(null);
      setEditUrl('');
      return;
    }

    try {
      // Remove old domain first to avoid duplicates
      await removeDomain(editingItem.domain);
      
      if (editingItem.type === 'allow') {
        await addToAllowlist(editUrl);
      } else {
        await addToBlocklist(editUrl);
      }
      
      setShowEditModal(false);
      setEditingItem(null);
      setEditUrl('');
      Alert.alert('Success', 'Website updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update website');
    }
  };
  const handleRemove = (item: PolicyItem) => {
    Alert.alert(
      'Remove Website',
      `Remove ${item.domain} from the ${item.type === 'allow' ? 'allowed' : 'blocked'} list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeDomain(item.domain);
              Alert.alert('Success', 'Website removed successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to remove website');
            }
          },
        },
      ]
    );
  };

  const handleMove = async (item: PolicyItem) => {
    const targetList = item.type === 'allow' ? 'block' : 'allow';
    Alert.alert(
      'Move Website',
      `Move ${item.domain} to ${targetList === 'allow' ? 'allowed' : 'blocked'} list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Move',
          onPress: async () => {
            try {
              // Remove from source first to avoid duplicates
              await removeDomain(item.domain);
              
              if (targetList === 'allow') {
                await addToAllowlist(item.domain);
              } else {
                await addToBlocklist(item.domain);
              }
              Alert.alert('Success', 'Website moved successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to move website');
            }
          },
        },
      ]
    );
  };
  const renderItem = ({ item }: { item: PolicyItem }) => {
    const date = new Date(item.addedAt).toLocaleDateString();

    return (
      <View style={styles.listItem}>
        <View style={styles.itemLeft}>
          <View style={[styles.itemIconBox, { backgroundColor: item.type === 'allow' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' }]}>
            <Text style={styles.itemIcon}>{item.type === 'allow' ? '✓' : '✕'}</Text>
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.domain}>{item.domain}</Text>
            <Text style={styles.date}>Added {date}</Text>
          </View>
        </View>
        <View style={styles.itemActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleEdit(item)}
          >
            <Text style={styles.actionIcon}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleMove(item)}
          >
            <Text style={styles.actionIcon}>↔️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleRemove(item)}
          >
            <Text style={styles.actionIcon}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.empty}>
      <View style={styles.emptyIconBox}>
        <Text style={styles.emptyIcon}>📝</Text>
      </View>
      <Text style={styles.emptyTitle}>No websites yet</Text>
      <Text style={styles.emptyText}>
        {activeTab === 'allow'
          ? 'Add trusted websites to your safelist'
          : 'Add unwanted websites to your blocklist'}
      </Text>
    </View>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.innerContainer}>
          <LinearGradient
            colors={['#1e293b', '#0f172a']}
            style={styles.backgroundGradient}
          />

          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <View style={styles.backButtonCircle}>
                <Text style={styles.backArrow}>←</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Manage Websites</Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'allow' && styles.tabActive]}
              onPress={() => setActiveTab('allow')}
            >
              <LinearGradient
                colors={activeTab === 'allow' ? ['#10b981', '#059669'] : ['transparent', 'transparent']}
                style={styles.tabGradient}
              >
                <Text style={[styles.tabText, activeTab === 'allow' && styles.tabTextActive]}>
                  ALLOWED ({policies.allowlist.length})
                </Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <View style={styles.tabSpacer} />
            
            <TouchableOpacity
              style={[styles.tab, activeTab === 'block' && styles.tabActive]}
              onPress={() => setActiveTab('block')}
            >
              <LinearGradient
                colors={activeTab === 'block' ? ['#ef4444', '#dc2626'] : ['transparent', 'transparent']}
                style={styles.tabGradient}
              >
                <Text style={[styles.tabText, activeTab === 'block' && styles.tabTextActive]}>
                  BLOCKED ({policies.blocklist.length})
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <FlatList
            data={currentList}
            renderItem={renderItem}
            keyExtractor={(item) => item.domain}
            ListEmptyComponent={renderEmpty}
            style={styles.list}
            contentContainerStyle={currentList.length === 0 ? styles.listEmpty : styles.listContent}
          />

          <TouchableOpacity
            style={styles.fab}
            onPress={() => setShowAddModal(true)}
          >
            <LinearGradient
              colors={activeTab === 'allow' ? ['#10b981', '#059669'] : ['#ef4444', '#dc2626']}
              style={styles.fabGradient}
            >
              <Text style={styles.fabIcon}>+</Text>
            </LinearGradient>
          </TouchableOpacity>

          <Modal
            visible={showAddModal}
            transparent
            animationType="fade"
            onRequestClose={() => setShowAddModal(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <LinearGradient
                  colors={['#1e293b', '#334155']}
                  style={styles.modalGradient}
                >
                  <Text style={styles.modalTitle}>Add Website</Text>
                  <Text style={styles.modalSubtitle}>
                    {activeTab === 'allow' ? 'Add to allowed list' : 'Add to blocked list'}
                  </Text>
                  
                  <TextInput
                    style={styles.modalInput}
                    value={newUrl}
                    onChangeText={setNewUrl}
                    placeholder="Enter URL (e.g., example.com)"
                    placeholderTextColor="#64748b"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  />

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.modalButton}
                      onPress={() => {
                        setShowAddModal(false);
                        setNewUrl('');
                      }}
                    >
                      <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                    </TouchableOpacity>
                    
                    <View style={styles.modalActionSpacer} />
                    
                    <TouchableOpacity
                      style={styles.modalButton}
                      onPress={handleAddUrl}
                    >
                      <LinearGradient
                        colors={activeTab === 'allow' ? ['#10b981', '#059669'] : ['#ef4444', '#dc2626']}
                        style={styles.modalButtonGradient}
                      >
                        <Text style={styles.modalButtonTextConfirm}>Add</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </View>
            </View>
          </Modal>

          <Modal
            visible={showEditModal}
            transparent
            animationType="fade"
            onRequestClose={() => setShowEditModal(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <LinearGradient
                  colors={['#1e293b', '#334155']}
                  style={styles.modalGradient}
                >
                  <Text style={styles.modalTitle}>Edit Website</Text>
                  <Text style={styles.modalSubtitle}>Update the URL</Text>
                  
                  <TextInput
                    style={styles.modalInput}
                    value={editUrl}
                    onChangeText={setEditUrl}
                    placeholder="Enter URL"
                    placeholderTextColor="#64748b"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  />

                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.modalButton}
                      onPress={() => {
                        setShowEditModal(false);
                        setEditingItem(null);
                        setEditUrl('');
                      }}
                    >
                      <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                    </TouchableOpacity>
                    
                    <View style={styles.modalActionSpacer} />
                    
                    <TouchableOpacity
                      style={styles.modalButton}
                      onPress={handleSaveEdit}
                    >
                      <LinearGradient
                        colors={['#3b82f6', '#2563eb']}
                        style={styles.modalButtonGradient}
                      >
                        <Text style={styles.modalButtonTextConfirm}>Save</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </LinearGradient>
              </View>
            </View>
          </Modal>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
container: { flex: 1},
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20   },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },

  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  
 backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },

  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: { width: 44 },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  tab: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tabSpacer: { width: 12 },
  tabActive: {
    transform: [{ scale: 1.02 }],
  },
  tabGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
  },
  tabTextActive: {
    color: '#fff',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  listEmpty: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemIcon: {
    fontSize: 18,
    fontWeight: '800',
  },
  itemContent: {
    flex: 1,
  },
  domain: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    color: '#64748b',
  },
  itemActions: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
    marginLeft: 8,
  },
  actionIcon: {
    fontSize: 16,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyIconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 30,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  fabGradient: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    fontSize: 32,
    color: 'white',
    fontWeight: '300',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalGradient: {
    padding: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 24,
  },
  modalInput: {
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    fontSize: 15,
    color: '#fff',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.5)',
  },
  modalActions: {
    flexDirection: 'row',
  },
  modalActionSpacer: { width: 12 },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalButtonTextCancel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#94a3b8',
    paddingVertical: 14,
    textAlign: 'center',
  },
  modalButtonTextConfirm: {
    fontSize: 15,
    fontWeight: '700',
    color: 'white',
  },
});