import { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export function ImageLightbox({ images = [], currentIndex = 0, onClose, onNavigate }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowLeft' && currentIndex > 0) onNavigate?.(currentIndex - 1);
      if (e.key === 'ArrowRight' && currentIndex < images.length - 1) onNavigate?.(currentIndex + 1);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, images.length, onClose, onNavigate]);

  if (!images.length) return null;
  const current = images[currentIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image preview lightbox"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close lightbox"
        className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
      >
        <X className="h-5 w-5" />
      </button>

      {currentIndex > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate?.(currentIndex - 1);
          }}
          aria-label="Previous image"
          className="absolute left-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      <div className="max-h-[85vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <img
          src={current}
          alt={`Preview ${currentIndex + 1}`}
          className="max-h-[80vh] w-auto rounded-xl object-contain shadow-2xl"
        />
        <p className="mt-2 text-center text-xs text-slate-300">
          Image {currentIndex + 1} of {images.length} (Press Esc to close)
        </p>
      </div>

      {currentIndex < images.length - 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate?.(currentIndex + 1);
          }}
          aria-label="Next image"
          className="absolute right-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
