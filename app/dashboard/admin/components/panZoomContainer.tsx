import { useState, useRef, ReactNode, useEffect } from 'react';
import { FiPlus, FiMinus, FiMaximize, FiGrid, FiRefreshCw, FiMousePointer } from 'react-icons/fi';

interface PanZoomContainerProps {
  children: ReactNode;
}

export function PanZoomContainer({ children }: PanZoomContainerProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true); // Default to true for a technical look
  const containerRef = useRef<HTMLDivElement>(null);

  // Mouse handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    e.currentTarget.style.cursor = 'grabbing';
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (containerRef.current) containerRef.current.style.cursor = 'grab';
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      const newScale = Math.min(Math.max(scale + delta, 0.3), 3);
      setScale(newScale);
    }
  };

  const zoomIn = () => setScale(prev => Math.min(prev + 0.2, 3));
  const zoomOut = () => setScale(prev => Math.max(prev - 0.2, 0.3));
  const resetView = () => { setScale(1); setPosition({ x: 0, y: 0 }); };
  const fitToScreen = () => { 
    // Simplified fit to screen logic - in a real app, this would involve calculating bounds
    setScale(0.8); 
    setPosition({ x: 50, y: 50 }); 
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '0') { 
        e.preventDefault(); 
        resetView(); 
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '=') { 
        e.preventDefault(); 
        zoomIn(); 
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '-') { 
        e.preventDefault(); 
        zoomOut(); 
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [zoomIn, zoomOut, resetView]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-white">
      {/* Subtle background grid (only when enabled) */}
      {showGrid && (
        <div 
          className="absolute inset-0 pointer-events-none opacity-[0.2]"
          style={{
            backgroundImage: `
              linear-gradient(to right, #e5e7eb 1px, transparent 1px),
              linear-gradient(to bottom, #e5e7eb 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px'
          }}
        />
      )}
      
      {/* Canvas area */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="w-full h-full cursor-grab active:cursor-grabbing flex items-center justify-center transition-all duration-100"
      >
        <div
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.2s ease-out'
          }}
          className="will-change-transform transform-gpu"
        >
          {children}
        </div>
      </div>
      
      {/* Zoom controls - positioned top right, subtle */}
      <div className="absolute top-4 right-4 z-20">
        <div className="flex flex-col gap-2 bg-white/90 backdrop-blur-sm p-1.5 rounded-xl border border-slate-200 shadow-md">
          <button
            onClick={zoomIn}
            className="w-8 h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
            title="Zoom In (Ctrl + =)"
          >
            <FiPlus className="w-4 h-4" />
          </button>
          
          <button
            onClick={zoomOut}
            className="w-8 h-8 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-colors"
            title="Zoom Out (Ctrl + -)"
          >
            <FiMinus className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {/* Control panel - bottom center, minimal */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-1 shadow-xl">
          <button
            onClick={resetView}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1"
            title="Reset Pan & Zoom"
          >
            <FiRefreshCw className="w-3 h-3" /> Reset
          </button>
          
          <button
            onClick={fitToScreen}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1"
            title="Fit to Screen"
          >
            <FiMaximize className="w-3 h-3" /> Fit
          </button>
          
          <div className="w-px h-4 bg-slate-200 mx-1"></div>
          
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 ${
              showGrid 
                ? 'bg-emerald-50 text-emerald-700 shadow-sm' 
                : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
            }`}
             title="Toggle Grid Background"
          >
            <FiGrid className="w-3 h-3" />
            Grid
          </button>
        </div>
      </div>
      
      {/* Scale indicator and hint - subtle */}
      <div className="absolute bottom-4 left-4 z-20">
        <div className="flex items-center gap-2">
            <div className="px-2 py-1 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg text-xs font-mono text-slate-600 shadow-sm">
                {Math.round(scale * 100)}%
            </div>
             <div className="px-2 py-1 bg-slate-800 text-white text-xs rounded-lg flex items-center gap-1 shadow-lg">
                <FiMousePointer className='w-3 h-3' /> Drag to Pan
            </div>
        </div>
      </div>
    </div>
  );
}