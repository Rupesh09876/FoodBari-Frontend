import React, { useState, useEffect, useRef } from 'react';
import {
  UtensilsCrossed,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
  X,
  Filter,
  Camera,
  UploadCloud,
  Image as ImageIcon,
  RotateCcw
} from 'lucide-react';
import RestaurantLayout from '../../components/restaurant/RestaurantLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { restaurantMenuService } from '../../services/restaurantMenuService';
import { useToast } from '../../context/ToastContext';

export default function RestaurantMenu() {
  const { 
    categories, 
    menuItems, 
    loadMenuData, 
    isLoadingMenu,
    uploadMenuItemImage,
    removeMenuItemImage
  } = useRestaurant();
  const { showToast } = useToast();

  const fileInputRef = useRef(null);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Add/Edit Dish Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [itemAvailable, setItemAvailable] = useState(true);
  
  // Image state in modal
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  const [isRemovingImage, setIsRemovingImage] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setItemName('');
    setItemCategory(categories[0]?.id || '');
    setItemPrice('');
    setItemDescription('');
    setItemAvailable(true);
    setSelectedImageFile(null);
    setPreviewImageUrl(null);
    setExistingImageUrl(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.categoryId);
    setItemPrice(String(item.price));
    setItemDescription(item.description || '');
    setItemAvailable(Boolean(item.isAvailable));
    setSelectedImageFile(null);
    setPreviewImageUrl(null);
    setExistingImageUrl(item.imageUrl || item.image || null);
    setIsModalOpen(true);
  };

  // Handle local image file picker
  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Only JPG, PNG, and WebP images are allowed.', 'error');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size exceeds 5MB limit.', 'error');
      e.target.value = '';
      return;
    }

    setSelectedImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewImageUrl(objectUrl);
  };

  // Clean up object URL when modal unmounts or changes
  useEffect(() => {
    return () => {
      if (previewImageUrl) {
        URL.revokeObjectURL(previewImageUrl);
      }
    };
  }, [previewImageUrl]);

  // Handle removing existing image directly in edit modal
  const handleRemoveExistingImage = async () => {
    if (!editingItem) return;
    if (!window.confirm('Are you sure you want to remove the image for this dish?')) return;
    
    setIsRemovingImage(true);
    try {
      await removeMenuItemImage(editingItem.id);
      setExistingImageUrl(null);
      setPreviewImageUrl(null);
      setSelectedImageFile(null);
      await loadMenuData();
    } catch (err) {
      // Handled in context
    } finally {
      setIsRemovingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!itemCategory) {
      showToast('Please create or select a category first', 'error');
      return;
    }
    const numPrice = parseFloat(itemPrice);
    if (isNaN(numPrice) || numPrice < 0) {
      showToast('Please enter a valid price', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      let savedItemId = editingItem?.id;

      if (editingItem) {
        await restaurantMenuService.updateMenuItem(editingItem.id, {
          categoryId: itemCategory,
          name: itemName.trim(),
          price: numPrice,
          description: itemDescription.trim() || null,
          isAvailable: itemAvailable,
        });
        showToast('Dish details updated successfully', 'success');
      } else {
        const created = await restaurantMenuService.createMenuItem({
          categoryId: itemCategory,
          name: itemName.trim(),
          price: numPrice,
          description: itemDescription.trim(),
          isAvailable: itemAvailable,
        });
        savedItemId = created.menuItem?.id || created.id;
        showToast('Dish created successfully in menu', 'success');
      }

      // If an image file was selected, upload it
      if (selectedImageFile && savedItemId) {
        try {
          await uploadMenuItemImage(savedItemId, selectedImageFile);
        } catch (uploadErr) {
          showToast(uploadErr.message || 'Dish saved, but image upload failed', 'error');
        }
      }

      setIsModalOpen(false);
      await loadMenuData();
    } catch (err) {
      showToast(err.message || 'Operation failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this dish from the menu?')) return;
    try {
      await restaurantMenuService.deleteMenuItem(itemId);
      showToast('Dish deleted successfully', 'success');
      await loadMenuData();
    } catch (err) {
      if (err.code === 'MENU_ITEM_HAS_HISTORICAL_ORDERS' || err.status === 409) {
        const markUnavailable = window.confirm(
          'This dish cannot be deleted because it is part of historical customer orders (required for billing and audit records).\n\nWould you like to mark it as "Unavailable" instead so customers cannot order it?'
        );
        if (markUnavailable) {
          try {
            await restaurantMenuService.toggleAvailability(itemId, false);
            showToast('Dish marked as Unavailable', 'success');
            await loadMenuData();
          } catch (toggleErr) {
            showToast(toggleErr.message || 'Failed to update availability', 'error');
          }
        }
      } else {
        showToast(err.message || 'Failed to delete dish', 'error');
      }
    }
  };

  const filteredItems = menuItems.filter((item) => {
    if (selectedCategory && item.categoryId !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.name?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <RestaurantLayout
      title="Menu & Dish Management"
      subtitle="Configure dishes, food photography, pricing, dietary descriptions, and real-time kitchen availability."
    >
      <div className="space-y-6">
        {/* Top Control Bar */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3 w-full sm:w-auto flex-1">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search dishes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
            >
              <option value="">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1.5 shrink-0 cursor-pointer"
          >
            <Plus size={15} />
            <span>Add New Dish</span>
          </button>
        </div>

        {/* Menu Items Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-base text-slate-900">
              Kitchen Dishes Catalog ({filteredItems.length})
            </h3>
          </div>

          {isLoadingMenu ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading dishes catalog...</div>
          ) : filteredItems.length === 0 ? (
            <div className="py-20 text-center space-y-3 border-dashed rounded-2xl mx-6 my-6 border border-slate-200">
              <UtensilsCrossed size={36} className="mx-auto text-slate-300" />
              <h4 className="text-sm font-bold text-slate-800">No Dishes Found</h4>
              <p className="text-xs text-slate-400">
                {categories.length === 0
                  ? 'Please create a dish category first before adding menu items.'
                  : 'Click "Add New Dish" above to populate your restaurant menu.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Photo</th>
                    <th className="py-3 px-5">Dish Name & Description</th>
                    <th className="py-3 px-5">Category</th>
                    <th className="py-3 px-5">Price (NPR)</th>
                    <th className="py-3 px-5">Kitchen Availability</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => {
                    const cat = categories.find((c) => c.id === item.categoryId);
                    const itemImg = item.imageUrl || item.image;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Food Image Thumbnail */}
                        <td className="py-3.5 px-5">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            {itemImg ? (
                              <img
                                src={itemImg}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300">
                                <ImageIcon size={18} />
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-5">
                          <span className="font-bold text-slate-900 text-sm block">{item.name}</span>
                          {item.description && (
                            <span className="text-[11px] text-slate-400 block max-w-md truncate">
                              {item.description}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                            {cat?.name || 'Unassigned'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 font-black text-slate-900 text-sm">
                          Rs. {Number(item.price).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              item.isAvailable
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {item.isAvailable ? 'Available' : 'Sold Out'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                            title="Edit Dish & Photo"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                            title="Delete Dish"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Dish Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scaleUp max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {editingItem ? 'Edit Menu Dish' : 'Add New Menu Dish'}
                </h3>
                <p className="text-xs text-slate-400">
                  Set dish specifications, price, availability, and high-resolution food photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              
              {/* FOOD ITEM IMAGE SECTION */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <label className="block font-bold text-slate-800">Dish Food Photo</label>
                
                <div className="flex items-center space-x-4">
                  {/* Image Preview Box */}
                  <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 overflow-hidden shrink-0 relative group">
                    {previewImageUrl ? (
                      <img
                        src={previewImageUrl}
                        alt="Dish preview"
                        className="w-full h-full object-cover"
                      />
                    ) : existingImageUrl ? (
                      <img
                        src={existingImageUrl}
                        alt="Existing dish"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                        <ImageIcon size={22} />
                        <span className="text-[9px] font-bold text-slate-400 mt-1">No Image</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 flex-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageFileChange}
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Camera size={13} />
                        <span>
                          {previewImageUrl 
                            ? 'Change Selected' 
                            : existingImageUrl 
                            ? 'Replace Photo' 
                            : 'Select Photo'}
                        </span>
                      </button>

                      {editingItem && existingImageUrl && !previewImageUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveExistingImage}
                          disabled={isRemovingImage}
                          className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs cursor-pointer"
                        >
                          {isRemovingImage ? 'Removing...' : 'Remove Photo'}
                        </button>
                      )}

                      {previewImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedImageFile(null);
                            setPreviewImageUrl(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="text-xs font-bold text-slate-500 hover:text-slate-800 px-1"
                        >
                          Clear Selection
                        </button>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-400">
                      JPG, PNG, or WebP up to 5MB. Clear, vibrant food photography boosts sales.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Dish Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chicken Momo, Veg Thali"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Category *</label>
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Price (NPR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="e.g. 250.00"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Ingredients, preparation details, spice level..."
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="dishAvailable"
                  checked={itemAvailable}
                  onChange={(e) => setItemAvailable(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="dishAvailable" className="font-bold text-slate-700 cursor-pointer">
                  Available for Customer Ordering
                </label>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 rounded-xl text-slate-600 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50 cursor-pointer shadow-md shadow-emerald-600/20"
                >
                  {isSubmitting ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </RestaurantLayout>
  );
}
