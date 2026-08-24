import React from 'react';
import { Download, Check, ChevronDown, Image as ImageIcon } from 'lucide-react';

interface PropertiesPanelProps {
  onDownloadDieline: (format: string) => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  onDownloadDieline,
}) => {
  return (
    <div className="w-[340px] bg-white flex flex-col h-full p-6 shrink-0 select-none">
      
      {/* 3D Preview Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-[12px] font-bold text-zinc-900 uppercase tracking-wide">3D Preview</span>
        <button className="flex items-center gap-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 px-2 py-1 rounded transition-colors text-[11px] font-semibold">
          3D <ChevronDown className="w-3 h-3" />
        </button>
      </div>

      {/* 3D Mockup Card */}
      <div className="bg-[#f0f3f5] rounded-2xl h-[220px] relative overflow-hidden mb-6 flex flex-col items-center justify-center">
        {/* Placeholder mesh representation */}
        <div className="w-24 h-24 bg-white shadow-sm border border-zinc-200 rounded-xl flex items-center justify-center">
          <ImageIcon className="w-8 h-8 text-zinc-300" />
        </div>
        
        {/* Progress slider */}
        <div className="absolute bottom-4 left-4 right-4 bg-white/80 backdrop-blur rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-sm border border-zinc-100">
          <span className="text-[11px] font-semibold text-zinc-500">Open</span>
          <input
            type="range"
            min="0"
            max="100"
            defaultValue="50"
            className="flex-1 h-1 bg-zinc-200 rounded-lg cursor-pointer accent-zinc-800"
          />
          <span className="text-[11px] font-semibold text-zinc-500">Close</span>
        </div>
      </div>

      <div className="h-px bg-zinc-100 mb-6" />

      {/* File Formats */}
      <div className="flex flex-col gap-3 mb-6">
        <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          File Formats
        </span>
        <div className="grid grid-cols-2 gap-2 text-[12px] font-semibold">
          <button
            onClick={() => onDownloadDieline('ai')}
            className="flex flex-col items-center gap-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl p-3 transition-colors text-zinc-700"
          >
            <div className="w-8 h-8 rounded bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-[10px]">Ai</div>
            Ai Dieline
          </button>
          <button
            onClick={() => onDownloadDieline('pdf')}
            className="flex flex-col items-center gap-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl p-3 transition-colors text-zinc-700"
          >
            <div className="w-8 h-8 rounded bg-red-100 text-red-600 flex items-center justify-center font-bold text-[10px]">PDF</div>
            PDF Dieline
          </button>
          <button
            onClick={() => onDownloadDieline('dxf')}
            className="flex flex-col items-center gap-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl p-3 transition-colors text-zinc-700"
          >
            <div className="w-8 h-8 rounded bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[10px]">DXF</div>
            DXF Dieline
          </button>
          <button
            onClick={() => onDownloadDieline('mockup')}
            className="flex flex-col items-center gap-2 border border-zinc-200 hover:bg-zinc-50 rounded-xl p-3 transition-colors text-zinc-700"
          >
            <div className="w-8 h-8 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-[10px]">3D</div>
            3D Mockup
          </button>
        </div>
      </div>

      <div className="h-px bg-zinc-100 mb-6" />

      {/* You will get */}
      <div className="flex flex-col gap-3 mb-6">
        <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
          You Will Get
        </span>
        <ul className="flex flex-col gap-2.5">
          {[
            'Ready for professional printing',
            '100% scale accurate dimensions',
            'Fold lines and cut lines separated',
            'Free updates for 30 days',
          ].map((text, i) => (
            <li key={i} className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
              </div>
              <span className="text-[13px] font-medium text-zinc-600">{text}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex-1" />

      {/* Bottom Info Grid */}
      <div className="bg-zinc-50 rounded-xl p-4 flex flex-col gap-3">
        <div className="flex justify-between items-center text-[11px]">
          <span className="font-semibold text-zinc-500">MANUFACTURE SIZE</span>
          <span className="font-bold text-zinc-900">150 × 70 × 200 mm</span>
        </div>
        <div className="flex justify-between items-center text-[11px]">
          <span className="font-semibold text-zinc-500">INNER SIZE</span>
          <span className="font-bold text-zinc-900">149 × 69 × 199 mm</span>
        </div>
        <div className="flex justify-between items-center text-[11px]">
          <span className="font-semibold text-zinc-500">OUTER SIZE</span>
          <span className="font-bold text-zinc-900">151 × 71 × 201 mm</span>
        </div>
        <div className="h-px bg-zinc-200 my-1" />
        <div className="flex justify-between items-center text-[11px]">
          <span className="font-semibold text-zinc-500">MATERIAL THICKNESS</span>
          <span className="font-bold text-zinc-900">0.5 mm</span>
        </div>
      </div>

    </div>
  );
};

