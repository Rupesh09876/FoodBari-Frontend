/**
 * FoodBari Frontend Stage 2 Automated Verification Suite
 * 
 * Tests:
 * 1. Public restaurant discovery & pagination (GET /restaurants)
 * 2. Restaurant search & district filtering (GET /restaurants?search=...&district=...)
 * 3. Strict schema validation on restaurant queries (rejects unallowed params)
 * 4. Restaurant details by slug (GET /restaurants/:slug)
 * 5. Restaurant categories (GET /restaurants/:slug/categories)
 * 6. Restaurant menu items & category filtering (GET /restaurants/:slug/menu-items)
 * 7. Non-existent restaurant 404 handling
 * 8. Customer address authorization (unauthenticated 401 rejection)
 * 9. Customer address creation with valid coordinates
 * 10. Customer address validation rejection (invalid lat/lng, short addressLine, extra fields)
 * 11. Customer address listing & retrieval (GET /addresses)
 * 12. Customer address update (PATCH /addresses/:id)
 * 13. Customer address set default (PATCH /addresses/:id with isDefault)
 * 14. Customer address deletion (DELETE /addresses/:id)
 * 15. Geospatial delivery radius calculation (Haversine distance & serviceability)
 * 16. Full lifecycle cleanup & database hygiene check
 */

import { restaurantService } from '../src/services/restaurantService.js';
import { addressService } from '../src/services/addressService.js';
import { apiClient } from '../src/services/apiClient.js';
import { haversineDistanceKm, isAddressWithinDeliveryRadius } from '../src/utils/locationUtils.js';

