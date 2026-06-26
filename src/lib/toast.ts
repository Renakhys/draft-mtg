export type ToastType = 'error' | 'success' | 'info';

type ShowFn = (message: string, type: ToastType) => void;

let _show: ShowFn = () => {};

export const toast = {
  /** Registrato dal ToastProvider al mount — non chiamare direttamente. */
  _register: (fn: ShowFn) => { _show = fn; },

  error: (message: string) => _show(message, 'error'),
  success: (message: string) => _show(message, 'success'),
  info: (message: string) => _show(message, 'info'),
};
