import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { database } from '../../database/database';
import { Item, Category } from '../../types';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Button from '../../components/Button';

export default function ItemsScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [available, setAvailable] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    const loadedItems = await database.getItems();
    const loadedCategories = await database.getCategories();
    setItems(loadedItems);
    setCategories(loadedCategories);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const openAddModal = () => {
    setEditingItem(null);
    setName('');
    setPrice('');
    setCategoryId(null);
    setAvailable(true);
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (item: Item) => {
    setEditingItem(item);
    setName(item.name);
    setPrice(String(item.price));
    setCategoryId(item.category_id);
    setAvailable(Boolean(item.available));
    setErrors({});
    setModalVisible(true);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!price.trim()) newErrors.price = 'Price is required';
    else if (isNaN(Number(price)) || Number(price) < 0) newErrors.price = 'Invalid price';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    try {
      if (editingItem) {
        await database.updateItem(editingItem.id, name.trim(), Number(price), categoryId, available ? 1 : 0);
      } else {
        await database.addItem(name.trim(), Number(price), categoryId, available ? 1 : 0);
      }
      setModalVisible(false);
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to save item.');
    }
  };

  const deleteItem = (item: Item) => {
    Alert.alert('Delete Item', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await database.deleteItem(item.id);
          loadData();
        },
      },
    ]);
  };

  const toggleAvailability = async (item: Item) => {
    await database.toggleItemAvailability(item.id, item.available ? 0 : 1);
    loadData();
  };

  const categoryOptions = [
    { label: 'Uncategorized', value: null },
    ...categories.map(c => ({ label: c.name, value: c.id })),
  ];

  const getCategoryName = (id: number | null) => {
    if (!id) return 'Uncategorized';
    const cat = categories.find(c => c.id === id);
    return cat ? cat.name : 'Uncategorized';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Items</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.navigate('/add-item')}>
          <Ionicons name="add" size={24} color="#1a1a2e" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="fast-food-outline"
            title="No Items Yet"
            subtitle="Add your first menu item"
            cta="Add Item"
            onCtaPress={() => router.navigate('/add-item')}
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemCategory}>{getCategoryName(item.category_id)}</Text>
              </View>
              <Switch
                value={Boolean(item.available)}
                onValueChange={() => toggleAvailability(item)}
                trackColor={{ false: '#3a3a5e', true: '#FFD700' }}
                thumbColor={item.available ? '#1a1a2e' : '#6a6a8e'}
              />
            </View>
            <View style={styles.itemFooter}>
              <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
              <View style={styles.itemActions}>
                <TouchableOpacity onPress={() => openEditModal(item)} style={styles.actionBtn}>
                  <Ionicons name="pencil" size={18} color="#FFD700" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteItem(item)} style={styles.actionBtn}>
                  <Ionicons name="trash" size={18} color="#ff4444" />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
      />

      <Modal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingItem ? 'Edit Item' : 'Add Item'}
      >
        <Input
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Item name"
          error={errors.name}
        />
        <Input
          label="Price"
          value={price}
          onChangeText={setPrice}
          placeholder="0.00"
          keyboardType="decimal-pad"
          error={errors.price}
        />
        <Select
          label="Category"
          value={categoryId}
          options={categoryOptions}
          onValueChange={setCategoryId}
          placeholder="Select category"
        />
        <Button title={editingItem ? 'Update' : 'Add'} onPress={save} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
  },
  addBtn: {
    backgroundColor: '#FFD700',
    borderRadius: 12,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    flexGrow: 1,
  },
  itemCard: {
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  itemCategory: {
    color: '#6a6a8e',
    fontSize: 13,
    marginTop: 2,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2a2a44',
  },
  itemPrice: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: '800',
  },
  itemActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    padding: 6,
  },
});
