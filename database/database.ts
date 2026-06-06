import * as SQLite from 'expo-sqlite';
import { Item, Category, Order, OrderItem, SalesSummary, DetailedReportItem, RestaurantInfo } from '../types';

const DB_NAME = 'app.db';

class Database {
  private db: SQLite.SQLiteDatabase | null = null;

  async init(): Promise<void> {
    this.db = await SQLite.openDatabaseAsync(DB_NAME);
    await this.createTables();
    await this.migrate();
    await this.ensureRestaurantInfoRow();
  }

  private async migrate(): Promise<void> {
    if (!this.db) return;
    const migrations = [
      "ALTER TABLE items ADD COLUMN item_code TEXT NOT NULL DEFAULT ''",
      'ALTER TABLE items ADD COLUMN photo TEXT',
      "ALTER TABLE restaurant_info ADD COLUMN contact_us TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE restaurant_info ADD COLUMN email_us TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE restaurant_info ADD COLUMN whatsapp TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE restaurant_info ADD COLUMN website TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE restaurant_info ADD COLUMN license_status TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE restaurant_info ADD COLUMN license_shop_name TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE restaurant_info ADD COLUMN client_id TEXT NOT NULL DEFAULT ''",
      'ALTER TABLE restaurant_info ADD COLUMN demo_started_at TEXT',
    ];
    for (const sql of migrations) {
      try {
        await this.db.execAsync(sql);
      } catch {}
    }
  }

