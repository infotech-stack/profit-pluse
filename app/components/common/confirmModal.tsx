// src/components/common/ConfirmModal.tsx
'use client';
import { FiAlertTriangle, FiTrash2, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

export type ConfirmModalType = 'delete' | 'warning' | 'success' | 'info';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  type?: ConfirmModalType;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  type = 'warning',
  confirmText,
  cancelText = 'Cancel',
  isLoading = false
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const modalConfig = {
    delete: {
      icon: FiTrash2,
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      confirmButtonBg: 'bg-red-500 hover:bg-red-600',
      defaultConfirmText: 'Yes, Delete'
    },
    warning: {
      icon: FiAlertTriangle,
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      confirmButtonBg: 'bg-amber-500 hover:bg-amber-600',
      defaultConfirmText: 'Confirm'
    },
    success: {
      icon: FiCheckCircle,
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
      confirmButtonBg: 'bg-emerald-500 hover:bg-emerald-600',
      defaultConfirmText: 'Continue'
    },
    info: {
      icon: FiInfo,
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      confirmButtonBg: 'bg-blue-500 hover:bg-blue-600',
      defaultConfirmText: 'OK'
    }
  };

  const config = modalConfig[type];
  const Icon = config.icon;
  const finalConfirmText = confirmText || config.defaultConfirmText;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !isLoading) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-description"
    >
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl border border-slate-200 animate-in slide-in-from-bottom-4">
        {/* Close button */}
        <button
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Close"
        >
          <FiX className="w-5 h-5" />
        </button>

        <div className="p-6">
          {/* Icon and Title */}
          <div className="flex items-start gap-4 mb-4">
            <div className={`${config.iconBg} p-3 rounded-full`}>
              <Icon className={`${config.iconColor} w-6 h-6`} />
            </div>
            <div className="flex-1">
              <h3 
                id="confirm-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {title}
              </h3>
              <p 
                id="confirm-modal-description"
                className="text-slate-600 mt-1"
              >
                {description}
              </p>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className={`px-5 py-2.5 ${config.confirmButtonBg} text-white rounded-lg transition-colors font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                finalConfirmText
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}