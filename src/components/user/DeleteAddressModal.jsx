import React, { useState } from 'react';
import { Trash2, X, Loader2 } from 'lucide-react';

export default function DeleteAddressModal({ address, onConfirm, onClose }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  if (!address) return null;

  const handleConfirm = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await onConfirm(address.id);
      onClose();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete address');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scale-up">
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
            <Trash2 size={20} />
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="text-slate-400 hover:text-slate-600 disabled:opacity-50 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-slate-900">
            Delete Address?
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Are you sure you want to delete <span className="font-bold text-slate-800">"{address.addressLine || address.label}"</span>
            {address.district ? ` in ${address.district}` : ''}?
          </p>
        </div>

        {deleteError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">
            {deleteError}
          </div>
        )}

        <div className="flex items-center justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            {isDeleting && <Loader2 size={13} className="animate-spin" />}
            <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