  private async ensureRestaurantInfoRow(): Promise<void> {
    if (!this.db) return;
    const row = await this.db.getFirstAsync<RestaurantInfo>('SELECT * FROM restaurant_info WHERE id = 1');
    if (!row) {
      await this.db.runAsync(
        "INSERT INTO restaurant_info (id, restaurant_name, address, phone, receipt_footer, contact_us, email_us, whatsapp, website, license_status, license_shop_name, client_id, demo_started_at) VALUES (1, '', '', '', 'Thank you for dining with us!', '', '', '', '', '', '', '', NULL)"
      );
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) return;
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        color TEXT NOT NULL DEFAULT '#FFD700',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_code TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        price REAL NOT NULL DEFAULT 0,
        category_id INTEGER,
        available INTEGER NOT NULL DEFAULT 1,
        photo TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        total REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS restaurant_info (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        restaurant_name TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        receipt_footer TEXT NOT NULL DEFAULT 'Thank you for dining with us!',
        contact_us TEXT NOT NULL DEFAULT '',
        email_us TEXT NOT NULL DEFAULT '',
        whatsapp TEXT NOT NULL DEFAULT '',
        website TEXT NOT NULL DEFAULT '',
        license_status TEXT NOT NULL DEFAULT '',
        license_shop_name TEXT NOT NULL DEFAULT '',
        client_id TEXT NOT NULL DEFAULT '',
        demo_started_at TEXT
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        item_id INTEGER NOT NULL,
        item_name TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        price REAL NOT NULL DEFAULT 0,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
      );
    `);
  }

  getDb(): SQLite.SQLiteDatabase {
    if (!this.db) {
      throw new Error('Database not initialized. Call init() first.');
    }
    return this.db;
  }

  // Items
  async getItems(): Promise<Item[]> {
    const db = this.getDb();
    return await db.getAllAsync<Item>('SELECT * FROM items ORDER BY created_at DESC');
  }

  async getItemsByCategory(categoryId: number): Promise<Item[]> {
    const db = this.getDb();
    return await db.getAllAsync<Item>(
      'SELECT * FROM items WHERE category_id = ? ORDER BY created_at DESC',
      categoryId
    );
  }

  async getAvailableItems(): Promise<Item[]> {
    const db = this.getDb();
    return await db.getAllAsync<Item>(
      'SELECT * FROM items WHERE available = 1 ORDER BY created_at DESC'
    );
  }

  async searchItems(query: string): Promise<Item[]> {
    const db = this.getDb();
    return await db.getAllAsync<Item>(
      'SELECT * FROM items WHERE name LIKE ? ORDER BY created_at DESC',
      `%${query}%`
    );
  }

  async addItem(name: string, price: number, categoryId: number | null, available: number, itemCode: string = '', photo: string | null = null): Promise<number> {
    const db = this.getDb();
    const result = await db.runAsync(
      'INSERT INTO items (name, price, category_id, available, item_code, photo) VALUES (?, ?, ?, ?, ?, ?)',
      name,
      price,
      categoryId,
      available,
      itemCode,
      photo
    );
    return result.lastInsertRowId;
  }

  async updateItem(id: number, name: string, price: number, categoryId: number | null, available: number, itemCode: string = '', photo: string | null = null): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE items SET name = ?, price = ?, category_id = ?, available = ?, item_code = ?, photo = ? WHERE id = ?',
      name,
      price,
      categoryId,
      available,
      itemCode,
      photo,
      id
    );
  }

  async deleteItem(id: number): Promise<void> {
    const db = this.getDb();
    await db.runAsync('DELETE FROM items WHERE id = ?', id);
  }

  async toggleItemAvailability(id: number, available: number): Promise<void> {
    const db = this.getDb();
    await db.runAsync('UPDATE items SET available = ? WHERE id = ?', available, id);
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    const db = this.getDb();
    return await db.getAllAsync<Category>('SELECT * FROM categories ORDER BY name ASC');
  }

  async addCategory(name: string, color: string): Promise<number> {
    const db = this.getDb();
    const result = await db.runAsync(
      'INSERT INTO categories (name, color) VALUES (?, ?)',
      name,
      color
    );
    return result.lastInsertRowId;
  }

  async updateCategory(id: number, name: string, color: string): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE categories SET name = ?, color = ? WHERE id = ?',
      name,
      color,
      id
    );
  }

  async deleteCategory(id: number): Promise<void> {
    const db = this.getDb();
    await db.runAsync('UPDATE items SET category_id = NULL WHERE category_id = ?', id);
    await db.runAsync('DELETE FROM categories WHERE id = ?', id);
  }

  // Orders
  async createOrder(items: { itemId: number; itemName: string; quantity: number; price: number }[]): Promise<number> {
    const db = this.getDb();
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const orderResult = await db.runAsync(
      'INSERT INTO orders (total) VALUES (?)',
      total
    );
    const orderId = orderResult.lastInsertRowId;
    for (const item of items) {
      await db.runAsync(
        'INSERT INTO order_items (order_id, item_id, item_name, quantity, price) VALUES (?, ?, ?, ?, ?)',
        orderId,
        item.itemId,
        item.itemName,
        item.quantity,
        item.price
      );
    }
    return orderId;
  }

  async getOrders(): Promise<Order[]> {
    const db = this.getDb();
    return await db.getAllAsync<Order>('SELECT * FROM orders ORDER BY created_at DESC');
  }

  async getOrdersByDate(date: string): Promise<Order[]> {
    const db = this.getDb();
    return await db.getAllAsync<Order>(
      "SELECT * FROM orders WHERE date(created_at) = ? ORDER BY created_at DESC",
      date
    );
  }

  async getTodaysOrders(): Promise<Order[]> {
    const db = this.getDb();
    return await db.getAllAsync<Order>(
      "SELECT * FROM orders WHERE date(created_at) = date('now') ORDER BY created_at DESC"
    );
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    const db = this.getDb();
    return await db.getAllAsync<OrderItem>(
      'SELECT * FROM order_items WHERE order_id = ?',
      orderId
    );
  }

  async getSalesSummary(filter: 'today' | 'date' | 'all', date?: string): Promise<SalesSummary> {
    const db = this.getDb();
    let query: string;
    let params: any[] = [];

    if (filter === 'today') {
      query = "SELECT COALESCE(SUM(total), 0) as totalSales, COUNT(*) as totalOrders FROM orders WHERE date(created_at) = date('now')";
    } else if (filter === 'date' && date) {
      query = "SELECT COALESCE(SUM(total), 0) as totalSales, COUNT(*) as totalOrders FROM orders WHERE date(created_at) = ?";
      params = [date];
    } else {
      query = "SELECT COALESCE(SUM(total), 0) as totalSales, COUNT(*) as totalOrders FROM orders";
    }

    const result = await db.getFirstAsync<any>(query, ...params);
    return {
      totalSales: result.totalSales,
      totalOrders: result.totalOrders,
      totalRevenue: result.totalSales,
    };
  }

  async getDetailedReport(filter: 'today' | 'date' | 'all', date?: string): Promise<{ items: DetailedReportItem[]; totalOrders: number; totalItems: number; totalRevenue: number }> {
    const db = this.getDb();
    let dateCondition: string;
    let params: any[] = [];

    if (filter === 'today') {
      dateCondition = "date(o.created_at) = date('now')";
    } else if (filter === 'date' && date) {
      dateCondition = 'date(o.created_at) = ?';
      params = [date];
    } else {
      dateCondition = '1=1';
    }

    const items = await db.getAllAsync<DetailedReportItem>(
      `SELECT oi.item_id, oi.item_name, COALESCE(i.item_code, '') as item_code, SUM(oi.quantity) as quantity, SUM(oi.quantity * oi.price) as revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       LEFT JOIN items i ON oi.item_id = i.id
       WHERE ${dateCondition}
       GROUP BY oi.item_id, oi.item_name
       ORDER BY revenue DESC`,
      ...params
    );

    const summary = await db.getFirstAsync<any>(
      `SELECT COUNT(DISTINCT oi.order_id) as totalOrders, SUM(oi.quantity) as totalItems, SUM(oi.quantity * oi.price) as totalRevenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE ${dateCondition}`,
      ...params
    );

    return {
      items,
      totalOrders: summary.totalOrders || 0,
      totalItems: summary.totalItems || 0,
      totalRevenue: summary.totalRevenue || 0,
    };
  }

  // Restaurant Info
  async getRestaurantInfo(): Promise<RestaurantInfo> {
    const db = this.getDb();
    const info = await db.getFirstAsync<RestaurantInfo>('SELECT * FROM restaurant_info WHERE id = 1');
    return info || { id: 1, restaurant_name: '', address: '', phone: '', receipt_footer: 'Thank you for dining with us!', contact_us: '', email_us: '', whatsapp: '', website: '', license_status: '', license_shop_name: '', client_id: '', demo_started_at: null };
  }

  async saveRestaurantInfo(info: { restaurant_name: string; address: string; phone: string; receipt_footer: string; contact_us: string; email_us: string; whatsapp: string; website: string; license_status: string; license_shop_name: string; client_id: string; demo_started_at?: string | null }): Promise<void> {
    const db = this.getDb();
    await db.runAsync(
      'UPDATE restaurant_info SET restaurant_name = ?, address = ?, phone = ?, receipt_footer = ?, contact_us = ?, email_us = ?, whatsapp = ?, website = ?, license_status = ?, license_shop_name = ?, client_id = ?, demo_started_at = ? WHERE id = 1',
      info.restaurant_name,
      info.address,
      info.phone,
      info.receipt_footer,
      info.contact_us,
      info.email_us,
      info.whatsapp,
      info.website,
      info.license_status,
      info.license_shop_name,
      info.client_id,
      info.demo_started_at ?? null
    );
  }

  async isAccessAllowed(): Promise<boolean> {
    const info = await this.getRestaurantInfo();
    if (info.license_status === 'Active' && info.client_id.length > 0) return true;
    if (info.demo_started_at) {
      const start = new Date(info.demo_started_at);
      const now = new Date();
      const days = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      if (days < 5) return true;
    }
    return false;
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.db.closeAsync();
      this.db = null;
    }
  }
}

export const database = new Database();
