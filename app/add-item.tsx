import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { database } from '../database/database';
import { Category } from '../types';
import Input from '../components/Input';
import Select from '../components/Select';
import Button from '../components/Button';

export default function AddItemScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [itemCode, setItemCode] = useState('');
  const [name, setName] = useState('');
  const [rate, setRate] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useState(() => {
    database.getCategories().then(setCategories);
  });

  const categoryOptions = [
    { label: 'Uncategorized', value: null },
    ...categories.map(c => ({ label: c.name, value: c.id })),
  ];

  const pickPhoto = () => {
    Alert.alert('Add Photo', 'Choose a source', [
      {
        text: 'Camera',
        onPress: async () => {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission denied', 'Camera permission is required.');
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          });
          if (!result.canceled && result.assets[0]) {
            setPhoto(result.assets[0].uri);
          }
        },
      },
      {
        text: 'Gallery',
        onPress: async () => {
          const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Permission denied', 'Gallery permission is required.');
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          });
          if (!result.canceled && result.assets[0]) {
            setPhoto(result.assets[0].uri);
          }
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!itemCode.trim()) newErrors.itemCode = 'Item code is required';
    if (!name.trim()) newErrors.name = 'Item name is required';
    if (!rate.trim()) newErrors.rate = 'Rate is required';
    else if (isNaN(Number(rate)) || Number(rate) < 0) newErrors.rate = 'Invalid rate';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    try {
      await database.addItem(name.trim(), Number(rate), categoryId, 1, itemCode.trim(), photo);
      Alert.alert('Success', 'Item added successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to add item.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.title}>Add Item</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.photoArea} onPress={pickPhoto} activeOpacity={0.7}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.photoImage} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="camera" size={40} color="#ffffff" style={{ opacity: 0.8 }} />
            </View>
          )}
          <Text style={styles.photoText}>Tap to add photo</Text>
        </TouchableOpacity>

        <Input
          label="Item Code"
          value={itemCode}
          onChangeText={setItemCode}
          placeholder="Enter item code"
          error={errors.itemCode}
        />

        <Input
          label="Item Name"
          value={name}
          onChangeText={setName}
          placeholder="Enter item name"
          error={errors.name}
        />

        <Input
          label="Rate"
          value={rate}
          onChangeText={setRate}
          placeholder="0.00"
          keyboardType="decimal-pad"
          error={errors.rate}
        />

        <Select
          label="Category"
          value={categoryId}
          options={categoryOptions}
          onValueChange={setCategoryId}
          placeholder="Select category"
        />

        <View style={styles.buttonRow}>
          <Button title="Cancel" onPress={() => router.back()} variant="secondary" style={styles.cancelBtn} />
          <Button title="Save Item" onPress={save} style={styles.saveBtn} />
        </View>
      </ScrollView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  photoArea: {
    alignItems: 'center',
    marginBottom: 32,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#2a2a3e',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#3a3a5e',
    borderStyle: 'dashed',
  },
  photoImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 12,
  },
  photoText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
  },
  saveBtn: {
    flex: 2,
  },
});
