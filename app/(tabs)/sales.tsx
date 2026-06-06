import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, router } from 'expo-router';
import { database } from '../../database/database';
import { Item, Category } from '../../types';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import Button from '../../components/Button';

interface CartItem {
  itemId: number;
  itemName: string;
  quantity: number;
  price: number;
}

export default function SalesScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartVisible, setCartVisible] = useState(false);

  const loadData = useCallback(async () => {
    const loadedItems = search
      ? await database.searchItems(search)
      : selectedCategory
        ? await database.getItemsByCategory(selectedCategory)
        : await database.getAvailableItems();
    const loadedCategories = await database.getCategories();
    setItems(loadedItems);
    setCategories(loadedCategories);
  }, [search, selectedCategory]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const addToCart = (item: Item) => {
    setCart(prev => {
      const existing = prev.find(c => c.itemId === item.id);
      if (existing) {
        return prev.map(c =>
          c.itemId === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { itemId: item.id, itemName: item.name, quantity: 1, price: item.price }];
    });
  };

  const removeFromCart = (itemId: number) => {
    setCart(prev => {
      const existing = prev.find(c => c.itemId === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(c =>
          c.itemId === itemId ? { ...c, quantity: c.quantity - 1 } : c
        );
      }
      return prev.filter(c => c.itemId !== itemId);
    });
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);
  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  const placeOrder = async () => {
    if (cart.length === 0) {
      Alert.alert('Cart Empty', 'Add items to the cart before placing an order.');
      return;
    }
    try {
      await database.createOrder(cart);
      setCart([]);
      setCartVisible(false);
      Alert.alert('Success', 'Order placed successfully!');
      loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to place order.');
    }
  };

  const getCategoryName = (categoryId: number | null) => {
    if (!categoryId) return 'Uncategorized';
    const cat = categories.find(c => c.id === categoryId);
    return cat ? cat.name : 'Uncategorized';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Menu</Text>
        <TouchableOpacity style={styles.cartBadge} onPress={() => setCartVisible(true)}>
          <Ionicons name="cart" size={24} color="#FFD700" />
          {cartCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6a6a8e" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search items..."
          placeholderTextColor="#4a4a6e"
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={20} color="#6a6a8e" />
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        horizontal
        data={categories}
        keyExtractor={item => String(item.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryChip,
              selectedCategory === item.id && { backgroundColor: item.color },
            ]}
            onPress={() => setSelectedCategory(selectedCategory === item.id ? null : item.id)}
          >
            <Text
              style={[
                styles.categoryChipText,
                selectedCategory === item.id && { color: '#1a1a2e' },
              ]}
            >
              {item.name}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={items}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="fast-food-outline"
            title="No Items Found"
            subtitle={search ? 'Try a different search term' : undefined}
            cta={!search ? 'Add items' : undefined}
            onCtaPress={!search ? () => router.navigate('/(tabs)/items') : undefined}
          />
        }
        numColumns={2}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => {
          const cartItem = cart.find(c => c.itemId === item.id);
          return (
          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => addToCart(item)}
            activeOpacity={0.7}
          >
            {item.photo ? (
              <Image source={{ uri: item.photo }} style={styles.itemPhoto} />
            ) : (
              <View style={styles.itemPhotoPlaceholder}>
                <Ionicons name="fast-food-outline" size={28} color="#4a4a6e" />
              </View>
            )}
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemCategory}>{getCategoryName(item.category_id)}</Text>
            <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
            {cartItem ? (
              <View style={styles.qtyRow}>
                <TouchableOpacity style={styles.minusBtn} onPress={() => removeFromCart(item.id)}>
                  <Ionicons name="remove" size={18} color="#FFD700" />
                </TouchableOpacity>
                <Text style={styles.qtyLabel}>{cartItem.quantity}</Text>
                <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}>
                  <Ionicons name="add" size={20} color="#1a1a2e" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.addBtnWrapper}>
                <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}>
                  <Ionicons name="add" size={20} color="#1a1a2e" />
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>
          );
        }}
      />

      <Modal visible={cartVisible} onClose={() => setCartVisible(false)} title={`Cart (${cartCount})`}>
        {cart.length === 0 ? (
          <EmptyState icon="cart-outline" title="Cart is empty" subtitle="Add items from the menu" />
        ) : (
          <>
            <FlatList
              data={cart}
              keyExtractor={item => String(item.itemId)}
              style={styles.cartList}
              renderItem={({ item }) => (
                <View style={styles.cartItem}>
                  <View style={styles.cartItemInfo}>
                    <Text style={styles.cartItemName}>{item.itemName}</Text>
                    <Text style={styles.cartItemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
                  </View>
                  <View style={styles.quantityControl}>
                    <TouchableOpacity onPress={() => removeFromCart(item.itemId)} style={styles.qtyBtn}>
                      <Ionicons name="remove" size={18} color="#FFD700" />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <TouchableOpacity
                      onPress={() =>
                        addToCart({ id: item.itemId, name: item.itemName, price: item.price } as Item)
                      }
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="add" size={18} color="#FFD700" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
            <View style={styles.cartFooter}>
              <Text style={styles.cartTotalText}>Total: ${cartTotal.toFixed(2)}</Text>
              <Button title="Place Order" onPress={placeOrder} />
            </View>
          </>
        )}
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
  cartBadge: {
    position: 'relative',
    padding: 4,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FFD700',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#1a1a2e',
    fontSize: 12,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a3e',
    marginHorizontal: 20,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: '#3a3a5e',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
  },
  categoriesList: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 10,
  },
  categoryChip: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#2a2a3e',
    borderWidth: 1,
    borderColor: '#3a3a5e',
    marginRight: 8,
  },
  categoryChipText: {
    color: '#a0a0c0',
    fontSize: 14,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    flexGrow: 1,
  },
  row: {
    gap: 12,
    marginBottom: 12,
  },
  itemCard: {
    flex: 1,
    backgroundColor: '#1e1e32',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a44',
    position: 'relative',
    overflow: 'hidden',
  },
  itemName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  itemCategory: {
    color: '#6a6a8e',
    fontSize: 12,
    marginTop: 4,
  },
  itemPrice: {
    color: '#f0d01c',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
  },
  itemPhoto: {
    width: '100%',
    height: 80,
    borderRadius: 10,
    marginBottom: 8,
  },
  itemPhotoPlaceholder: {
    width: '100%',
    height: 80,
    borderRadius: 10,
    backgroundColor: '#2a2a3e',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  addBtnWrapper: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    
  },
  addButton: {
    backgroundColor: '#FFD700',
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyRow: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  minusBtn: {
    backgroundColor: '#f4e005',
    borderRadius: 20,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#171719',
  },
  qtyLabel: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  cartList: {
    maxHeight: 300,
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a44',
  },
  cartItemInfo: {
    flex: 1,
  },
  cartItemName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  cartItemPrice: {
    color: '#d4bc36',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qtyBtn: {
    backgroundColor: '#2a2a3e',
    borderRadius: 8,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3a3a5e',
  },
  qtyText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    minWidth: 20,
    textAlign: 'center',
  },
  cartFooter: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a44',
    paddingTop: 16,
    gap: 12,
  },
  cartTotalText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'right',
  },
});
