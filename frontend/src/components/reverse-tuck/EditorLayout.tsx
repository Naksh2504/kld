import React from 'react';
import { Box, Layers, Image as ImageIcon, Palette, Settings, HelpCircle } from 'lucide-react';

interface EditorLayoutProps {
  sidebarLeft: React.ReactNode;
  sidebarRight: React.ReactNode;
  workspace: React.ReactNode;
  toolbar: React.ReactNode;
  statusBar: React.ReactNode;
  navbar: React.ReactNode;
}

export const EditorLayout: React.FC<EditorLayoutProps> = ({
  sidebarLeft,
  sidebarRight,
  workspace,
  toolbar,
  statusBar,
  navbar,
}) => {
  return (
    <div className="flex flex-col h-screen w-screen bg-zinc-50 overflow-hidden font-sans select-none">
      {/* Navbar Zone */}
      {navbar}

      {/* Main workspace splits */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* NEW Left Global Navigation Sidebar */}
        <div className="w-[64px] shrink-0 border-r border-zinc-200 bg-white flex flex-col items-center py-5 gap-6 z-10">
          <button className="p-2.5 text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all">
            <Box className="w-5 h-5" />
          </button>
          <button className="p-2.5 text-emerald-600 bg-emerald-50 rounded-xl transition-all shadow-sm">
            <Layers className="w-5 h-5" />
          </button>
          <button className="p-2.5 text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all">
            <ImageIcon className="w-5 h-5" />
          </button>
          <button className="p-2.5 text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all">
            <Palette className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <button className="p-2.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-xl transition-all">
            <Settings className="w-5 h-5" />
          </button>
          <button className="p-2.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-xl transition-all">
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>

        {/* Left Control Sidebar (Settings Panel) */}
        <div className="w-[320px] shrink-0 overflow-y-auto border-r border-zinc-200 bg-white z-10 custom-scrollbar">
          {sidebarLeft}
        </div>

        {/* Central Drawing Viewport Area */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0 relative overflow-hidden bg-[#fafafa]">
          {/* 2D Canvas Workspace */}
          {workspace}

          {/* Bottom workspace toolbar overlay (moved from top) */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-40 pointer-events-none flex justify-center">
            {toolbar}
          </div>
        </div>

        {/* Right Properties Sidebar */}
        <div className="w-[340px] shrink-0 overflow-y-auto border-l border-zinc-200 bg-white z-10 custom-scrollbar">
          {sidebarRight}
        </div>
      </div>

      {/* Status Bar Footer */}
      {statusBar}
    </div>
  );
};
