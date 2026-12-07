import { useContext } from 'react';
import { CustomerFeedbackContext } from '../context/feedbackContext';

const FALLBACK_FEEDBACK = {
  toasts: [],
  addToast: () => null,
  dismissToast: () => {},
  clearToasts: () => {},
  showSuccess: () => null,
  showError: () => null,
  showWarning: () => null,
  showInfo: () => null,
  confirm: () => Promise.resolve(false),
  confirmState: null,
  resolveConfirm: () => {},
};

export function useCustomerFeedback() {
  return useContext(CustomerFeedbackContext) || FALLBACK_FEEDBACK;
}

export default useCustomerFeedback;
