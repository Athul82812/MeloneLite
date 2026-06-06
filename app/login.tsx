import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { database } from '../database/database';
import Button from '../components/Button';

export default function LoginScreen() {
  const [licenseKey, setLicenseKey] = useState('');
  const [loading, setLoading] = useState(false);

  const isValidKey = (key: string) => {
    if (!/^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(key)) return false;
    const [g1, g2, g3, g4] = key.split('-');
    const sum = (g1 + g2 + g3).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const checksum = String.fromCharCode(65 + (sum % 26));
    return checksum === g4[0];
  };

  const activate = async () => {
    const key = licenseKey.trim().toUpperCase();
    if (!key) {
      Alert.alert('Error', 'Please enter a license key.');
      return;
    }

    if (!isValidKey(key)) {
      Alert.alert('Invalid License Key', 'The license key you entered is not valid.');
      return;
    }

    setLoading(true);
    try {
      const info = await database.getRestaurantInfo();
      await database.saveRestaurantInfo({
        restaurant_name: info.restaurant_name,
        address: info.address,
        phone: info.phone,
        receipt_footer: info.receipt_footer,
        contact_us: info.contact_us,
        email_us: info.email_us,
        whatsapp: info.whatsapp,
        website: info.website,
        license_status: 'Active',
        license_shop_name: info.license_shop_name,
        client_id: key,
      });
      Alert.alert('Success', 'License activated successfully!', [
        { text: 'OK', onPress: () => router.replace('/(tabs)/sales') },
      ]);
    } catch {
      Alert.alert('Error', 'Failed to activate license.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.content}>
        <View style={styles.logoArea}>
          <Ionicons name="restaurant" size={64} color="#FFD700" />
          <Text style={styles.appName}>MeloneLite</Text>
          <Text style={styles.tagline}>Restaurant POS System</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>License Key</Text>
          <TextInput
            style={styles.input}
            value={licenseKey}
            onChangeText={setLicenseKey}
            placeholder="Enter your license key"
            placeholderTextColor="#bebec9"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Button
            title={loading ? 'Activating...' : 'Activate License'}
            onPress={activate}
            disabled={loading}
          />

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button title="Try Demo for 5 Days" onPress={() => router.navigate('/demo-register')} variant="secondary" />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#343471',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: 48,
  },
  appName: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 16,
  },
  tagline: {
    color: '#ababeb',
    fontSize: 16,
    marginTop: 4,
  },
  form: {
    gap: 16,
  },
  label: {
    color: '#a0a0c0',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#2a2a3e',
    borderRadius: 12,
    padding: 16,
    color: '#ffffff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#3a3a5e',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#3a3a5e',
  },
  dividerText: {
    color: '#d4d4e0',
    fontSize: 13,
    fontWeight: '600',
  },
});
