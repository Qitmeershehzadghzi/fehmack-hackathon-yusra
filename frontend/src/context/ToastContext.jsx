import { createContext, useContext } from 'react';
import { Toaster, toast as hotToast } from 'react-hot-toast';

/**
 * Thin wrapper over react-hot-toast so every call site uses the same
 * `toast.success / toast.error / toast.info` API and design tokens.
 */
const toastApi = {
  show: (message, options) => hotToast(message, options),
  success: (message, options) => hotToast.success(message, options),
  error: (message, options) => hotToast.error(message, options),
  info: (message, options) => hotToast(message, options),
};

const ToastContext = createContext(toastApi);

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  return (
    <ToastContext.Provider value={toastApi}>
      {children}
      <Toaster
        position="top-right"
        gutter={10}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#ffffff',
            color: '#0f172a',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            boxShadow: '0 12px 32px -12px rgba(15, 23, 42, 0.28)',
            fontSize: '14px',
            fontWeight: 500,
            maxWidth: '420px',
          },
          success: { iconTheme: { primary: '#059669', secondary: '#ffffff' } },
          error: { iconTheme: { primary: '#e11d48', secondary: '#ffffff' } },
        }}
      />
    </ToastContext.Provider>
  );
}
