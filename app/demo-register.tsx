import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { database } from '../database/database';
import Input from '../components/Input';
import Button from '../components/Button';

export default function DemoRegisterScreen() {
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const startDemo = async () => {
    const newErrors: Record<string, string> = {};
    if (!shopName.trim()) newErrors.shopName = 'Shop name is required';
    if (!phone.trim()) newErrors.phone = 'Phone number is required';
    else if (!/^\d{10}$/.test(phone.trim())) newErrors.phone = 'Phone number must be exactly 10 digits';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      const info = await database.getRestaurantInfo();
      const now = new Date();
      await database.saveRestaurantInfo({
        restaurant_name: info.restaurant_name,
        address: info.address,
        phone: phone.trim(),
        receipt_footer: info.receipt_footer,
        contact_us: info.contact_us,
        email_us: info.email_us,
        whatsapp: info.whatsapp,
        website: info.website,
        license_status: '',
        license_shop_name: shopName.trim(),
        client_id: '',
        demo_started_at: now.toISOString(),
      });

      const expires = new Date(now);
      expires.setDate(expires.getDate() + 5);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const dateStr = `${months[expires.getMonth()]} ${expires.getDate()}, ${expires.getFullYear()}`;

      Alert.alert(
        'Demo Activated',
        `Welcome! Your demo expires on ${dateStr}`,
        [{ text: 'OK', onPress: () => router.replace('/(tabs)/sales') }]
      );
    } catch {
      Alert.alert('Error', 'Failed to start demo.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.content}>
        <View style={styles.logoArea}>
          <Ionicons name="restaurant" size={56} color="#FFD700" />
          <Text style={styles.appName}>Start Free Trial</Text>
          <Text style={styles.tagline}>Try MeloneLite free for 5 days</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Shop Name"
            value={shopName}
            onChangeText={setShopName}
            placeholder="Enter your shop name"
            error={errors.shopName}
          />
          <Input
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            placeholder="Enter your phone number"
            keyboardType="phone-pad"
            error={errors.phone}
          />

          <Button title="Start 5 Day Demo" onPress={startDemo} />

          <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={18} color="#FFD700" />
            <Text style={styles.backText}>Back to License</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: 40,
  },
  appName: {
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 16,
  },
  tagline: {
    color: '#323252',
    fontSize: 14,
    marginTop: 4,
  },
  form: {
    gap: 8,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    marginTop: 8,
  },
  backText: {
    color: '#FFD700',
    fontSize: 15,
    fontWeight: '600',
  },
});
