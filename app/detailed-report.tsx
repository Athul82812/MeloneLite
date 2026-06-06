import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { database } from '../database/database';
import { DetailedReportItem } from '../types';
import Card from '../components/Card';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function DetailedReportScreen() {
  const { filter, date } = useLocalSearchParams<{ filter: string; date?: string }>();
  const [items, setItems] = useState<DetailedReportItem[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const filterLabel = filter === 'today' ? "Today's Report" : filter === 'date' ? `Report for ${date}` : 'All Time Report';

  useEffect(() => {
    database.getDetailedReport(filter as 'today' | 'date' | 'all', date).then(result => {
      setItems(result.items);
      setTotalOrders(result.totalOrders);
      setTotalItems(result.totalItems);
      setTotalRevenue(result.totalRevenue);
    });
  }, [filter, date]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.title}>Detailed Report</Text>
        <View style={styles.backBtn} />
      </View>

      <Text style={styles.filterLabel}>{filterLabel}</Text>

      <View style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <Ionicons name="receipt" size={22} color="#4ECDC4" />
          <Text style={styles.summaryValue}>{totalOrders}</Text>
          <Text style={styles.summaryLabel}>Orders</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Ionicons name="cube" size={22} color="#45B7D1" />
          <Text style={styles.summaryValue}>{totalItems}</Text>
          <Text style={styles.summaryLabel}>Items Sold</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Ionicons name="cash" size={22} color="#FFD700" />
          <Text style={styles.summaryValue}>${totalRevenue.toFixed(2)}</Text>
          <Text style={styles.summaryLabel}>Revenue</Text>
        </Card>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => String(item.item_id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text style={styles.sectionTitle}>Item Breakdown</Text>}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={48} color="#3a3a5e" />
            <Text style={styles.emptyText}>No data for this period</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <Card style={styles.itemCard}>
            <View style={styles.itemRow}>
              <View style={styles.itemRank}>
                <Text style={styles.rankText}>{index + 1}</Text>
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.item_name}</Text>
                <Text style={styles.itemCode}>{item.item_code || 'No code'}</Text>
              </View>
              <View style={styles.itemStats}>
                <Text style={styles.itemQty}>x{item.quantity}</Text>
                <Text style={styles.itemRevenue}>${item.revenue.toFixed(2)}</Text>
              </View>
            </View>
          </Card>
        )}
      />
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
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  filterLabel: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    paddingBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  summaryValue: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLabel: {
    color: '#6a6a8e',
    fontSize: 11,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    flexGrow: 1,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  itemCard: {
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemRank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2a2a44',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    color: '#FFD700',
    fontSize: 13,
    fontWeight: '800',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  itemCode: {
    color: '#6a6a8e',
    fontSize: 12,
    marginTop: 1,
  },
  itemStats: {
    alignItems: 'flex-end',
  },
  itemQty: {
    color: '#a0a0c0',
    fontSize: 13,
    fontWeight: '600',
  },
  itemRevenue: {
    color: '#FFD700',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyText: {
    color: '#6a6a8e',
    fontSize: 16,
    fontWeight: '600',
  },
});