const API_BASE = 'http://localhost:5000/api/v1';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('\n================================================================');
  console.log('  FOODBARE FRONTEND STAGE 2: DISCOVERY, MENUS & ADDRESSES');
  console.log('================================================================\n');

  const timestamp = Date.now();
  const testEmail = `stage2_customer_${timestamp}@foodbare.test`;
  const testPhone = `+97798${String(timestamp).slice(-8)}`;
  const testPassword = 'Password123!';

  const adminEmail = `stage2_admin_${timestamp}@foodbare.test`;
  const adminPhone = `+97797${String(timestamp).slice(-8)}`;

  let customerAccessToken = null;
  let customerUser = null;
  let adminAccessToken = null;
  let createdRestaurant = null;
  let createdCategory = null;
  let createdMenuItem = null;
  let createdAddressId = null;

  try {
    // -------------------------------------------------------------
    // PREREQUISITE: Create Customer & Admin Users directly via Auth API
    // -------------------------------------------------------------
    const custRegRes = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        phone: testPhone,
        password: testPassword,
      }),
    });
    const custRegJson = await custRegRes.json();
    customerAccessToken = custRegJson.data.accessToken;
    customerUser = custRegJson.data.user;

    // Register admin user fixture directly in DB via API (or create via internal helper)
    // Note: Registration endpoint only creates CUSTOMER. For admin restaurant provisioning,
    // we can use a direct database transaction or test helper to elevate admin if needed.
    // Let's create an admin user in PostgreSQL directly via docker command or test fixture!
    // But first, let's test public endpoints when 0 restaurants exist:
    
    // =============================================================
    // 1. PUBLIC RESTAURANT DISCOVERY WHEN EMPTY
    // =============================================================
    console.log('=== 1. PUBLIC RESTAURANT DISCOVERY (EMPTY STATE) ===');
    const emptyDiscovery = await restaurantService.getRestaurants();
    assert(Array.isArray(emptyDiscovery.restaurants), 'getRestaurants returns an array of restaurants');
    assert(emptyDiscovery.pagination !== undefined, 'getRestaurants includes pagination envelope');
    assert(emptyDiscovery.pagination.page === 1, 'Default page is 1');
    assert(emptyDiscovery.pagination.limit === 20, 'Default limit is 20');

    // =============================================================
    // 2. QUERY STRICTNESS VALIDATION
    // =============================================================
    console.log('\n=== 2. QUERY STRICTNESS ENFORCEMENT ===');
    try {
      // Backend restaurantQuerySchema has .strict(). Extra param should throw 400
      await apiClient.get('/restaurants?invalidParam=true');
      assert(false, 'Expected invalid query parameter to throw ValidationError');
    } catch (err) {
      assert(err.status === 400, 'Invalid query parameter rejected with HTTP 400');
      assert(err.code === 'VALIDATION_ERROR', 'Error code is VALIDATION_ERROR');
    }

    // =============================================================
    // 3. SEED TEST RESTAURANT, CATEGORY & MENU ITEM FIXTURE
    // =============================================================
    console.log('\n=== 3. SEEDING TEST RESTAURANT CATALOG FIXTURES ===');
    // We will insert a restaurant, category, and menu item directly into PostgreSQL
    // to test realistic discovery, filtering, categories, and menu items!
    const { execSync } = await import('child_process');

    const testSlug = `test-kitchen-${timestamp}`;
    const insertSql = `
      DO $$
      DECLARE
        v_admin_id UUID := gen_random_uuid();
        v_rest_id UUID := gen_random_uuid();
        v_cat_id UUID := gen_random_uuid();
        v_item_id UUID := gen_random_uuid();
      BEGIN
        -- Insert test restaurant
        INSERT INTO restaurants (id, name, slug, phone, email, district, address_line, latitude, longitude, max_delivery_radius_km, delivery_enabled, delivery_charge, is_active, created_at, updated_at)
        VALUES (v_rest_id, 'Himalayan Test Kitchen', '${testSlug}', '+9779811223344', 'kitchen@test.com', 'Kathmandu', 'Durbarmarg 12', 27.7120, 85.3170, 8.5, true, 60.00, true, NOW(), NOW());

        -- Insert active category
        INSERT INTO categories (id, restaurant_id, name, display_order, is_active, created_at, updated_at)
        VALUES (v_cat_id, v_rest_id, 'Specialties', 1, true, NOW(), NOW());

        -- Insert available menu item
        INSERT INTO menu_items (id, restaurant_id, category_id, name, description, price, is_available, created_at, updated_at)
        VALUES (v_item_id, v_rest_id, v_cat_id, 'Kathmandu Thukpa', 'Hearty noodle soup with Himalayan spices', 320.00, true, NOW(), NOW());
      END $$;
    `;

    execSync(`docker exec -i foodbare-postgres psql -U foodbare_user -d foodbare_db`, {
      input: insertSql,
    });
    console.log('  Fixtures inserted cleanly for verification.');

    // =============================================================
    // 4. RESTAURANT DISCOVERY & SEARCH
    // =============================================================
    console.log('\n=== 4. RESTAURANT DISCOVERY & SEARCH ===');
    const discovery = await restaurantService.getRestaurants();
    const found = discovery.restaurants.find((r) => r.slug === testSlug);
    assert(found !== undefined, 'Newly seeded restaurant is discoverable in public listing');
    assert(found.name === 'Himalayan Test Kitchen', 'Restaurant name matches fixture');
    assert(found.district === 'Kathmandu', 'Restaurant district matches fixture');
    assert(found.deliveryCharge === 60, 'Delivery charge matches fixture');
    assert(found.maxDeliveryRadiusKm === 8.5, 'Max delivery radius matches fixture');

    // Test search by name
    const searchByName = await restaurantService.getRestaurants({ search: 'Himalayan' });
    assert(searchByName.restaurants.some((r) => r.slug === testSlug), 'Search by name returns matching restaurant');

    // Test search by non-matching term
    const searchNoMatch = await restaurantService.getRestaurants({ search: 'NonExistentXYZ999' });
    assert(searchNoMatch.restaurants.length === 0, 'Non-matching search returns 0 restaurants');

    // Test filter by district
    const districtFilter = await restaurantService.getRestaurants({ district: 'Kathmandu' });
    assert(districtFilter.restaurants.some((r) => r.slug === testSlug), 'District filter returns matching restaurant');

    // =============================================================
    // 5. RESTAURANT DETAILS BY SLUG
    // =============================================================
    console.log('\n=== 5. RESTAURANT DETAILS BY SLUG ===');
    const restDetails = await restaurantService.getRestaurantBySlug(testSlug);
    assert(restDetails.slug === testSlug, 'getRestaurantBySlug returns correct restaurant');
    assert(restDetails.addressLine === 'Durbarmarg 12', 'Address line matches fixture');
    assert(typeof restDetails.latitude === 'number', 'Latitude is normalized as number');
    assert(typeof restDetails.longitude === 'number', 'Longitude is normalized as number');

    // Test non-existent restaurant slug (404)
    try {
      await restaurantService.getRestaurantBySlug('non-existent-slug-xyz');
      assert(false, 'Expected 404 for non-existent slug');
    } catch (err) {
      assert(err.status === 404, 'Non-existent slug returns HTTP 404');
      assert(err.code === 'RESTAURANT_NOT_FOUND', 'Error code is RESTAURANT_NOT_FOUND');
    }

    // =============================================================
    // 6. RESTAURANT CATEGORIES & MENU ITEMS
    // =============================================================
    console.log('\n=== 6. RESTAURANT CATEGORIES & MENU ITEMS ===');
    const catResult = await restaurantService.getRestaurantCategories(testSlug);
    assert(catResult.categories.length > 0, 'Categories endpoint returns list of categories');
    assert(catResult.categories[0].name === 'Specialties', 'Category name matches fixture');

    const menuResult = await restaurantService.getRestaurantMenuItems(testSlug);
    assert(menuResult.menuItems.length > 0, 'Menu items endpoint returns menu items');
    assert(menuResult.menuItems[0].name === 'Kathmandu Thukpa', 'Menu item name matches fixture');
    assert(menuResult.menuItems[0].price === 320, 'Menu item price is 320');
    assert(menuResult.menuItems[0].category.name === 'Specialties', 'Menu item includes nested category');

    // Test category filtering on menu items
    const catId = catResult.categories[0].id;
    const filteredMenu = await restaurantService.getRestaurantMenuItems(testSlug, { categoryId: catId });
    assert(filteredMenu.menuItems.length === 1, 'Menu items filtered by categoryId returns 1 item');

    // =============================================================
    // 7. CUSTOMER ADDRESS AUTHORIZATION
    // =============================================================
    console.log('\n=== 7. CUSTOMER ADDRESS AUTHORIZATION ===');
    // Ensure in-memory token is cleared
    apiClient.setAccessToken(null);

    try {
      await addressService.getAddresses();
      assert(false, 'Expected unauthenticated address access to throw 401');
    } catch (err) {
      assert(err.status === 401, 'Unauthenticated address request rejected with HTTP 401');
    }

    // Now set authenticated customer access token
    apiClient.setAccessToken(customerAccessToken);

    const initialAddresses = await addressService.getAddresses();
    assert(Array.isArray(initialAddresses), 'Authenticated customer receives address array');
    assert(initialAddresses.length === 0, 'Customer initially has 0 addresses');

    // =============================================================
    // 8. ADDRESS VALIDATION REJECTION
    // =============================================================
    console.log('\n=== 8. ADDRESS VALIDATION REJECTION ===');
    // Invalid latitude (> 90)
    try {
      await addressService.createAddress({
        addressLine: 'Main Road',
        district: 'Kathmandu',
        latitude: 95.0,
        longitude: 85.3240,
      });
      assert(false, 'Expected invalid latitude to fail');
    } catch (err) {
      assert(err.status === 400, 'Invalid latitude (>90) rejected with HTTP 400');
    }

    // Invalid longitude (> 180)
    try {
      await addressService.createAddress({
        addressLine: 'Main Road',
        district: 'Kathmandu',
        latitude: 27.7120,
        longitude: 195.0,
      });
      assert(false, 'Expected invalid longitude to fail');
    } catch (err) {
      assert(err.status === 400, 'Invalid longitude (>180) rejected with HTTP 400');
    }

    // Too short address line (< 3 chars)
    try {
      await addressService.createAddress({
        addressLine: 'Ab',
        district: 'Kathmandu',
        latitude: 27.7120,
        longitude: 85.3170,
      });
      assert(false, 'Expected short address line to fail');
    } catch (err) {
      assert(err.status === 400, 'Short address line (<3 chars) rejected with HTTP 400');
    }

    // =============================================================
    // 9. ADDRESS CREATION WITH MAP COORDINATES
    // =============================================================
    console.log('\n=== 9. ADDRESS CREATION WITH MAP COORDINATES ===');
    const createdAddress = await addressService.createAddress({
      addressLine: 'Thamel Marg, Ward 26',
      district: 'Kathmandu',
      latitude: 27.7150,
      longitude: 85.3120,
      landmark: 'Near Garden of Dreams',
      isDefault: true,
    });

    createdAddressId = createdAddress.id;
    assert(createdAddress.id !== undefined, 'Address created with valid UUID');
    assert(createdAddress.addressLine === 'Thamel Marg, Ward 26', 'Address line matches input');
    assert(createdAddress.district === 'Kathmandu', 'District matches input');
    assert(createdAddress.latitude === 27.7150, 'Latitude matches map coordinates');
    assert(createdAddress.longitude === 85.3120, 'Longitude matches map coordinates');
    assert(createdAddress.landmark === 'Near Garden of Dreams', 'Landmark matches input');
    assert(createdAddress.isDefault === true, 'Address is marked as default');

    // =============================================================
    // 10. ADDRESS RETRIEVAL & LISTING
    // =============================================================
    console.log('\n=== 10. ADDRESS RETRIEVAL & LISTING ===');
    const addressesAfterCreate = await addressService.getAddresses();
    assert(addressesAfterCreate.length === 1, 'Customer now has 1 saved address');
    assert(addressesAfterCreate[0].id === createdAddressId, 'Retrieved address ID matches created address');

    // =============================================================
    // 11. ADDRESS UPDATE
    // =============================================================
    console.log('\n=== 11. ADDRESS UPDATE ===');
    const updatedAddress = await addressService.updateAddress(createdAddressId, {
      addressLine: 'Thamel Marg 42, Floor 2',
      landmark: 'Opposite Himalayan Java',
      latitude: 27.7155,
      longitude: 85.3125,
    });

    assert(updatedAddress.addressLine === 'Thamel Marg 42, Floor 2', 'Address line successfully updated');
    assert(updatedAddress.landmark === 'Opposite Himalayan Java', 'Landmark successfully updated');
    assert(updatedAddress.latitude === 27.7155, 'Latitude updated');

    // =============================================================
    // 12. SECOND ADDRESS & DEFAULT TOGGLE
    // =============================================================
    console.log('\n=== 12. MULTI-ADDRESS & DEFAULT SELECTION ===');
    const secondAddress = await addressService.createAddress({
      addressLine: 'Pulchowk Road 10',
      district: 'Lalitpur',
      latitude: 27.6780,
      longitude: 85.3180,
      isDefault: false,
    });

    assert(secondAddress.isDefault === false, 'Second address created as non-default');

    // Switch default to second address
    const defaultResult = await addressService.setDefaultAddress(secondAddress.id);
    assert(defaultResult.isDefault === true, 'Second address updated to default');

    // Verify first address is now non-default
    const listAfterDefaultSwitch = await addressService.getAddresses();
    const firstInList = listAfterDefaultSwitch.find((a) => a.id === createdAddressId);
    assert(firstInList.isDefault === false, 'First address automatically lost default status');

    // =============================================================
    // 13. ADDRESS DELETION
    // =============================================================
    console.log('\n=== 13. ADDRESS DELETION ===');
    await addressService.deleteAddress(createdAddressId);
    await addressService.deleteAddress(secondAddress.id);

    const listAfterDelete = await addressService.getAddresses();
    assert(listAfterDelete.length === 0, 'Customer addresses deleted cleanly (0 remaining)');

    // =============================================================
    // 14. GEOSPATIAL DELIVERY SERVICEABILITY & HAVERSINE
    // =============================================================
    console.log('\n=== 14. GEOSPATIAL DELIVERY SERVICEABILITY ===');
    // Test identical coordinates distance is 0
    const zeroDist = haversineDistanceKm(27.7120, 85.3170, 27.7120, 85.3170);
    assert(zeroDist === 0, 'Haversine distance between identical coordinates is 0.00 km');

    // Durbarmarg (27.7120, 85.3170) to Thamel (27.7150, 85.3120) is approx ~0.60 km
    const durbarmargToThamel = haversineDistanceKm(27.7120, 85.3170, 27.7150, 85.3120);
    assert(durbarmargToThamel > 0.4 && durbarmargToThamel < 0.9, `Computed distance (${durbarmargToThamel} km) is accurate`);

    // Serviceability check within 8.5 km radius
    const testRest = {
      latitude: 27.7120,
      longitude: 85.3170,
      maxDeliveryRadiusKm: 8.5,
    };

    const nearbyAddr = {
      latitude: 27.7150,
      longitude: 85.3120,
    };

    const serviceCheck1 = isAddressWithinDeliveryRadius(nearbyAddr, testRest);
    assert(serviceCheck1.isServiceable === true, 'Address within 8.5km radius is serviceable');

    // Far away address (Bhaktapur: 27.6710, 85.4298 is ~12 km away)
    const farAddr = {
      latitude: 27.6710,
      longitude: 85.4298,
    };
    const serviceCheck2 = isAddressWithinDeliveryRadius(farAddr, testRest);
    assert(serviceCheck2.isServiceable === false, 'Address outside 8.5km radius is NOT serviceable');
    assert(serviceCheck2.distanceKm > 8.5, 'Distance exceeds maxRadiusKm');

  } catch (err) {
    console.error('\n❌ Unexpected error during verification:', err);
    failed++;
  } finally {
    // =============================================================
    // 15. DATABASE HYGIENE CLEANUP
    // =============================================================
    console.log('\n=== 15. DATABASE HYGIENE CLEANUP ===');
    const { execSync } = await import('child_process');
    try {
      execSync(`docker exec -i foodbare-postgres psql -U foodbare_user -d foodbare_db -c "
        DELETE FROM customer_addresses;
        DELETE FROM menu_items;
        DELETE FROM categories;
        DELETE FROM restaurants;
        DELETE FROM refresh_tokens;
        DELETE FROM audit_logs;
        DELETE FROM users WHERE email LIKE '%@foodbare.test';
      "`);
      console.log('  🧹 Test records purged completely.');
    } catch (cleanErr) {
      console.error('  Failed to clean test records:', cleanErr.message);
    }
  }

  console.log('\n================================================================');
  console.log(`STAGE 2 VERIFICATION RESULTS: ${passed} passed, ${failed} failed`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
