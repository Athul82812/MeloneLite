import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { database } from '../../database/database';
import { Category } from '../../types';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import Button from '../../components/Button';

const COLOR_PRESETS = [
  '#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE',
  '#85C1E9', '#F0B27A', '#82E0AA', '#F1948A', '#85929E',
];

export default function CategoriesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#FFD700');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    const loaded = await database.getCategories();
    setCategories(loaded);
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const openAdd = () => {
    setEditing(null);
    setName('');
    setColor('#FFD700');
    setErrors({});
    setModalVisible(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setColor(cat.color);
    setErrors({});
    setModalVisible(true);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    try {
      if (editing) {
        await database.updateCategory(editing.id, name.trim(), color);
      } else {
        await database.addCategory(name.trim(), color);
      }
      setModalVisible(false);
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save category');
    }
  };

  const deleteCategory = (cat: Category) => {
    Alert.alert(
      'Delete Category',
      `Delete "${cat.name}"? Items in this category will become uncategorized.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await database.deleteCategory(cat.id);
            loadData();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Categories</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Ionicons name="add" size={24} color="#1a1a2e" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={categories}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="folder-open-outline"
            title="No Categories Yet"
            subtitle="Create categories to organize your menu"
            cta="Add Category"
            onCtaPress={openAdd}
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.catCard}>
            <View style={styles.catLeft}>
              <View style={[styles.colorDot, { backgroundColor: item.color }]} />
              <View>
                <Text style={styles.catName}>{item.name}</Text>
                <Text style={styles.catDate}>
                  Created {new Date(item.created_at).toLocaleDateString()}
                </Text>
              </View>
            </View>
            <View style={styles.catActions}>
              <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                <Ionicons name="pencil" size={18} color="#FFD700" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteCategory(item)} style={styles.actionBtn}>
                <Ionicons name="trash" size={18} color="#ff4444" />
              </TouchableOpacity>
            </View>
          </Card>
        )}
      />

      <Modal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editing ? 'Edit Category' : 'Add Category'}
      >
        <Input
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Category name"
          error={errors.name}
        />
        <View style={styles.colorSection}>
          <Text style={styles.colorLabel}>Color</Text>
          <View style={styles.colorGrid}>
            {COLOR_PRESETS.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.colorSwatch, { backgroundColor: c }, color === c && styles.colorSelected]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>
        </View>
        <Button title={editing ? 'Update' : 'Add'} onPress={save} />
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
  catCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  catName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  catDate: {
    color: '#6a6a8e',
    fontSize: 12,
    marginTop: 2,
  },
  catActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    padding: 6,
  },
  colorSection: {
    marginBottom: 20,
  },
  colorLabel: {
    color: '#a0a0c0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorSwatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSelected: {
    borderColor: '#ffffff',
    transform: [{ scale: 1.15 }],
  },
});
