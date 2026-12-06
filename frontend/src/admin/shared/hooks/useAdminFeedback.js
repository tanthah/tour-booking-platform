import { useContext } from 'react';
import { AdminFeedbackContext } from '../context/feedbackContext';

export function useAdminFeedback() {
  const ctx = useContext(AdminFeedbackContext);
  if (!ctx) {
    throw new Error('useAdminFeedback phải được sử dụng bên trong AdminFeedbackProvider');
  }
  return ctx;
}

export default useAdminFeedback;
