import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Check, Grid, Maximize, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';

interface ControlsPanelProps {
  L: number;
  W: number;
  H: number;
  unit: 'mm' | 'in';
  thickness: number;
  material: string;
  sizeMode: 'mfg' | 'inner';
  showCreaseLines: boolean;
  showDimensions: boolean;
  showPanelShading: boolean;
  onUpdateL: (val: number) => void;
  onUpdateW: (val: number) => void;
  onUpdateH: (val: number) => void;
  onToggleUnit: (unit: 'mm' | 'in') => void;
  onUpdateThickness: (val: number) => void;
  onUpdateMaterial: (val: string) => void;
  onUpdateSizeMode: (mode: 'mfg' | 'inner') => void;
  onToggleCreaseLines: () => void;
  onToggleDimensions: () => void;
  onTogglePanelShading: () => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  L,
  W,
  H,
  unit,
  thickness,
  material,
  sizeMode,
  showCreaseLines,
  showDimensions,
  showPanelShading,
  onUpdateL,
  onUpdateW,
  onUpdateH,
  onToggleUnit,
  onUpdateThickness,
  onUpdateMaterial,
  onUpdateSizeMode,
  onToggleCreaseLines,
  onToggleDimensions,
  onTogglePanelShading,
}) => {
  const [materialDropdownOpen, setMaterialDropdownOpen] = useState(false);

  return (
    <div className="w-[320px] bg-white flex flex-col h-full p-6 shrink-0 select-none">
      
      {/* Dimensions Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[12px] font-bold text-zinc-900 uppercase tracking-wide">
          Dimensions ({unit})
        </h2>
        <div className="flex bg-zinc-100 rounded-md p-0.5 text-[11px] font-semibold">
          <button
            onClick={() => onToggleUnit('mm')}
            className={`px-2.5 py-0.5 rounded transition-all ${
              unit === 'mm' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
            }`}
          >
            mm
          </button>
          <button
            onClick={() => onToggleUnit('in')}
            className={`px-2.5 py-0.5 rounded transition-all ${
              unit === 'in' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
            }`}
          >
            in
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {/* Size Inputs */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5">
            <span className="text-[13px] font-medium text-zinc-500">Length (L)</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={L}
                onChange={(e) => onUpdateL(Number(e.target.value))}
                className="w-16 bg-transparent text-right text-[14px] font-semibold text-zinc-900 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-between bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5">
            <span className="text-[13px] font-medium text-zinc-500">Width (W)</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={W}
                onChange={(e) => onUpdateW(Number(e.target.value))}
                className="w-16 bg-transparent text-right text-[14px] font-semibold text-zinc-900 outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-between bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5">
            <span className="text-[13px] font-medium text-zinc-500">Height (H)</span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={H}
                onChange={(e) => onUpdateH(Number(e.target.value))}
                className="w-16 bg-transparent text-right text-[14px] font-semibold text-zinc-900 outline-none"
              />
            </div>
          </div>
        </div>

        <div className="h-px bg-zinc-100" />

        {/* Material */}
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            Material
          </span>
          <button 
            onClick={() => setMaterialDropdownOpen(!materialDropdownOpen)}
            className="flex items-center justify-between bg-white border border-zinc-200 rounded-xl px-4 py-3 hover:bg-zinc-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 rounded-md bg-[#f5f0e8] border border-zinc-200" />
              <span className="text-[13px] font-semibold text-zinc-800">350gsm White Paperboard</span>
            </div>
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          </button>
        </div>

        {/* Thickness */}
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            Thickness
          </span>
          <div className="flex items-center justify-between bg-white border border-zinc-200 rounded-xl px-2 py-1.5">
            <button
              onClick={() => onUpdateThickness(Math.max(0.1, thickness - 0.1))}
              className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors"
            >
              −
            </button>
            <span className="text-[14px] font-semibold text-zinc-800">
              {thickness.toFixed(1)} mm
            </span>
            <button
              onClick={() => onUpdateThickness(Math.min(5, thickness + 0.1))}
              className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors"
            >
              +
            </button>
          </div>
        </div>

        {/* Size Mode */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
              Size Mode
            </span>
            <HelpCircle className="w-3.5 h-3.5 text-zinc-300" />
          </div>
          <div className="grid grid-cols-2 gap-2 text-[12px] font-semibold">
            <button
              onClick={() => onUpdateSizeMode('mfg')}
              className={`py-2.5 rounded-xl border transition-all ${
                sizeMode === 'mfg'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              Manufacture dimensions
            </button>
            <button
              onClick={() => onUpdateSizeMode('inner')}
              className={`py-2.5 rounded-xl border transition-all ${
                sizeMode === 'inner'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              Inner dimensions
            </button>
            <button
              className="py-2.5 rounded-xl border bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-all"
            >
              Outer dimensions
            </button>
            <button
              className="py-2.5 rounded-xl border bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-all"
            >
              Include flute
            </button>
          </div>
        </div>

        <div className="h-px bg-zinc-100" />

        {/* Display Options */}
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            Display Options
          </span>
          <div className="flex flex-col gap-3">
            {[
              { label: 'Overall dimensions', active: showDimensions, toggle: onToggleDimensions },
              { label: 'Basic dimensions', active: true, toggle: () => {} },
              { label: 'Bleed contours', active: false, toggle: () => {} },
              { label: 'Annotations', active: showCreaseLines, toggle: onToggleCreaseLines }
            ].map((opt, i) => (
              <label key={i} className="flex items-center gap-3 cursor-pointer group">
                <div className={`w-4 h-4 rounded flex items-center justify-center transition-colors ${
                  opt.active ? 'bg-emerald-500' : 'border border-zinc-300 group-hover:border-emerald-400'
                }`}>
                  {opt.active && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                </div>
                <span className="text-[13px] font-medium text-zinc-700">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="h-px bg-zinc-100" />

        {/* View Options */}
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            View Options
          </span>
          <div className="flex gap-2">
            {[
              <Grid className="w-4 h-4" />,
              <Maximize className="w-4 h-4" />,
              <ZoomIn className="w-4 h-4" />,
              <ZoomOut className="w-4 h-4" />,
              <RotateCw className="w-4 h-4" />
            ].map((icon, i) => (
              <button key={i} className="w-10 h-10 rounded-xl border border-zinc-200 text-zinc-500 flex items-center justify-center hover:bg-zinc-50 hover:text-zinc-800 transition-colors">
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <button className="w-full py-3 rounded-xl border border-zinc-200 text-[13px] font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors">
            Reset all
          </button>
        </div>

      </div>
    </div>
  );
};
