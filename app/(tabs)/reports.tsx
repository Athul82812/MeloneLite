import { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { database } from '../../database/database';
import { Order, SalesSummary, OrderItem } from '../../types';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import Button from '../../components/Button';

type Filter = 'today' | 'date' | 'all';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ReportsScreen() {
  const [filter, setFilter] = useState<Filter>('today');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [summary, setSummary] = useState<SalesSummary>({ totalSales: 0, totalOrders: 0, totalRevenue: 0 });
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
  const [orderItems, setOrderItems] = useState<Record<number, OrderItem[]>>({});
  const [showDetailOptions, setShowDetailOptions] = useState(false);
  const [detailDate, setDetailDate] = useState(new Date());
  const [showDetailDatePicker, setShowDetailDatePicker] = useState(false);

  const loadData = useCallback(async () => {
    let s: SalesSummary;
    let o: Order[];
    if (filter === 'today') {
      s = await database.getSalesSummary('today');
      o = await database.getTodaysOrders();
    } else if (filter === 'date') {
      const dateStr = selectedDate.toISOString().split('T')[0];
      s = await database.getSalesSummary('date', dateStr);
      o = await database.getOrdersByDate(dateStr);
    } else {
      s = await database.getSalesSummary('all');
      o = await database.getOrders();
    }
    setSummary(s);
    setOrders(o);
  }, [filter, selectedDate]);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  const toggleOrder = async (orderId: number) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
      return;
    }
    setExpandedOrder(orderId);
    if (!orderItems[orderId]) {
      const items = await database.getOrderItems(orderId);
      setOrderItems(prev => ({ ...prev, [orderId]: items }));
    }
  };

  const changeDay = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const dateLabel = `${MONTHS[selectedDate.getMonth()]} ${selectedDate.getDate()}, ${selectedDate.getFullYear()}`;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Reports</Text>
        <TouchableOpacity style={styles.detailBtn} onPress={() => setShowDetailOptions(true)}>
          <Ionicons name="analytics" size={18} color="#1a1a2e" />
          <Text style={styles.detailBtnText}>Detailed Report</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {(['today', 'date', 'all'] as Filter[]).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === 'today' ? 'Today' : f === 'date' ? 'Date' : 'All Time'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filter === 'date' && (
        <TouchableOpacity style={styles.dateDisplay} onPress={() => setShowDatePicker(true)}>
          <Ionicons name="calendar" size={18} color="#FFD700" />
          <Text style={styles.dateText}>{dateLabel}</Text>
        </TouchableOpacity>
      )}

      <View style={styles.summaryRow}>
        <Card style={styles.summaryCard}>
          <Ionicons name="cash" size={24} color="#FFD700" />
          <Text style={styles.summaryValue}>${summary.totalSales.toFixed(2)}</Text>
          <Text style={styles.summaryLabel}>Sales</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Ionicons name="receipt" size={24} color="#4ECDC4" />
          <Text style={styles.summaryValue}>{summary.totalOrders}</Text>
          <Text style={styles.summaryLabel}>Orders</Text>
        </Card>
        <Card style={styles.summaryCard}>
          <Ionicons name="trending-up" size={24} color="#45B7D1" />
          <Text style={styles.summaryValue}>${summary.totalRevenue.toFixed(2)}</Text>
          <Text style={styles.summaryLabel}>Revenue</Text>
        </Card>
      </View>

      <FlatList
        data={orders}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text style={styles.sectionTitle}>Orders</Text>}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title="No Orders Found"
            subtitle={
              filter === 'today'
                ? 'No orders placed today'
                : filter === 'all'
                  ? 'No orders yet'
                  : 'No orders on this date'
            }
          />
        }
        renderItem={({ item }) => (
          <Card style={styles.orderCard}>
            <TouchableOpacity style={styles.orderHeader} onPress={() => toggleOrder(item.id)}>
              <View>
                <Text style={styles.orderId}>Order #{item.id}</Text>
                <Text style={styles.orderDate}>{formatDate(item.created_at)}</Text>
              </View>
              <View style={styles.orderRight}>
                <Text style={styles.orderTotal}>${item.total.toFixed(2)}</Text>
                <Ionicons
                  name={expandedOrder === item.id ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#6a6a8e"
                />
              </View>
            </TouchableOpacity>
            {expandedOrder === item.id && orderItems[item.id] && (
              <View style={styles.orderDetails}>
                {orderItems[item.id].map(oi => (
                  <View key={oi.id} style={styles.orderItemRow}>
                    <Text style={styles.orderItemName}>
                      {oi.quantity}x {oi.item_name}
                    </Text>
                    <Text style={styles.orderItemPrice}>${(oi.price * oi.quantity).toFixed(2)}</Text>
                  </View>
                ))}
              </View>
            )}
          </Card>
        )}
      />

      <Modal visible={showDetailOptions} onClose={() => setShowDetailOptions(false)} title="Detailed Report">
        <TouchableOpacity
          style={styles.detailOption}
          onPress={() => {
            setShowDetailOptions(false);
            router.navigate('/detailed-report?filter=today');
          }}
        >
          <Ionicons name="today" size={22} color="#FFD700" />
          <View style={styles.detailOptionInfo}>
            <Text style={styles.detailOptionTitle}>Today</Text>
            <Text style={styles.detailOptionSub}>View today's detailed report</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6a6a8e" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.detailOption}
          onPress={() => {
            setShowDetailOptions(false);
            setDetailDate(new Date());
            setShowDetailDatePicker(true);
          }}
        >
          <Ionicons name="calendar" size={22} color="#4ECDC4" />
          <View style={styles.detailOptionInfo}>
            <Text style={styles.detailOptionTitle}>Selected Date</Text>
            <Text style={styles.detailOptionSub}>Pick a date to view report</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6a6a8e" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.detailOption}
          onPress={() => {
            setShowDetailOptions(false);
            router.navigate('/detailed-report?filter=all');
          }}
        >
          <Ionicons name="infinite" size={22} color="#45B7D1" />
          <View style={styles.detailOptionInfo}>
            <Text style={styles.detailOptionTitle}>All Time</Text>
            <Text style={styles.detailOptionSub}>View complete report history</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#6a6a8e" />
        </TouchableOpacity>
      </Modal>

      <Modal visible={showDetailDatePicker} onClose={() => setShowDetailDatePicker(false)} title="Select Date">
        <View style={styles.datePickerContainer}>
          <Text style={styles.datePickerLabel}>
            {MONTHS[detailDate.getMonth()]} {detailDate.getDate()}, {detailDate.getFullYear()}
          </Text>
          <View style={styles.dateControls}>
            <TouchableOpacity
              style={styles.dateArrow}
              onPress={() => {
                const d = new Date(detailDate);
                d.setDate(d.getDate() - 1);
                setDetailDate(d);
              }}
            >
              <Ionicons name="chevron-back" size={24} color="#FFD700" />
            </TouchableOpacity>
            <View style={styles.dateBox}>
              <Text style={styles.dateBoxDay}>{detailDate.getDate()}</Text>
              <Text style={styles.dateBoxMonth}>{MONTHS[detailDate.getMonth()]}</Text>
              <Text style={styles.dateBoxYear}>{detailDate.getFullYear()}</Text>
            </View>
            <TouchableOpacity
              style={styles.dateArrow}
              onPress={() => {
                const d = new Date(detailDate);
                d.setDate(d.getDate() + 1);
                setDetailDate(d);
              }}
            >
              <Ionicons name="chevron-forward" size={24} color="#FFD700" />
            </TouchableOpacity>
          </View>
          <Button
            title="View Report"
            onPress={() => {
              setShowDetailDatePicker(false);
              const dateStr = detailDate.toISOString().split('T')[0];
              router.navigate(`/detailed-report?filter=date&date=${dateStr}`);
            }}
          />
        </View>
      </Modal>

      <Modal visible={showDatePicker} onClose={() => setShowDatePicker(false)} title="Select Date">
        <View style={styles.datePickerContainer}>
          <Text style={styles.datePickerLabel}>{dateLabel}</Text>
          <View style={styles.dateControls}>
            <TouchableOpacity style={styles.dateArrow} onPress={() => changeDay(-1)}>
              <Ionicons name="chevron-back" size={24} color="#FFD700" />
            </TouchableOpacity>
            <View style={styles.dateBox}>
              <Text style={styles.dateBoxDay}>{selectedDate.getDate()}</Text>
              <Text style={styles.dateBoxMonth}>{MONTHS[selectedDate.getMonth()]}</Text>
              <Text style={styles.dateBoxYear}>{selectedDate.getFullYear()}</Text>
            </View>
            <TouchableOpacity style={styles.dateArrow} onPress={() => changeDay(1)}>
              <Ionicons name="chevron-forward" size={24} color="#FFD700" />
            </TouchableOpacity>
          </View>
          <Button title="Apply" onPress={() => setShowDatePicker(false)} />
        </View>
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
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  filterBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#2a2a3e',
    borderWidth: 1,
    borderColor: '#3a3a5e',
  },
  filterBtnActive: {
    backgroundColor: '#FFD700',
    borderColor: '#FFD700',
  },
  filterText: {
    color: '#a0a0c0',
    fontSize: 14,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#1a1a2e',
  },
  dateDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  dateText: {
    color: '#FFD700',
    fontSize: 15,
    fontWeight: '600',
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
    gap: 8,
  },
  summaryValue: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  summaryLabel: {
    color: '#6a6a8e',
    fontSize: 12,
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
  orderCard: {
    marginBottom: 10,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  orderDate: {
    color: '#6a6a8e',
    fontSize: 12,
    marginTop: 2,
  },
  orderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderTotal: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: '800',
  },
  orderDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2a2a44',
    gap: 8,
  },
  orderItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderItemName: {
    color: '#a0a0c0',
    fontSize: 14,
  },
  orderItemPrice: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFD700',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  detailBtnText: {
    color: '#1a1a2e',
    fontSize: 13,
    fontWeight: '700',
  },
  detailOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a44',
  },
  detailOptionInfo: {
    flex: 1,
  },
  detailOptionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  detailOptionSub: {
    color: '#6a6a8e',
    fontSize: 12,
    marginTop: 2,
  },
  datePickerContainer: {
    alignItems: 'center',
    gap: 20,
    paddingVertical: 16,
  },
  datePickerLabel: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  dateControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  dateArrow: {
    backgroundColor: '#2a2a3e',
    borderRadius: 12,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3a3a5e',
  },
  dateBox: {
    alignItems: 'center',
    minWidth: 100,
  },
  dateBoxDay: {
    color: '#FFD700',
    fontSize: 36,
    fontWeight: '800',
  },
  dateBoxMonth: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  dateBoxYear: {
    color: '#6a6a8e',
    fontSize: 14,
  },
});
