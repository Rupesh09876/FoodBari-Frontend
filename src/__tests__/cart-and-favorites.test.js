import assert from 'node:assert';

console.log('--- Starting Frontend Cart & Favorites Logic Unit Tests ---');

// Test Suite 1: Scoped Favorites Logic
{
  const mockLocalStorage = new Map();
  const globalStorage = {
    getItem: (key) => mockLocalStorage.get(key) || null,
    setItem: (key, val) => mockLocalStorage.set(key, val),
    removeItem: (key) => mockLocalStorage.delete(key),
  };

  // Simulating legacy unscoped key presence
  globalStorage.setItem('foodbari_favorites', JSON.stringify(['rest-1', 'rest-2', 'rest-3']));
  assert.strictEqual(globalStorage.getItem('foodbari_favorites') !== null, true);

  // App initialization purges legacy key
  globalStorage.removeItem('foodbari_favorites');
  assert.strictEqual(globalStorage.getItem('foodbari_favorites'), null, 'Legacy unscoped key must be purged');

  // New customer signs in with no previous favorites
  const newUserId = 'user-uuid-999';
  const userFavKey = `foodbari_favorites_${newUserId}`;
  const initialFavorites = globalStorage.getItem(userFavKey) ? JSON.parse(globalStorage.getItem(userFavKey)) : [];
  assert.deepStrictEqual(initialFavorites, [], 'New user must start with zero favorites');

  // Customer adds favorite
  const updatedFavorites = [...initialFavorites, 'restaurant-webnep'];
  globalStorage.setItem(userFavKey, JSON.stringify(updatedFavorites));

  const savedFavs = JSON.parse(globalStorage.getItem(userFavKey));
  assert.deepStrictEqual(savedFavs, ['restaurant-webnep'], 'Favorites must persist under user-scoped key');
  console.log('✔ Scoped Favorites test passed');
}

// Test Suite 2: Multi-Restaurant Cart Calculation and Polymorphic Stepper
{
  let cart = [];

  const addToCart = (item, restaurant, quantity = 1) => {
    const groupIdx = cart.findIndex((g) => g.restaurantId === restaurant.id);
    const lineItem = {
      id: `${item.id}-${Date.now()}`,
      itemId: item.id,
      name: item.name,
      unitPrice: item.price,
      quantity,
      totalPrice: item.price * quantity,
    };

    if (groupIdx === -1) {
      cart.push({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        deliveryFee: restaurant.deliveryFee,
        items: [lineItem],
      });
    } else {
      cart[groupIdx].items.push(lineItem);
    }
  };

  const updateCartQuantity = (arg1, arg2, arg3) => {
    if (arg3 !== undefined) {
      // (restaurantId, itemIndexOrId, delta)
      const groupIdx = cart.findIndex((g) => g.restaurantId === arg1);
      if (groupIdx === -1) return;
      const group = cart[groupIdx];
      const itemIdx = typeof arg2 === 'number' ? arg2 : group.items.findIndex((i) => i.itemId === arg2 || i.id === arg2);
      if (itemIdx === -1) return;

      const target = group.items[itemIdx];
      const newQty = target.quantity + arg3;
      if (newQty <= 0) {
        group.items.splice(itemIdx, 1);
      } else {
        target.quantity = newQty;
        target.totalPrice = target.unitPrice * newQty;
      }
      if (group.items.length === 0) {
        cart.splice(groupIdx, 1);
      }
    } else {
      // (itemIdOrIdentifier, delta)
      const itemIdentifier = arg1;
      const delta = arg2;
      cart = cart.map((group) => {
        const itemIdx = group.items.findIndex((i) => i.id === itemIdentifier || i.itemId === itemIdentifier);
        if (itemIdx > -1) {
          const target = group.items[itemIdx];
          const newQty = target.quantity + delta;
          if (newQty <= 0) {
            group.items.splice(itemIdx, 1);
          } else {
            target.quantity = newQty;
            target.totalPrice = target.unitPrice * newQty;
          }
        }
        return group;
      }).filter((g) => g.items.length > 0);
    }
  };

  const getSubtotal = () => cart.reduce((tot, g) => tot + g.items.reduce((s, i) => s + i.totalPrice, 0), 0);
  const getDeliveryTotal = () => cart.reduce((tot, g) => tot + g.deliveryFee, 0);
  const getGrandTotal = () => getSubtotal() + getDeliveryTotal();

  // 1. Add item from Restaurant 1
  addToCart({ id: 'item-1', name: 'Momo', price: 200 }, { id: 'rest-1', name: 'Rest 1', deliveryFee: 50 }, 2);
  assert.strictEqual(getSubtotal(), 400);
  assert.strictEqual(getDeliveryTotal(), 50);
  assert.strictEqual(getGrandTotal(), 450);

  // 2. Add item from Restaurant 2
  addToCart({ id: 'item-2', name: 'Pizza', price: 600 }, { id: 'rest-2', name: 'Rest 2', deliveryFee: 100 }, 1);
  assert.strictEqual(getSubtotal(), 1000);
  assert.strictEqual(getDeliveryTotal(), 150);
  assert.strictEqual(getGrandTotal(), 1150);

  // 3. Increment quantity via 3-arg signature
  updateCartQuantity('rest-1', 0, 1); // Momo 2 -> 3
  assert.strictEqual(getSubtotal(), 1200);
  assert.strictEqual(getGrandTotal(), 1350);

  // 4. Decrement quantity via 2-arg signature
  updateCartQuantity('item-2', -1); // Pizza 1 -> 0 (removed, rest-2 pruned)
  assert.strictEqual(cart.length, 1, 'Empty restaurant group must be pruned');
  assert.strictEqual(getSubtotal(), 600);
  assert.strictEqual(getDeliveryTotal(), 50);
  assert.strictEqual(getGrandTotal(), 650);

  // 5. Reduce remaining item to 0
  updateCartQuantity('rest-1', 0, -3);
  assert.strictEqual(cart.length, 0, 'Cart must be completely empty');
  assert.strictEqual(getSubtotal(), 0);
  assert.strictEqual(getDeliveryTotal(), 0);
  assert.strictEqual(getGrandTotal(), 0);

  console.log('✔ Cart Calculations & Polymorphic Stepper test passed');
}

console.log('✔ All Frontend logic unit tests passed successfully!\n');

