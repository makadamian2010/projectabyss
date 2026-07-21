import { useAbyssStore } from '../store/useAbyssStore';

export function ToastNotifications() {
  const toasts = useAbyssStore(s => s.toasts);
  
  return (
    <div className="fixed top-40 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast, index) => (
        <div
          key={toast.id}
          className="holo-panel px-4 py-2 text-sm font-mono text-[#00E5FF] holo-text animate-slide-in-right"
          style={{
            animationDelay: `${index * 50}ms`,
          }}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
