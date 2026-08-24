import React from 'react';
import { Hand, MousePointer2, Plus, Minus, PenTool, Type, AlignCenter, Layers } from 'lucide-react';

interface ToolbarProps {
  activeTool: string;
  onSelectTool: (tool: string) => void;
  onToggleSettings: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  onSelectTool,
}) => {
  const tools = [
    { id: 'hand', label: 'Pan Hand', icon: Hand },
    { id: 'cursor', label: 'Cursor', icon: MousePointer2 },
    { id: 'zoomin', label: 'Zoom In', icon: Plus },
    { id: 'zoomout', label: 'Zoom Out', icon: Minus },
    { id: 'pen', label: 'Pen Tool', icon: PenTool },
    { id: 'text', label: 'Text Tool', icon: Type },
    { id: 'align', label: 'Align', icon: AlignCenter },
    { id: 'layers', label: 'Layers', icon: Layers },
  ];

  return (
    <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded-full px-4 py-2 shadow-lg pointer-events-auto">
      {tools.map((t, idx) => {
        const Icon = t.icon;
        const isActive = activeTool === t.id;
        
        // Add a vertical divider after zoomout
        const showDivider = t.id === 'zoomout';

        return (
          <React.Fragment key={t.id}>
            <button
              onClick={() => onSelectTool(t.id)}
              title={t.label}
              className={`p-2 rounded-full transition-all duration-150 ${
                isActive
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={2.5} />
            </button>
            {showDivider && <div className="w-px h-5 bg-zinc-200 mx-1" />}
          </React.Fragment>
        );
      })}
    </div>
  );
};
