import React from 'react';
import { DielineCanvas } from '../dieline';
import { Maximize2, RotateCcw } from 'lucide-react';

interface Preview2DProps {
  geom: any;
  L: number;
  W: number;
  H: number;
  glueTab: number;
  tuck: number;
  unit: 'mm' | 'in';
  orientation?: number;
  showCreaseLines?: boolean;
  showDimensions?: boolean;
  showPanelShading?: boolean;
  dimensions?: any[];
}

export const Preview2D: React.FC<Preview2DProps> = ({
  geom,
  L,
  W,
  H,
  glueTab,
  tuck,
  unit,
  orientation = 0,
  showCreaseLines = true,
  showDimensions = true,
  showPanelShading = true,
  dimensions = [],
}) => {
  const isRot = orientation === 90 || orientation === 270;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden select-none min-h-0 min-w-0">
      
      {/* Background Dots Grid */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, #000000 1.5px, transparent 1.5px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Top Left Legend */}
      <div className="absolute top-6 left-6 z-40 flex items-center gap-4 bg-white/80 backdrop-blur border border-zinc-200 px-4 py-2 rounded-xl shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 bg-zinc-900" />
          <span className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">Trim</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 border-t border-dashed border-blue-500" />
          <span className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">Crease</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-0.5 border-t border-dashed border-emerald-500" />
          <span className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">Bleed</span>
        </div>
      </div>

      {/* Top Right Controls */}
      <div className="absolute top-6 right-6 z-40 flex items-center gap-2">
        <button className="flex items-center gap-2 bg-white/80 backdrop-blur border border-zinc-200 px-3 py-1.5 rounded-xl shadow-sm text-zinc-600 hover:text-zinc-900 transition-colors">
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="text-[12px] font-semibold">Reset view</span>
        </button>
        <button className="flex items-center justify-center bg-white/80 backdrop-blur border border-zinc-200 w-8 h-8 rounded-xl shadow-sm text-zinc-600 hover:text-zinc-900 transition-colors">
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Render the unified DielineCanvas centered */}
      <div className="w-full h-full relative z-10">
        <DielineCanvas
          geom={geom}
          L={L}
          W={W}
          H={H}
          glueTab={glueTab}
          sheetW={isRot ? geom.flatH + 40 : geom.flatW + 40}
          sheetH={isRot ? geom.flatW + 40 : geom.flatH + 40}
          margin={20}
          spacing={0}
          maxTotal={1}
          activeBoxes={[{ id: 0, x: 20, y: 20, rot: orientation }]}
          selectedBoxId={null}
          collisions={new Set()}
          layoutMode="auto"
          draggedBoxId={null}
          showCreaseLines={showCreaseLines}
          showDimensions={showDimensions}
          showPanelShading={showPanelShading}
          dimensions={dimensions}
        />
      </div>
    </div>
  );
};
