import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  Store, 
  AlertCircle, 
  X,
  Bike
} from 'lucide-react';
import { useUserApp } from '../../context/AppContext';

export default function CartDrawer({ isOpen, onClose }) {
  const { 
    cart, 
    updateCartQuantity, 
    removeFromCart, 
    clearCart, 
    cartSubtotal, 
    deliveryFeesBreakdown, 
    totalDeliveryFees, 
    cartDiscount, 
    cartTotal,
    minOrderStatuses,
    allMinOrdersMet,
    totalFoodItemsCount
  } = useUserApp();

  const navigate = useNavigate();

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const drawerContent = (
    <div className="fixed inset-0 z-[9999] overflow-hidden">
      {/* Dimmed Overlay Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-out Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 z-[10000]">
        <aside className="w-screen max-w-md bg-white border-l border-slate-100 shadow-2xl flex flex-col justify-between animate-slide-left">
          
          {/* Header (Fixed) */}
          <div className="shrink-0 px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-[#FFF4ED] text-[#FF6500] flex items-center justify-center shrink-0">
                <ShoppingBag size={20} />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base leading-tight">Your Cart</h3>
                <p className="text-xs text-slate-400 font-medium">
                  {cart.length} {cart.length === 1 ? 'Restaurant' : 'Restaurants'} • {totalFoodItemsCount} Items
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-bold text-slate-400 hover:text-rose-600 px-2 py-1 transition-colors"
                >
                  Clear
                </button>
              )}
              <button 
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors"
                aria-label="Close cart drawer"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Cart Body (Independent Scrollable Container) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
            {cart.length === 0 ? (
              <div className="py-20 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-orange-50 text-[#FF6500] flex items-center justify-center mx-auto">
                  <ShoppingBag size={30} />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-lg">Your cart is empty</h4>
                  <p className="text-xs text-slate-500 font-medium mt-1 max-w-[220px] mx-auto leading-relaxed">
                    Add dishes from multiple restaurants into a single convenient order!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/restaurants');
                  }}
                  className="inline-block bg-[#FF6500] hover:bg-[#e05800] text-white text-xs font-bold px-6 py-2.5 rounded-2xl shadow-sm transition-all"
                >
                  Browse Restaurants
                </button>
              </div>
            ) : (
              <>
                {/* Multi-Restaurant Groups */}
                {cart.map((group) => {
                  const minStatus = minOrderStatuses.find(s => s.restaurantId === group.restaurantId);
                  const isMinMet = minStatus ? minStatus.meetsMinOrder : true;

                  return (
                    <div 
                      key={group.restaurantId} 
                      className="bg-slate-50/70 rounded-2xl p-4 border border-slate-200/70 space-y-3"
                    >
                      {/* Restaurant Group Header */}
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                        <div className="flex items-center space-x-2 min-w-0">
                          <Store size={15} className="text-[#FF6500] shrink-0" />
                          <h4 className="font-bold text-slate-900 text-xs truncate">
                            {group.restaurantName}
                          </h4>
                        </div>

                        <Link
                          to={`/restaurants/${group.slug || group.restaurantId}`}
                          onClick={onClose}
                          className="text-[11px] font-bold text-[#FF6500] hover:underline shrink-0"
                        >
                          + Add More
                        </Link>
                      </div>

                      {/* Minimum Order Warning */}
                      {!isMinMet && minStatus && (
                        <div className="flex items-center space-x-1.5 p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold">
                          <AlertCircle size={14} className="shrink-0 text-amber-500" />
                          <span>Add Rs. {minStatus.amountNeeded} more to reach min order (Rs. {group.minOrder}).</span>
                        </div>
                      )}

                      {/* Items in Restaurant Group */}
                      <div className="space-y-3 pt-1">
                        {group.items.map((item, idx) => (
                          <div 
                            key={item.id || idx} 
                            className="flex items-center justify-between gap-3 text-xs bg-white p-2.5 rounded-xl border border-slate-100 shadow-2xs"
                          >
                            <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                              <img 
                                src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=120&q=80'} 
                                alt={item.name} 
                                className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-100"
                              />
                              <div className="min-w-0 flex-1">
                                <h5 className="font-bold text-slate-900 text-xs truncate">{item.name}</h5>
                                <span className="text-[11px] text-slate-500 font-medium">Rs. {item.unitPrice} each</span>
                              </div>
                            </div>

                            {/* Stepper Controls */}
                            <div className="flex items-center space-x-1 bg-slate-50 px-1.5 py-1 rounded-xl border border-slate-200 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(group.restaurantId, idx, -1)}
                                className="w-6 h-6 rounded-lg bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors shadow-2xs"
                                aria-label="Decrease quantity"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="font-bold text-slate-900 text-xs w-5 text-center">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(group.restaurantId, idx, 1)}
                                className="w-6 h-6 rounded-lg bg-[#FF6500] hover:bg-[#e05800] text-white flex items-center justify-center transition-colors shadow-2xs"
                                aria-label="Increase quantity"
                              >
                                <Plus size={12} />
                              </button>
                            </div>

                            {/* Line Total & Remove Action */}
                            <div className="flex items-center space-x-2 shrink-0">
                              <span className="font-extrabold text-slate-900 text-xs min-w-[50px] text-right">
                                Rs. {item.totalPrice}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFromCart(group.restaurantId, idx)}
                                className="text-slate-300 hover:text-rose-600 p-1 rounded-lg transition-colors"
                                title="Remove item"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                    </div>
                  );
                })}

                {/* Delivery Fees Breakdown Card */}
                <div className="bg-white p-4 rounded-2xl border border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center space-x-1.5 pb-1 border-b border-slate-100 font-bold text-slate-900">
                    <Bike size={14} className="text-[#FF6500]" />
                    <span>Delivery Fees Breakdown</span>
                  </div>
                  {deliveryFeesBreakdown.map((df) => (
                    <div key={df.restaurantId} className="flex justify-between text-slate-600 text-[11px]">
                      <span className="truncate max-w-[200px]">{df.restaurantName}</span>
                      <span className="font-bold text-emerald-600">
                        {df.deliveryFee === 0 ? 'FREE' : `Rs. ${df.deliveryFee}`}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Footer Sticky Summary & Actions */}
          {cart.length > 0 && (
            <div className="shrink-0 px-6 py-4 border-t border-slate-100 bg-white space-y-3">
              <div className="space-y-1.5 text-xs font-semibold">
                <div className="flex justify-between text-slate-500">
                  <span>Food Subtotal</span>
                  <span className="font-bold text-slate-900">Rs. {cartSubtotal}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Total Delivery Fees</span>
                  <span className="font-bold text-emerald-600">
                    {totalDeliveryFees === 0 ? 'FREE' : `Rs. ${totalDeliveryFees}`}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                  <span>Grand Total</span>
                  <span className="text-[#FF6500] text-lg font-black">Rs. {cartTotal}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/cart');
                  }}
                  className="py-3 px-4 rounded-2xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors text-center"
                >
                  View Cart
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/checkout');
                  }}
                  className="py-3 px-4 rounded-2xl bg-[#FF6500] hover:bg-[#e05800] text-white text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <span>Checkout</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

        </aside>
      </div>
    </div>
  );

  return createPortal(drawerContent, document.body);
}
