import React from 'react';
import { Routes, Route, useLocation, Navigate, useParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Context Providers
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppProvider } from './context/AppContext';
import CartConflictModal from './components/user/CartConflictModal';

// Public Pages
import Home from './pages/Home';
import About from './pages/About';
import Feedback from './pages/Feedback';
import Login from './pages/Login';
import Register from './pages/Register';

// User Application Pages
import UserDashboard from './pages/user/UserDashboard';
import BrowseRestaurants from './pages/user/BrowseRestaurants';
import RestaurantDetail from './pages/user/RestaurantDetail';
import CartPage from './pages/user/CartPage';
import CheckoutPage from './pages/user/CheckoutPage';
import MyOrders from './pages/user/MyOrders';
import OrderTracking from './pages/user/OrderTracking';
import FavoritesPage from './pages/user/FavoritesPage';
import AddressesPage from './pages/user/AddressesPage';
import ProfilePage from './pages/user/ProfilePage';

// Admin Portal Pages & Guards
import AdminRoute from './components/admin/AdminRoute';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPayments from './pages/admin/AdminPayments';
import AdminOrders from './pages/admin/AdminOrders';
import AdminRefunds from './pages/admin/AdminRefunds';
import AdminRestaurants from './pages/admin/AdminRestaurants';

// Restaurant Portal Pages, Guards & Context
import { RestaurantProvider } from './context/RestaurantContext';
import RestaurantRoute from './components/restaurant/RestaurantRoute';
import RestaurantDashboard from './pages/restaurant/RestaurantDashboard';
import KitchenOrders from './pages/restaurant/KitchenOrders';
import RestaurantMenu from './pages/restaurant/RestaurantMenu';
import RestaurantCategories from './pages/restaurant/RestaurantCategories';
import RestaurantProfile from './pages/restaurant/RestaurantProfile';
import RestaurantLocation from './pages/restaurant/RestaurantLocation';

// Protected Route Component
function ProtectedRoute({ children, allowedRoles = ['CUSTOMER'] }) {
  const { isAuthenticated, isLoading, currentUser } = useAuth();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-3">
        <div className="w-10 h-10 border-4 border-[#FF6500] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-slate-400 font-medium">Verifying session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  if (
    currentUser?.role === 'RESTAURANT_OWNER' ||
    currentUser?.role === 'RESTAURANT_MANAGER'
  ) {
    return <Navigate to="/restaurant" replace />;
  }

  if (currentUser && allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Redirect logged-in users visiting /login or /register
function AuthPageGuard({ children }) {
  const { isAuthenticated, isLoading, currentUser } = useAuth();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-3">
        <div className="w-10 h-10 border-4 border-[#FF6500] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-xs text-slate-400 font-medium">Verifying session...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    if (currentUser?.role === 'ADMIN') {
      return <Navigate to="/admin" replace />;
    }
    if (
      currentUser?.role === 'RESTAURANT_OWNER' ||
      currentUser?.role === 'RESTAURANT_MANAGER'
    ) {
      return <Navigate to="/restaurant" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

// Graceful redirect for obsolete order-tracking paths to authoritative /orders/:orderId
function OrderTrackingRedirect() {
  const { orderId } = useParams();
  return <Navigate to={orderId ? `/orders/${orderId}` : '/orders'} replace />;
}

function MainAppContent() {
  const location = useLocation();

  const isUserRoute = [
    '/dashboard',
    '/restaurants',
    '/cart',
    '/checkout',
    '/orders',
    '/order-tracking',
    '/favorites',
    '/addresses',
    '/profile'
  ].some(path => location.pathname.startsWith(path));

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isRestaurantRoute = location.pathname.startsWith('/restaurant');
  const isAuthPage = ['/login', '/register'].includes(location.pathname);
  const isPublicPage = !isUserRoute && !isAuthPage && !isAdminRoute && !isRestaurantRoute;

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans text-slate-800">
      {isPublicPage && <Navbar />}

      <div className="flex-grow">
        <Routes>
          {/* Public Landing Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/feedback" element={<Feedback />} />
          
          {/* Auth Routes */}
          <Route path="/login" element={<AuthPageGuard><Login /></AuthPageGuard>} />
          <Route path="/register" element={<AuthPageGuard><Register /></AuthPageGuard>} />

          {/* User Application Routes (Protected) */}
          <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
          <Route path="/restaurants" element={<ProtectedRoute><BrowseRestaurants /></ProtectedRoute>} />
          <Route path="/restaurants/:restaurantId" element={<ProtectedRoute><RestaurantDetail /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
          <Route path="/orders/:orderId" element={<ProtectedRoute><OrderTracking /></ProtectedRoute>} />
          {/* Obsolete order-tracking routes redirect cleanly to authoritative order details */}
          <Route path="/order-tracking/:orderId" element={<ProtectedRoute><OrderTrackingRedirect /></ProtectedRoute>} />
          <Route path="/order-tracking" element={<ProtectedRoute><Navigate to="/orders" replace /></ProtectedRoute>} />
          <Route path="/favorites" element={<ProtectedRoute><FavoritesPage /></ProtectedRoute>} />
          <Route path="/addresses" element={<ProtectedRoute><AddressesPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

          {/* Admin Portal Routes (Admin Protected) */}
          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/payments" element={<AdminRoute><AdminPayments /></AdminRoute>} />
          <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
          <Route path="/admin/refunds" element={<AdminRoute><AdminRefunds /></AdminRoute>} />
          <Route path="/admin/restaurants" element={<AdminRoute><AdminRestaurants /></AdminRoute>} />

          {/* Restaurant Portal Routes (Kitchen Staff Protected) */}
          <Route path="/restaurant" element={<RestaurantRoute><RestaurantDashboard /></RestaurantRoute>} />
          <Route path="/restaurant/orders" element={<RestaurantRoute><KitchenOrders /></RestaurantRoute>} />
          <Route path="/restaurant/menu" element={<RestaurantRoute><RestaurantMenu /></RestaurantRoute>} />
          <Route path="/restaurant/categories" element={<RestaurantRoute><RestaurantCategories /></RestaurantRoute>} />
          <Route path="/restaurant/profile" element={<RestaurantRoute><RestaurantProfile /></RestaurantRoute>} />
          <Route path="/restaurant/location" element={<RestaurantRoute><RestaurantLocation /></RestaurantRoute>} />
        </Routes>
      </div>

      <CartConflictModal />
      {isPublicPage && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppProvider>
          <RestaurantProvider>
            <MainAppContent />
          </RestaurantProvider>
        </AppProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
