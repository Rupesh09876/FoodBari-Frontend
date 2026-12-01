import React, { useState } from 'react';
import { MessageCircle, ExternalLink, Copy, Check, X, ShieldCheck, AlertCircle } from 'lucide-react';

export default function WhatsAppHandoffModal({ isOpen, onClose, order, whatsappUrl }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Safely extract phone and message from the authoritative backend URL
  let parsedPhone = null;
  let parsedMessage = null;

  if (whatsappUrl) {
    try {
      const urlObj = new URL(whatsappUrl);
      const cleanPath = urlObj.pathname.replace(/^\//, '');
      if (cleanPath) {
        parsedPhone = cleanPath.startsWith('+') ? cleanPath : `+${cleanPath}`;
      }
      const rawText = urlObj.searchParams.get('text');
      if (rawText) {
        // searchParams.get automatically decodes URL encoding including emojis
        parsedMessage = rawText;
      }
    } catch {
      // Malformed URL, handle gracefully without crashing
      parsedPhone = null;
      parsedMessage = null;
    }
  }

  const handleCopyMessage = async () => {
    const textToCopy = parsedMessage || `Order #${order?.id}`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Could not copy text to clipboard:', err);
    }
  };

  const orderShortId = order?.id ? order.id.slice(0, 8) : '------';
  const expectedAmount = order?.payment?.baseExpectedAmount ?? order?.totalAmount ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="whatsapp-modal-title"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <MessageCircle size={22} className="text-white" />
            </div>
            <div>
              <h3 id="whatsapp-modal-title" className="text-base font-extrabold tracking-tight">
                WhatsApp Payment Coordination
              </h3>
              <p className="text-xs text-emerald-100 font-medium">
                Order #{orderShortId} • FoodBari Official Support
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Order Snapshot Banner */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Payable Amount
              </span>
              <span className="text-xl font-black text-slate-900">
                NPR {expectedAmount}
              </span>
            </div>
            {parsedPhone && (
              <div className="text-right">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Support Number
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 inline-block">
                  {parsedPhone}
                </span>
              </div>
            )}
          </div>

          {/* Action Callout if URL exists */}
          {whatsappUrl ? (
            <div className="space-y-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold py-3.5 px-5 rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center space-x-2 transition-all"
              >
                <MessageCircle size={20} />
                <span>Open WhatsApp Chat Directly</span>
                <ExternalLink size={16} />
              </a>

              {/* Pre-filled Message Display */}
              {parsedMessage && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Pre-filled Coordination Message:</span>
                    <button
                      onClick={handleCopyMessage}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center space-x-1"
                    >
                      {copied ? (
                        <>
                          <Check size={14} className="text-emerald-600" />
                          <span className="text-emerald-600">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          <span>Copy Message</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-700 leading-relaxed break-words select-all">
                    {parsedMessage}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3 text-xs text-amber-800">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">WhatsApp Coordination link not available</p>
                <p className="mt-1 text-amber-700">
                  Please click "Pay & Confirm via WhatsApp" on the order page to generate the coordination link.
                </p>
              </div>
            </div>
          )}

          {/* Step-by-Step Instructions */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck size={16} className="text-emerald-600" />
              <span>How Prepayment Verification Works</span>
            </h4>
            
            <ol className="space-y-2.5 text-xs text-slate-600">
              <li className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0 text-[10px]">
                  1
                </span>
                <span>Open WhatsApp and send the pre-filled message with your Order ID reference.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0 text-[10px]">
                  2
                </span>
                <span>Our support team will share digital payment QR / details (eSewa, Khalti, or Mobile Banking).</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0 text-[10px]">
                  3
                </span>
                <span>Complete the transfer and send the payment slip/screenshot in the chat.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0 text-[10px]">
                  4
                </span>
                <span>Once verified by support, your order is immediately forwarded to restaurants for preparation!</span>
              </li>
            </ol>
          </div>

          <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl p-3.5 text-[11px] text-emerald-800 leading-relaxed space-y-1">
            <p className="font-extrabold flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-600" />
              <span>Privacy & Security Notice</span>
            </p>
            <p>
              The WhatsApp coordination text contains your order reference, contact details, delivery area, and ordered dishes. This information is transmitted directly to FoodBari's official support desk to verify your payment and dispatch your order.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors"
          >
            Return to Order Tracking
          </button>
        </div>
      </div>
    </div>
  );
}

