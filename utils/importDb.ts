import * as DocumentPicker from 'expo-document-picker';
import { File, Directory, Paths } from 'expo-file-system';
import { Alert } from 'react-native';
import { database } from '../database/database';

const DB_NAME = 'app.db';
const BACKUP_NAME = 'app_backup.db';
const TEMP_IMPORT_NAME = 'temp_import.db';

function nativePath(uri: string): string {
  return uri.replace(/^file:\/\//, '');
}

async function restoreFromBackup(): Promise<void> {
  try {
    const dbDir = new Directory(Paths.document, 'SQLite');
    const dbFile = new File(dbDir, DB_NAME);
    const backupFile = new File(Paths.cache, BACKUP_NAME);

    if (!backupFile.exists) {
      Alert.alert('Restore Failed', 'Backup file not found.');
      return;
    }

    await database.close();
    if (dbFile.exists) dbFile.delete();
    backupFile.copy(dbFile);
    await database.init();

    Alert.alert('Restored', 'Your previous database has been restored.');
  } catch (error) {
    Alert.alert('Restore Failed', error instanceof Error ? error.message : 'Unknown error');
    try {
      await database.init();
    } catch {
      // Silent
    }
  }
}

async function detectSchema(importPath: string): Promise<{
  type: 'same' | 'foreign' | 'unknown';
  itemTable: string | null;
  categoryTable: string | null;
}> {
  const db = database.getDb();

  await db.execAsync(`ATTACH DATABASE '${importPath}' AS import_db`);

  try {
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM import_db.sqlite_master WHERE type='table'"
    );
    const tableNames = tables.map(t => t.name.toLowerCase());

    const expected = ['categories', 'items', 'orders', 'restaurant_info', 'order_items'];
    if (expected.every(t => tableNames.includes(t))) {
      return { type: 'same', itemTable: null, categoryTable: null };
    }

    const itemCandidates = ['items', 'products', 'menu_items', 'menu', 'food_items', 'product', 'item', 'food', 'dishes', 'plate'];
    const catCandidates = ['categories', 'category', 'groups', 'menu_categories', 'group', 'course', 'type'];

    const itemTable = tables.find(t => itemCandidates.includes(t.name.toLowerCase()))?.name || null;
    const categoryTable = itemTable
      ? tables.find(t => catCandidates.includes(t.name.toLowerCase()))?.name || null
      : null;

    if (itemTable) {
      return { type: 'foreign', itemTable, categoryTable };
    }

    return { type: 'unknown', itemTable: null, categoryTable: null };
  } finally {
    await db.execAsync('DETACH DATABASE import_db');
  }
}

async function migrateCategories(
  importPath: string,
  categoryTable: string
): Promise<Map<string, number>> {
  const db = database.getDb();
  const importedIds = new Map<string, number>();

  await db.execAsync(`ATTACH DATABASE '${importPath}' AS import_db`);

  try {
    const cols = await db.getAllAsync<{ name: string }>(
      `PRAGMA import_db.table_info("${categoryTable}")`
    );
    const colNames = cols.map(c => c.name.toLowerCase());

    const nameKey = colNames.find(c =>
      ['name', 'category_name', 'cat_name', 'group_name', 'title'].includes(c)
    ) || 'name';

    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM import_db."${categoryTable}"`
    );

    for (const row of rows) {
      const catName = typeof row[nameKey] === 'string' ? (row[nameKey] as string).trim() : '';
      if (!catName) continue;

      try {
        const id = await database.addCategory(catName, '#FFD700');
        importedIds.set(catName, id);
      } catch {
        const existing = await db.getFirstAsync<{ id: number }>(
          'SELECT id FROM categories WHERE name = ?',
          catName
        );
        if (existing) importedIds.set(catName, existing.id);
      }
    }
  } finally {
    await db.execAsync('DETACH DATABASE import_db');
  }

  return importedIds;
}

async function migrateItems(
  importPath: string,
  itemTable: string,
  categoryMap: Map<string, number>
): Promise<number> {
  const db = database.getDb();

  await db.execAsync(`ATTACH DATABASE '${importPath}' AS import_db`);

  try {
    const cols = await db.getAllAsync<{ name: string }>(
      `PRAGMA import_db.table_info("${itemTable}")`
    );
    const colNames = cols.map(c => c.name.toLowerCase());

    const nameKey = colNames.find(c =>
      ['name', 'item_name', 'product_name', 'title', 'food_name', 'description', 'item'].includes(c)
    ) || 'name';

    const priceKey = colNames.find(c =>
      ['price', 'unit_price', 'cost', 'amount', 'selling_price', 'rate', 'price_excl_tax', 'price_incl_tax'].includes(c)
    ) || 'price';

    const catRefKey = colNames.find(c =>
      ['category_id', 'category', 'cat_id', 'group_id', 'course_id', 'type_id'].includes(c)
    );

    const catNameKey = colNames.find(c =>
      ['category_name', 'category', 'cat_name', 'group_name', 'course'].includes(c)
    );

    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM import_db."${itemTable}"`
    );

    let count = 0;
    for (const row of rows) {
      const itemName = typeof row[nameKey] === 'string' ? (row[nameKey] as string).trim() : String(row[nameKey] ?? '');
      if (!itemName) continue;

      const itemPrice = Math.max(0, parseFloat(String(row[priceKey])) || 0);

      let resolvedCategoryId: number | null = null;
      if (catRefKey && row[catRefKey] != null) {
        const rawId = Number(row[catRefKey]);
        if (!isNaN(rawId)) resolvedCategoryId = rawId;
      } else if (catNameKey && row[catNameKey]) {
        const name = String(row[catNameKey]).trim();
        if (categoryMap.has(name)) {
          resolvedCategoryId = categoryMap.get(name)!;
        } else {
          try {
            const id = await database.addCategory(name, '#FFD700');
            categoryMap.set(name, id);
            resolvedCategoryId = id;
          } catch {
            const existing = await db.getFirstAsync<{ id: number }>(
              'SELECT id FROM categories WHERE name = ?', name
            );
            if (existing) {
              categoryMap.set(name, existing.id);
              resolvedCategoryId = existing.id;
            }
          }
        }
      }

      try {
        await database.addItem(itemName, itemPrice, resolvedCategoryId, 1);
        count++;
      } catch {
        // Skip items that can't be inserted
      }
    }

    return count;
  } finally {
    await db.execAsync('DETACH DATABASE import_db');
  }
}

