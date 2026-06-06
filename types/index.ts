export interface Item {
  id: number;
  item_code: string;
  name: string;
  price: number;
  category_id: number | null;
  available: number;
  photo: string | null;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  created_at: string;
}

export interface Order {
  id: number;
  total: number;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  item_id: number;
  item_name: string;
  quantity: number;
  price: number;
}

export interface SalesSummary {
  totalSales: number;
  totalOrders: number;
  totalRevenue: number;
}

export interface RestaurantInfo {
  id: number;
  restaurant_name: string;
  address: string;
  phone: string;
  receipt_footer: string;
  contact_us: string;
  email_us: string;
  whatsapp: string;
  website: string;
  license_status: string;
  license_shop_name: string;
  client_id: string;
  demo_started_at: string | null;
}

export interface DetailedReportItem {
  item_id: number;
  item_name: string;
  item_code: string;
  quantity: number;
  revenue: number;
}
