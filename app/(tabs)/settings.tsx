import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { database } from '../../database/database';
import { exportDatabase } from '../../utils/exportDb';
import { importDatabase } from '../../utils/importDb';

export default function SettingsScreen() {
  const [restaurantName, setRestaurantName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('Thank you for dining with us!');
  const [contactUs, setContactUs] = useState('');
  const [emailUs, setEmailUs] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [website, setWebsite] = useState('');
  const [licenseShopName, setLicenseShopName] = useState('');
  const [clientId, setClientId] = useState('');

  useEffect(() => {
    database.getRestaurantInfo().then(info => {
      setRestaurantName(info.restaurant_name);
      setAddress(info.address);
      setPhone(info.phone);
      setReceiptFooter(info.receipt_footer);
      setContactUs(info.contact_us);
      setEmailUs(info.email_us);
      setWhatsapp(info.whatsapp);
      setWebsite(info.website);
      setLicenseShopName(info.license_shop_name);
      setClientId(info.client_id);
    });
  }, []);

  const demoDaysLeft = 5;

  const handleExport = async () => {
    await exportDatabase();
  };

  const handleImport = async () => {
    await importDatabase();
  };

  const handleSave = async () => {
    try {
      await database.saveRestaurantInfo({
        restaurant_name: restaurantName,
        address,
        phone,
        receipt_footer: receiptFooter,
        contact_us: contactUs,
        email_us: emailUs,
        whatsapp,
        website,
        license_status: 'Active',
        license_shop_name: licenseShopName,
        client_id: clientId,
      });
      Alert.alert('Saved', 'All settings saved successfully.');
    } catch {
      Alert.alert('Error', 'Failed to save settings.');
    }
  };

  const handleRemoveLicense = () => {
    Alert.alert('Remove License', 'Are you sure you want to Remove License?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await database.saveRestaurantInfo({
            restaurant_name: restaurantName,
            address,
            phone,
            receipt_footer: receiptFooter,
            contact_us: contactUs,
            email_us: emailUs,
            whatsapp,
            website,
            license_status: '',
            license_shop_name: licenseShopName,
            client_id: '',
            demo_started_at: null,
          });
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Restaurant Info</Text>
        <Input
          label="Restaurant Name"
          value={restaurantName}
          onChangeText={setRestaurantName}
          placeholder="Enter restaurant name"
        />
        <Input
          label="Address"
          value={address}
          onChangeText={setAddress}
          placeholder="Enter address"
        />
        <Input
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          placeholder="Enter phone number"
          keyboardType="phone-pad"
        />
        <Input
          label="Receipt Footer Text"
          value={receiptFooter}
          onChangeText={setReceiptFooter}
          placeholder="Thank you for dining with us!"
        />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>License Information</Text>
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: '#4ECDC4' }]} />
          <Text style={styles.statusLabel}>Status</Text>
          <Text style={styles.statusValue}>Active</Text>
        </View>
        <Input
          label="Shop Name"
          value={licenseShopName}
          onChangeText={setLicenseShopName}
          placeholder="Enter shop name"
        />
        <Input
          label="Client ID"
          value={clientId}
          onChangeText={setClientId}
          placeholder="Enter client ID"
        />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <Input
          label="Contact Us"
          value={contactUs}
          onChangeText={setContactUs}
          placeholder="Enter contact number"
          keyboardType="phone-pad"
        />
        <Input
          label="Email Us"
          value={emailUs}
          onChangeText={setEmailUs}
          placeholder="Enter email address"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Input
          label="WhatsApp Support"
          value={whatsapp}
          onChangeText={setWhatsapp}
          placeholder="Enter WhatsApp number"
          keyboardType="phone-pad"
        />
        <Input
          label="Website"
          value={website}
          onChangeText={setWebsite}
          placeholder="Enter website URL"
          autoCapitalize="none"
        />
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Database</Text>
        <Button
          title="Export Database"
          onPress={handleExport}
          style={styles.dbBtn}
        />
        <Button
          title="Import Database"
          onPress={handleImport}
          style={styles.dbBtn}
        />
        <Text style={styles.hint}>
          Export saves your data as menu_items.db. Import replaces all current data with a .db file.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Button title="Save" onPress={handleSave} style={styles.saveBtn} />
        <Button title="Remove License" onPress={handleRemoveLicense} variant="danger" />
      </Card>

      <Text style={styles.version}>MeloneLite v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  content: {
    paddingBottom: 100,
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
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#eeb90dd3',
    marginHorizontal: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  demoBannerText: {
    color: '#1a1a2e',
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    backgroundColor: '#2a2a3e',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#3a3a5e',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusLabel: {
    color: '#a0a0c0',
    fontSize: 14,
    fontWeight: '600',
  },
  statusValue: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 'auto',
  },
  saveBtn: {
    marginBottom: 12,
  },
  dbBtn: {
    marginBottom: 12,
  },
  hint: {
    color: '#6a6a8e',
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
  version: {
    color: '#3a3a5e',
    textAlign: 'center',
    fontSize: 14,
    marginTop: 8,
  },
});
