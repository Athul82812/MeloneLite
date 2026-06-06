import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

const DB_NAME = 'app.db';
const EXPORT_NAME = 'menu_items.db';

function findDbFile(): File | null {
  const locations = [
    new File(Paths.document, 'SQLite', DB_NAME),
    new File(Paths.document, DB_NAME),
  ];
  return locations.find(f => f.exists) || null;
}

export async function exportDatabase(): Promise<void> {
  try {
    const dbFile = findDbFile();
    if (!dbFile) {
      Alert.alert('Error', 'Database file not found.');
      return;
    }

    const exportFile = new File(Paths.cache, EXPORT_NAME);
    if (exportFile.exists) exportFile.delete();
    dbFile.copy(exportFile);

    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      Alert.alert('Error', 'Sharing is not available on this device.');
      return;
    }

    await Sharing.shareAsync(exportFile.uri, {
      mimeType: 'application/octet-stream',
      dialogTitle: 'Share Database',
      UTI: 'public.data',
    });
  } catch (error) {
    Alert.alert('Export Failed', error instanceof Error ? error.message : 'Unknown error');
  }
}