async function performFullReplace(
  pickedFile: File,
  dbFile: File,
  backupFile: File
): Promise<void> {
  if (dbFile.exists) {
    if (backupFile.exists) backupFile.delete();
    dbFile.copy(backupFile);
  }

  await database.close();
  if (dbFile.exists) dbFile.delete();
  pickedFile.copy(dbFile);
  await database.init();

  const row = await database.getDb().getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM items'
  );

  if (row && row.count > 0) {
    if (backupFile.exists) backupFile.delete();
    Alert.alert('Success', `${row.count} items imported successfully.`);
  } else if (backupFile.exists) {
    Alert.alert(
      'No Items Found',
      'The imported database contains no items. Restore your previous data?',
      [
        { text: 'Restore', onPress: restoreFromBackup },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  } else {
    Alert.alert('No Items Found', 'The imported database contains no items.');
  }
}

export async function importDatabase(): Promise<void> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });

    if (result.canceled) return;

    const file = result.assets[0];
    if (!file.name.toLowerCase().endsWith('.db')) {
      Alert.alert('Invalid File', 'Please select a .db file.');
      return;
    }

    const dbDir = new Directory(Paths.document, 'SQLite');
    const dbFile = new File(dbDir, DB_NAME);
    const backupFile = new File(Paths.cache, BACKUP_NAME);
    const tempImportFile = new File(Paths.cache, TEMP_IMPORT_NAME);

    if (tempImportFile.exists) tempImportFile.delete();
    const pickedFile = new File(file.uri);
    pickedFile.copy(tempImportFile);

    const importNativePath = nativePath(tempImportFile.uri);

    try {
      const schema = await detectSchema(importNativePath);

      if (schema.type === 'same') {
        await performFullReplace(pickedFile, dbFile, backupFile);
      } else if (schema.type === 'foreign' && schema.itemTable) {
        if (dbFile.exists) {
          if (backupFile.exists) backupFile.delete();
          dbFile.copy(backupFile);
        }

        const categoryMap = schema.categoryTable
          ? await migrateCategories(importNativePath, schema.categoryTable)
          : new Map<string, number>();

        const itemCount = await migrateItems(importNativePath, schema.itemTable, categoryMap);

        if (itemCount > 0) {
          if (backupFile.exists) backupFile.delete();
          const catNote = categoryMap.size > 0 ? ` (${categoryMap.size} categories)` : '';
          Alert.alert('Success', `${itemCount} items imported${catNote}.`);
        } else if (categoryMap.size > 0) {
          Alert.alert('Import Complete', `No items were found, but ${categoryMap.size} categories were imported.`);
        } else {
          Alert.alert('No Items Found', 'Could not find any importable items in the selected file.');
        }
      } else if (backupFile.exists) {
        Alert.alert(
          'Incompatible Format',
          'The selected file does not contain recognizable item data. Restore your previous data?',
          [
            { text: 'Restore', onPress: restoreFromBackup },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert('Incompatible Format', 'The selected file does not contain recognizable item data.');
      }
    } catch {
      // ATTACH failed — fall back to full file replacement
      await performFullReplace(pickedFile, dbFile, backupFile);
    }

    if (tempImportFile.exists) tempImportFile.delete();
  } catch (error) {
    Alert.alert('Import Failed', error instanceof Error ? error.message : 'Unknown error');
    try {
      await database.init();
    } catch {
      // Silent
    }
    const tempImportFile = new File(Paths.cache, TEMP_IMPORT_NAME);
    if (tempImportFile.exists) tempImportFile.delete();
  }
}
