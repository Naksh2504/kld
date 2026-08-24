// @ts-nocheck
import React, { useState, useRef, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, RotateCcw, Maximize2, Play, Download, Check, Info, Save, Printer, Share2, Menu, Star, ExternalLink, Palette, Box, Layers, Image as ImageIcon, Settings, HelpCircle, Hand, MousePointer2, Plus, Minus, PenTool, Type, AlignCenter, Grid, ZoomIn, ZoomOut, FileCheck, Zap, Lock, Ruler } from "lucide-react";
import { useBoxStore } from "../../lib/useBoxStore";
import DielineSVG from "../../components/DielineSVG";
import Box3DViewer from "../../components/Box3DViewer";
import MaterialDropdown from "../../components/dieline/MaterialDropdown";
import EditorModal from "./EditorModal";
import { exportSVG, exportDXF, exportPDF, generateDXFString } from "../../lib/exportUtils";
import { generateRTEDielineDXF } from "../../lib/rteDielineGenerator";
import { generateTEDielineDXF } from "../../lib/teDielineGenerator";
import { generateAutoLockDieline } from "../../lib/autoLockDielineGenerator";
import { generateCakeBoxDieline } from "../../lib/cakeBoxDielineGenerator";
import { API_BASE_URL } from "../../config/api";
import localforage from 'localforage';

interface BoxStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialModel?: "rte" | "te" | "auto_lock" | "cake";
  boxTitle?: string;
}

class StudioErrorBoundary extends React.Component<{ children: React.ReactNode; onClose?: () => void }, { hasError: boolean; error?: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }
  componentDidCatch(error: any, errorInfo: any) {
    console.error("Studio error caught:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-white text-zinc-900 z-[999999]">
          <div className="max-w-lg bg-zinc-50 border border-red-200 rounded-2xl p-6 shadow-xl flex flex-col items-center gap-4 text-left">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xl font-bold">
              ⚠️
            </div>
            <h2 className="text-base font-bold text-red-900">Studio Error Details</h2>
            <div className="bg-zinc-900 text-red-400 p-3 rounded-lg text-xs font-mono w-full overflow-x-auto break-all max-h-40 overflow-y-auto">
              {String(this.state.error?.stack || this.state.error?.message || this.state.error || "Unknown Error")}
            </div>
            {this.props.onClose && (
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  this.props.onClose?.();
                }}
                className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                ← Back to Dielines
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }

}



export const BoxStudioModal: React.FC<BoxStudioModalProps> = ({
  isOpen,
  onClose,
  initialModel = "rte",
  boxTitle = "Dieline Generator & 3D Preview"
}) => {
  const store = useBoxStore();

  // Unit State
  const [unit, setUnit] = useState<"in" | "mm">("in");

  // Local string inputs for smooth typing
  const [inputL, setInputL] = useState(store.L.toString());
  const [inputW, setInputW] = useState(store.W.toString());
  const [inputH, setInputH] = useState(store.H.toString());

  // Local state
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Prevent background scrolling when studio is open, set dieline context, and handle browser back button in 1 click
  useEffect(() => {
    if (isOpen) {
      store.setContextAndModel("dieline", initialModel || store.boxModel);
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      // Push history state so browser BACK button triggers popstate and closes modal in 1 click
      window.history.pushState({ modal: 'box-studio' }, '', window.location.href);

      const handlePopState = () => {
        onClose();
      };

      window.addEventListener('popstate', handlePopState);

      return () => {
        document.body.style.overflow = origOverflow;
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [isOpen, initialModel]);

  // Sync inputs when store dimensions or unit change externally
  useEffect(() => {
    const valL = unit === "in" ? store.L : store.L * 25.4;
    const valW = unit === "in" ? store.W : store.W * 25.4;
    const valH = unit === "in" ? store.H : store.H * 25.4;
    setInputL(unit === "in" ? valL.toFixed(4) : valL.toFixed(2));
    setInputW(unit === "in" ? valW.toFixed(4) : valW.toFixed(2));
    setInputH(unit === "in" ? valH.toFixed(4) : valH.toFixed(2));
  }, [store.L, store.W, store.H, unit]);

  // 3D Preview & Fold Progress State
  const [foldProgress, setFoldProgress] = useState(1); // 0 = Open, 1 = Close
  const [isPlayingAnim, setIsPlayingAnim] = useState(false);
  const animFrameRef = useRef<number | null>(null);

  // Zoom / Reset Canvas State
  const [zoom, setZoom] = useState(1.5);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [activeTool, setActiveTool] = useState('cursor');

  // Basic History State for Undo/Redo
  const [historyTrigger, setHistoryTrigger] = useState(0);
  const history = useRef<any[]>([]);
  const historyIndex = useRef(-1);
  const isUndoRedoAction = useRef(false);

  useEffect(() => {
    if (isUndoRedoAction.current) {
      isUndoRedoAction.current = false;
      return;
    }
    const currentState = { L: store.L, W: store.W, H: store.H, T: store.T };
    history.current = history.current.slice(0, historyIndex.current + 1);
    history.current.push(currentState);
    historyIndex.current += 1;
    setHistoryTrigger(t => t + 1);
  }, [store.L, store.W, store.H, store.T]);

  const handleUndo = () => {
    if (historyIndex.current > 0) {
      isUndoRedoAction.current = true;
      historyIndex.current -= 1;
      const prev = history.current[historyIndex.current];
      store.setDim('L', prev.L);
      store.setDim('W', prev.W);
      store.setDim('H', prev.H);
      store.setMaterial(prev.T);
      setHistoryTrigger(t => t + 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex.current < history.current.length - 1) {
      isUndoRedoAction.current = true;
      historyIndex.current += 1;
      const next = history.current[historyIndex.current];
      store.setDim('L', next.L);
      store.setDim('W', next.W);
      store.setDim('H', next.H);
      store.setMaterial(next.T);
      setHistoryTrigger(t => t + 1);
    }
  };

  const handleNewProject = () => {
    isUndoRedoAction.current = true;
    store.setDim('L', 4.7244);
    store.setDim('W', 2.3622);
    store.setDim('H', 6.2992);
    store.setMaterial(0.0197);
    history.current = [];
    historyIndex.current = -1;
    setHistoryTrigger(t => t + 1);
  };

  // Set initial box model
  useEffect(() => {
    if (isOpen && initialModel) {
      store.setBoxModel(initialModel);
    }
  }, [isOpen, initialModel]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Handle fold play animation loop
  useEffect(() => {
    if (isPlayingAnim) {
      let direction = foldProgress >= 1 ? -1 : 1;
      let startProgress = foldProgress;
      let startTime = performance.now();

      const animate = (now: number) => {
        const elapsed = (now - startTime) / 1000;
        let newProgress = startProgress + direction * (elapsed / 2.5);

        if (newProgress >= 1) {
          newProgress = 1;
          direction = -1;
          startTime = now;
          startProgress = 1;
        } else if (newProgress <= 0) {
          newProgress = 0;
          direction = 1;
          startTime = now;
          startProgress = 0;
        }

        setFoldProgress(newProgress);
        animFrameRef.current = requestAnimationFrame(animate);
      };

      animFrameRef.current = requestAnimationFrame(animate);
    } else if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlayingAnim]);

  if (!isOpen) return null;

  const modelLabels: Record<string, string> = {
    te: "Straight Tuck End Box",
    rte: "Reverse Tuck End Box",
    auto_lock: "Auto Lock Bottom Box",
    cake: "Cake Box with Handle & Window"
  };

  const currentTitle = modelLabels[store.boxModel] || boxTitle;

  // Handlers for inputs
  const handleLChange = (valStr: string) => {
    setInputL(valStr);
    const num = parseFloat(valStr);
    if (!isNaN(num) && num > 0) {
      const inVal = unit === "in" ? num : num / 25.4;
      store.setDim("L", inVal);
    }
  };

  const handleWChange = (valStr: string) => {
    setInputW(valStr);
    const num = parseFloat(valStr);
    if (!isNaN(num) && num > 0) {
      const inVal = unit === "in" ? num : num / 25.4;
      store.setDim("W", inVal);
    }
  };

  const handleHChange = (valStr: string) => {
    setInputH(valStr);
    const num = parseFloat(valStr);
    if (!isNaN(num) && num > 0) {
      const inVal = unit === "in" ? num : num / 25.4;
      store.setDim("H", inVal);
    }
  };

  // Format readouts for display
  const displayL = unit === "in" ? store.L.toFixed(4) : (store.L * 25.4).toFixed(2);
  const displayW = unit === "in" ? store.W.toFixed(4) : (store.W * 25.4).toFixed(2);
  const displayH = unit === "in" ? store.H.toFixed(4) : (store.H * 25.4).toFixed(2);

  // Export handlers
  const handleExportDXF = () => {
    try {
      const params = {
        L: store.L,
        W: store.W,
        H: store.H,
        T: store.T,
        glueFlapWidth: store.glueFlapWidth,
        bleed: store.bleed
      };
      let dielineData;
      if (store.boxModel === "te") dielineData = generateTEDielineDXF(params);
      else if (store.boxModel === "auto_lock") dielineData = generateAutoLockDieline(params);
      else if (store.boxModel === "cake") dielineData = generateCakeBoxDieline(params);
      else dielineData = generateRTEDielineDXF(params);
      exportDXF(dielineData, `${store.boxModel}_dieline.dxf`);
    } catch (err) {
      console.error("DXF Export Error:", err);
    }
  };

  const handlePrint = () => {
    try {
      const params = {
        L: store.L,
        W: store.W,
        H: store.H,
        T: store.T,
        glueFlapWidth: store.glueFlapWidth,
        bleed: store.bleed
      };
      let dielineData;
      if (store.boxModel === "te") dielineData = generateTEDielineDXF(params);
      else if (store.boxModel === "auto_lock") dielineData = generateAutoLockDieline(params);
      else if (store.boxModel === "cake") dielineData = generateCakeBoxDieline(params);
      else dielineData = generateRTEDielineDXF(params);
      
      const dxfString = generateDXFString(dielineData);
      
      // Store in localStorage so dieline-tool.html can pick it up automatically
      localStorage.setItem("autoLoadDXF", dxfString);
      window.open('/dieline-tool.html', '_blank');
    } catch (err) {
      console.error("Print Error:", err);
    }
  };

  const handleExportPDF = async () => {
    try {
      const svgElement = document.querySelector("#dieline-svg-wrapper svg") as SVGSVGElement | null;
      if (svgElement) {
        await exportPDF(svgElement, `${store.boxModel}_dieline.pdf`, "CMYK");
      } else {
        handleExportDXF();
      }
    } catch (err) {
      console.error("PDF Export Error:", err);
      handleExportDXF();
    }
  };

  const handleExportAI = () => {
    try {
      const svgElement = document.querySelector("#dieline-svg-wrapper svg") as SVGSVGElement | null;
      if (svgElement) {
        // AI can natively open SVG files and editing is perfectly preserved
        exportSVG(svgElement, `${store.boxModel}_dieline.ai`);
      }
    } catch (err) {
      console.error("AI Export Error:", err);
    }
  };

  const handleExportSVG = () => {
    try {
      const svgElement = document.querySelector("#dieline-svg-wrapper svg") as SVGSVGElement | null;
      if (svgElement) {
        exportSVG(svgElement, `${store.boxModel}_dieline.svg`);
      }
    } catch (err) {
      console.error("SVG Export Error:", err);
    }
  };

  const handleSaveProject = async () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true' || !!localStorage.getItem('token');
    if (!isLoggedIn) {
      alert("⚠️ Login Required: Please sign in or create an account to save your design to your workspace.");
      window.dispatchEvent(new CustomEvent('open-sign-in-modal'));
      return;
    }

    setIsSaving(true);
    const dimL_mm = Math.round(store.L * 25.4);
    const dimW_mm = Math.round(store.W * 25.4);
    const dimH_mm = Math.round(store.H * 25.4);
    const modelName = currentTitle;

    const newItemData = {
      name: `${modelName} (${dimL_mm}×${dimW_mm}×${dimH_mm}mm)`,
      type: 'DIELINE',
      category: modelName,
      boxModel: store.boxModel,
      tabCategory: 'projects',
      variantId: 1,
      dimensions: { L: dimL_mm, W: dimW_mm, H: dimH_mm },
      isDraft: false,
      isFavorite: false
    };

    let createdId = 'saved-' + Date.now();

    // 1. Post to API backend if authenticated
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      try {
        let res = await fetch(`${API_BASE_URL}/mockups/saved`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${savedToken}`
          },
          credentials: 'include',
          body: JSON.stringify(newItemData)
        });
        let data = await res.json();
        if (res.ok && data.data?.design?._id) {
          createdId = data.data.design._id;
        }
      } catch (err) {
        console.error("Backend save error:", err);
      }
    }

    // 2. Save locally to localStorage so it appears in Workspace immediately
    try {
      let stored: any = await localforage.getItem('kld_workspace_items');
      let items: any[] = [];
      if (stored) {
        items = typeof stored === 'string' ? JSON.parse(stored) : stored;
      }
      if (!Array.isArray(items)) items = [];
      const newItem = {
        id: createdId,
        ...newItemData,
        updatedAt: new Date().toISOString()
      };
      items = items.filter(i => i.id !== createdId && i.id !== 'active-session-draft');
      items.unshift(newItem);
      await localforage.setItem('kld_workspace_items', items);
    } catch (err) {
      console.error("Local save error:", err);
    }

    // 3. Dispatch real-time project-saved event for instant User Profile & Admin Dashboard update
    window.dispatchEvent(new CustomEvent('project-saved', { detail: newItemData }));

    setIsSaved(true);
    setIsSaving(false);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const getGeometryForModel = (L: number, W: number, H: number, glueTab: number) => {
    const tuck = 18;
    const flapH = W * 0.5;
    if (store.boxModel === 'te') {
      return getStraightTuckGeometry(L, W, H, glueTab, tuck, flapH);
    } else if (store.boxModel === 'rte') {
      return getReverseTuckGeometry(L, W, H, glueTab, tuck, flapH);
    } else if (store.boxModel === 'auto_lock') {
      return getAutoLockBottomGeometry(L, W, H, glueTab);
    } else {
      return getRscGeometry(L, W, H, glueTab);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[999999] bg-[#f5f5f5] flex flex-col font-sans text-zinc-900 overflow-hidden w-full h-full">
      <StudioErrorBoundary onClose={onClose}>
        <div className="relative w-full h-full flex flex-col overflow-hidden">

        
        {/* TOP NAVBAR */}
        <header className="h-16 bg-white border-b border-zinc-200 px-4 flex items-center justify-between shrink-0 z-20 relative">
          {/* Left: Branding & Toolbar */}
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-3 cursor-pointer" onClick={onClose}>
              <div className="w-8 h-8 bg-zinc-900 rounded-full flex items-center justify-center text-white font-bold text-sm">
                K
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-zinc-900 leading-tight">Keyline Design</span>
                <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wide">Dieline Generator</span>
              </div>
            </div>

            <div className="h-6 w-px bg-zinc-200" />

            <div className="flex items-center gap-0.5">
              <button onClick={handleNewProject} className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-500 transition-colors flex flex-col items-center gap-0.5">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
                <span className="text-[9px] font-medium">New</span>
              </button>
              <button onClick={() => { window.dispatchEvent(new CustomEvent('navigate', { detail: 'workspace' })); onClose(); }} className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-500 transition-colors flex flex-col items-center gap-0.5">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                <span className="text-[9px] font-medium">Open</span>
              </button>
              <button onClick={handleSaveProject} disabled={isSaving} className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-500 transition-colors flex flex-col items-center gap-0.5">
                <Save className="w-[15px] h-[15px]" />
                <span className="text-[9px] font-medium">Save</span>
              </button>
              <button onClick={handleSaveProject} className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-500 transition-colors flex flex-col items-center gap-0.5">
                <Save className="w-[15px] h-[15px]" />
                <span className="text-[9px] font-medium">Save as</span>
              </button>
              <div className="w-2" />
              <button onClick={handleUndo} disabled={historyIndex.current <= 0} className={`p-1.5 rounded-lg flex flex-col items-center gap-0.5 transition-colors ${historyIndex.current <= 0 ? 'text-zinc-300' : 'text-zinc-500 hover:bg-zinc-100'}`}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6"></path><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"></path></svg>
                <span className="text-[9px] font-medium">Undo</span>
              </button>
              <button onClick={handleRedo} disabled={historyIndex.current >= history.current.length - 1} className={`p-1.5 rounded-lg flex flex-col items-center gap-0.5 transition-colors ${historyIndex.current >= history.current.length - 1 ? 'text-zinc-300' : 'text-zinc-500 hover:bg-zinc-100'}`}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 7v6h-6"></path><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"></path></svg>
                <span className="text-[9px] font-medium">Redo</span>
              </button>
            </div>
          </div>

          {/* Center: Document Title */}
          <div className="flex flex-col items-center absolute left-1/2 transform -translate-x-1/2">
            <div className="relative">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center gap-1.5 hover:bg-zinc-50 px-3 py-1 rounded-md transition-colors"
              >
                <span className="text-[15px] font-semibold text-zinc-900">{currentTitle}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>
              {isMenuOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-56 bg-white rounded-xl shadow-xl border border-zinc-200 py-2 z-50">
                  <button 
                    onClick={() => { setIsMenuOpen(false); window.dispatchEvent(new CustomEvent('navigate', { detail: 'workspace' })); }}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 flex items-center gap-2"
                  >
                    My Workspace
                  </button>
                  <div className="h-px bg-zinc-100 my-1" />
                  <button 
                    onClick={() => { setIsMenuOpen(false); onClose(); }}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 flex items-center gap-2"
                  >
                    All Dieline Templates
                  </button>
                </div>
              )}
            </div>
            <span className="text-[11px] font-medium text-zinc-500">Custom Size — {unit}</span>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsEditorOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition-colors"
            >
              <Palette className="w-3.5 h-3.5" />
              Design Online
            </button>
            
            <div className="flex items-center gap-1">
              <button className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors">
                <Share2 className="w-4 h-4" />
              </button>
              <button onClick={handlePrint} className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition-colors">
                <Printer className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleSaveProject}
              disabled={isSaving}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all shadow-sm cursor-pointer ${
                isSaved ? 'bg-emerald-700 text-white' : 'bg-zinc-900 hover:bg-zinc-800 text-white'
              }`}
            >
              {isSaved ? (
                <><Check className="w-3.5 h-3.5" /> Saved!</>
              ) : (
                <>{isSaving ? 'Saving...' : 'Download Dieline'}</>
              )}
            </button>
          </div>
        </header>

        {/* MAIN THREE-COLUMN STUDIO EDITOR */}
        <div className="flex-1 flex overflow-hidden relative w-full">

          {/* Global Navigation Sidebar */}
          <div className="w-[80px] shrink-0 border-r border-zinc-200 bg-white flex flex-col items-center py-4 gap-2 z-10">
            <button onClick={() => onClose()} className="w-full flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-blue-600 transition-all">
              <Box className="w-[22px] h-[22px]" />
              <span className="text-[10px] font-semibold">Models</span>
            </button>
            <button className="w-full flex flex-col items-center gap-1.5 py-3 text-blue-600 bg-blue-50 relative transition-all rounded-lg mx-2 w-[calc(100%-16px)]">
              <Layers className="w-[22px] h-[22px]" />
              <span className="text-[10px] font-semibold">Dieline</span>
            </button>
            <button onClick={() => setIsEditorOpen(true)} className="w-full flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-blue-600 transition-all">
              <ImageIcon className="w-[22px] h-[22px]" />
              <span className="text-[10px] font-semibold">3D Mockup</span>
            </button>
            <button onClick={() => { window.dispatchEvent(new CustomEvent('navigate', { detail: 'brand-kit' })); onClose(); }} className="w-full flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-blue-600 transition-all">
              <Palette className="w-[22px] h-[22px]" />
              <span className="text-[10px] font-semibold">Brand Kit</span>
            </button>
            <div className="flex-1" />
            <button onClick={() => { window.dispatchEvent(new CustomEvent('navigate', { detail: 'settings' })); onClose(); }} className="w-full flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-blue-600 transition-all">
              <Settings className="w-[22px] h-[22px]" />
              <span className="text-[10px] font-semibold">Settings</span>
            </button>
            <button onClick={() => { window.dispatchEvent(new CustomEvent('navigate', { detail: 'help' })); onClose(); }} className="w-full flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-blue-600 transition-all">
              <HelpCircle className="w-[22px] h-[22px]" />
              <span className="text-[10px] font-semibold">Help</span>
            </button>
          </div>
          
          {/* ========================================================================= */}
          {/* LEFT SIDEBAR PANEL (Custom Size, Material, Size Mode, Display Options)    */}
          {/* ========================================================================= */}
          <aside className="w-[280px] md:w-[300px] bg-white border-r border-zinc-200 p-5 md:p-6 overflow-y-auto shrink-0 flex flex-col gap-6 text-zinc-800 z-10">
            
            {/* Custom Size Header & Unit Switcher */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[12px] font-bold text-zinc-900 uppercase tracking-wide">Dimensions ({unit})</h3>
                <div className="flex bg-zinc-100 p-0.5 rounded-md text-[11px] font-semibold">
                  <button
                    onClick={() => { setUnit("mm"); store.setUnit("mm"); }}
                    className={`px-2.5 py-0.5 rounded transition-all ${unit === "mm" ? "bg-white text-zinc-900 shadow-sm font-bold" : "text-zinc-500"}`}
                  >
                    mm
                  </button>
                  <button
                    onClick={() => { setUnit("in"); store.setUnit("in"); }}
                    className={`px-2.5 py-0.5 rounded transition-all ${unit === "in" ? "bg-white text-zinc-900 shadow-sm font-bold" : "text-zinc-500"}`}
                  >
                    in
                  </button>
                </div>
              </div>

              {/* Dimension Inputs */}
              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-500 text-center">Length (L)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={inputL}
                    onChange={(e) => handleLChange(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-lg px-2 py-2 text-center text-[13px] font-bold text-zinc-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-500 text-center">Width (W)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={inputW}
                    onChange={(e) => handleWChange(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-lg px-2 py-2 text-center text-[13px] font-bold text-zinc-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-500 text-center">Height (H)</span>
                  <input
                    type="number"
                    step="0.01"
                    value={inputH}
                    onChange={(e) => handleHChange(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-lg px-2 py-2 text-center text-[13px] font-bold text-zinc-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-zinc-100" />

            {/* Material Dropdown Selector */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-zinc-900 uppercase tracking-wide">Material</span>
              </div>
              <MaterialDropdown />
            </div>

            {/* Thickness */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-bold text-zinc-900 uppercase tracking-wide">Thickness</span>
              </div>
              <div className="flex items-center justify-between bg-white border border-zinc-200 rounded-xl px-2 py-1">
                <button className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors" onClick={() => store.setThickness(Math.max(0.1, store.T - 0.1))}><Minus className="w-3.5 h-3.5" /></button>
                <span className="text-[13px] font-bold text-zinc-900">{store.T} mm</span>
                <button className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors" onClick={() => store.setThickness(store.T + 0.1)}><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            <div className="h-px bg-zinc-100" />

            {/* Size Mode Buttons */}
            <div>
              <div className="flex items-center gap-1.5 mb-3">
                <span className="text-[11px] font-bold text-zinc-900 uppercase tracking-wide">Size Mode</span>
                <HelpCircle className="w-3.5 h-3.5 text-zinc-300" />
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold">
                <button
                  onClick={() => store.setSizeMode("manufacture")}
                  className={`py-2 rounded-lg border transition-all ${
                    store.sizeMode === "manufacture" ? "bg-slate-900 border-slate-900 text-white shadow-sm" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  Manufacture dimensions
                </button>
                <button
                  onClick={() => store.setSizeMode("inner")}
                  className={`py-2 rounded-lg border transition-all ${
                    store.sizeMode === "inner" ? "bg-slate-900 border-slate-900 text-white shadow-sm" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  Inner dimensions
                </button>
                <button
                  onClick={() => store.setSizeMode("outer")}
                  className={`py-2 rounded-lg border transition-all ${
                    store.sizeMode === "outer" ? "bg-slate-900 border-slate-900 text-white shadow-sm" : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  Outer dimensions
                </button>
                <button onClick={() => store.setMaterial(store.T + 0.1)} className="py-2 rounded-lg border bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-all flex items-center justify-center gap-2">
                  <Plus className="w-3.5 h-3.5" /> Include flute
                </button>
              </div>
            </div>

            <div className="h-px bg-zinc-100" />

            {/* Display Options */}
            <div className="flex flex-col gap-3">
              <span className="text-[11px] font-bold text-zinc-900 uppercase tracking-wide">Display Options</span>
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Overall dimensions', key: 'showOverallDims', val: store.showOverallDims },
                  { label: 'Basic dimensions', key: 'showBasicDims', val: store.showBasicDims },
                  { label: 'Bleed contours', key: 'showBleedLine', val: store.showBleedLine },
                  { label: 'Annotations', key: 'showAnnotations', val: store.showAnnotations },
                ].map((opt) => (
                  <label key={opt.key} className="flex items-center gap-3 cursor-pointer group" onClick={() => store.toggleView(opt.key)}>
                    <div className={`w-4 h-4 rounded flex items-center justify-center transition-colors border ${
                      opt.val ? 'bg-slate-900 border-slate-900' : 'bg-white border-zinc-300 group-hover:border-slate-500'
                    }`}>
                      {opt.val && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                    </div>
                    <span className="text-[12px] font-semibold text-zinc-800">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div className="h-px bg-zinc-100 my-1" />

          </aside>

          {/* ========================================================================= */}
          {/* CENTER CANVAS AREA (Top Legend + Readout + 2D Dieline Vector Canvas)      */}
          {/* ========================================================================= */}
          <main
            id="dieline-canvas-area"
            className="flex-1 min-w-0 bg-[#fafafa] relative flex flex-col items-center justify-center p-4 md:p-6 overflow-hidden"
          >
            {/* Background dots */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #000000 1.5px, transparent 1.5px)', backgroundSize: '24px 24px' }} />

            {/* Top Legend Bar */}
            <div className="absolute top-5 left-6 flex items-center gap-4 bg-white/80 backdrop-blur border border-zinc-200 px-4 py-2 rounded-xl shadow-sm z-10">
              <div className="flex items-center gap-2">
                <span className="w-4 h-0.5 bg-zinc-900 inline-block" />
                <span className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">Trim</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-0 border-b-2 border-dashed border-blue-500 inline-block" />
                <span className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">Crease</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-4 h-0 border-b-2 border-dashed border-emerald-500 inline-block" />
                <span className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">Bleed</span>
              </div>
            </div>

            {/* Reset View + Fullscreen Top Right */}
            <div className="absolute top-5 right-6 flex items-center gap-2 z-10">
              <button
                onClick={() => { setZoom(1.5); setPan({ x: 0, y: 0 }); }}
                className="flex items-center gap-2 bg-white/80 backdrop-blur border border-zinc-200 px-3 py-1.5 rounded-xl shadow-sm text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="text-[12px] font-semibold">Reset view</span>
              </button>
              <button 
                onClick={() => { setZoom(3.5); setPan({ x: 0, y: 0 }); }}
                className="flex items-center justify-center bg-white/80 backdrop-blur border border-zinc-200 w-8 h-8 rounded-xl shadow-sm text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
            {/* Bottom Floating Toolbar */}
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-40 pointer-events-none flex justify-center">
              <div className="flex items-center gap-2 bg-white border border-zinc-200 rounded-full px-4 py-2 shadow-lg pointer-events-auto">
                {[
                  { id: 'cursor', icon: MousePointer2, alert: 'Select' },
                  { id: 'hand', icon: Hand, alert: 'Pan / Move canvas' },
                  { id: 'zoomin', icon: Plus, alert: 'Zoom in' },
                  { id: 'zoomout', icon: Minus, alert: 'Zoom out' },
                  { id: 'measure', icon: Ruler, alert: 'Measure' },
                  { id: 'text', icon: Type, alert: 'Add text / dimensions' },
                  { id: 'markup', icon: PenTool, alert: 'Add/edit structural element' },
                  { id: 'layers', icon: Layers, alert: 'Layers / visibility' },
                ].map((t) => (
                  <button 
                    key={t.id} 
                    onClick={() => {
                      if (t.id === 'zoomin') { setZoom(z => Math.min(z + 0.5, 5)); return; }
                      if (t.id === 'zoomout') { setZoom(z => Math.max(z - 0.5, 0.5)); return; }
                      setActiveTool(t.id);
                    }}
                    className={`p-2 rounded-full transition-all ${activeTool === t.id ? 'bg-slate-900 text-white shadow-md' : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'}`}
                  >
                    <t.icon className="w-[18px] h-[18px]" strokeWidth={2.5} />
                  </button>
                ))}
              </div>
            </div>
            {/* 2D Vector CAD Canvas */}
            <div
              id="dieline-svg-wrapper"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center",
                transition: "transform 0.15s ease-out"
              }}
              className="w-full h-full flex items-center justify-center p-8"
            >
              <DielineSVG
                L={store.L}
                W={store.W}
                H={store.H}
                T={store.T}
                unit={unit}
                materialType={store.materialCategory}
                isEditorMode={true}
                activeColor={store.packageColor}
                activeSurface="Outside"
              />
            </div>
          </main>

          {/* ========================================================================= */}
          {/* RIGHT FLOATING PANEL (3D Box Preview + File Formats + You Will Get)       */}
          {/* ========================================================================= */}
          <aside className="w-[300px] md:w-[340px] bg-white border-l border-zinc-200 p-5 overflow-y-auto flex flex-col gap-5 shrink-0 text-zinc-900 z-10">
            
            {/* CARD 1: 3D BOX PREVIEW */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm relative overflow-hidden flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-zinc-900">3D box preview</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsPlayingAnim(!isPlayingAnim)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 rounded-md text-[11px] font-semibold text-zinc-700 transition-colors"
                  >
                    <Play className="w-3 h-3 text-blue-600 fill-blue-600" />
                    {isPlayingAnim ? "Pause" : "Play"}
                  </button>
                  <span className="text-[10px] font-bold bg-zinc-200 px-2 py-0.5 rounded text-zinc-700">3D</span>
                </div>
              </div>

              {/* 3D Viewer Canvas */}
              <div className="w-full h-56 rounded-xl bg-gradient-to-b from-zinc-100 to-zinc-200 border border-zinc-200 overflow-hidden relative">
                <StudioErrorBoundary>
                  <Box3DViewer
                    boxModelOverride={store.boxModel}
                    L={store.L}
                    W={store.W}
                    H={store.H}
                    T={store.T}
                    progress={foldProgress}
                    lightingPreset="studio"
                    activeAnimation="none"
                  />
                </StudioErrorBoundary>
              </div>


              {/* Open -- Fold Slider -- Close */}
              <div className="flex items-center gap-3 px-2 pt-1 text-xs font-medium text-zinc-500">
                <span>Open</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={foldProgress}
                  onChange={(e) => setFoldProgress(parseFloat(e.target.value))}
                  className="w-full accent-amber-600 h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer"
                />
                <span>Close</span>
              </div>
            </div>

            {/* CARD 2: FILE FORMATS */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
              <h3 className="text-sm font-bold text-zinc-900">File formats</h3>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleExportAI}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200 hover:border-blue-500 bg-white hover:bg-blue-50/50 transition-all text-xs font-semibold text-zinc-800 text-left"
                >
                  <span className="w-6 h-6 rounded bg-amber-500 text-zinc-900 font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    Ai
                  </span>
                  <span>AI dieline</span>
                </button>

                <button
                  onClick={handleExportPDF}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200 hover:border-blue-500 bg-white hover:bg-blue-50/50 transition-all text-xs font-semibold text-zinc-800 text-left"
                >
                  <span className="w-6 h-6 rounded bg-red-600 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    PDF
                  </span>
                  <span>PDF dieline</span>
                </button>

                <button
                  onClick={handleExportDXF}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200 hover:border-blue-500 bg-white hover:bg-blue-50/50 transition-all text-xs font-semibold text-zinc-800 text-left"
                >
                  <span className="w-6 h-6 rounded bg-zinc-800 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    DXF
                  </span>
                  <span>DXF dieline</span>
                </button>

                <button
                  onClick={handleExportSVG}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200 hover:border-blue-500 bg-white hover:bg-blue-50/50 transition-all text-xs font-semibold text-zinc-800 text-left"
                >
                  <span className="w-6 h-6 rounded bg-emerald-600 text-white font-extrabold text-[10px] flex items-center justify-center shrink-0">
                    3D
                  </span>
                  <span>3D mockup</span>
                </button>
              </div>
            </div>

            {/* CARD 3: YOU WILL GET INFO */}
            <div className="flex flex-col gap-3 text-xs text-zinc-600 mt-2">
              <h3 className="text-[11px] font-bold text-zinc-900 uppercase tracking-wide">You will get</h3>
              
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={3} />
                  <span className="text-[11px] leading-snug">All dieline files can be generated and downloaded within a few minutes.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={3} />
                  <span className="text-[11px] leading-snug">All dieline files are rigorously structurally inspected. Dimensions, thickness, and material descriptions are included.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={3} />
                  <span className="text-[11px] leading-snug">All dieline files are without watermarks and can be locally edited using Adobe Illustrator.</span>
                </li>
              </ul>
            </div>

            {/* CARD 4: MANUFACTURE & INNER CUT SIZE READOUTS */}
            <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-[10px] pt-4 border-t border-zinc-200 mt-auto">
              <div>
                <span className="text-zinc-500 font-bold block uppercase tracking-wider mb-1">Manufacture Size</span>
                <span className="font-mono font-medium text-zinc-900 text-[10px]">
                  {unit === 'in'
                    ? `${(store.L * 1.0).toFixed(2)} × ${(store.W * 1.01).toFixed(2)} × ${(store.H * 1.31).toFixed(2)} in`
                    : `${(store.L * 25.4).toFixed(2)} × ${(store.W * 1.01 * 25.4).toFixed(2)} × ${(store.H * 1.31 * 25.4).toFixed(2)} mm`
                  }
                </span>
              </div>
              <div>
                <span className="text-zinc-500 font-bold block uppercase tracking-wider mb-1">Inner Size</span>
                <span className="font-mono font-medium text-zinc-900 text-[10px]">
                  {unit === 'in'
                    ? `${(store.L - 2*store.T).toFixed(2)} × ${(store.W - 2*store.T).toFixed(2)} × ${(store.H - 2*store.T).toFixed(2)} in`
                    : `${((store.L - 2*store.T) * 25.4).toFixed(2)} × ${((store.W - 2*store.T) * 25.4).toFixed(2)} × ${((store.H - 2*store.T) * 25.4).toFixed(2)} mm`
                  }
                </span>
              </div>
              <div>
                <span className="text-zinc-500 font-bold block uppercase tracking-wider mb-1">Outer Size</span>
                <span className="font-mono font-medium text-zinc-900 text-[10px]">
                  {unit === 'in'
                    ? `${(store.L + 2*store.T).toFixed(2)} × ${(store.W + 2*store.T).toFixed(2)} × ${(store.H + 2*store.T).toFixed(2)} in`
                    : `${((store.L + 2*store.T) * 25.4).toFixed(2)} × ${((store.W + 2*store.T) * 25.4).toFixed(2)} × ${((store.H + 2*store.T) * 25.4).toFixed(2)} mm`
                  }
                </span>
              </div>
              <div>
                <span className="text-zinc-500 font-bold block uppercase tracking-wider mb-1">Material Thickness</span>
                <span className="font-mono font-medium text-zinc-900 text-[10px]">
                  {store.T.toFixed(2)} mm
                </span>
              </div>
            </div>

          </aside>
        </div>

        </div>
        
        {/* Mockup Editor instance using dieline context */}
        {isEditorOpen && (
          <EditorModal 
            isOpen={isEditorOpen} 
            onClose={() => setIsEditorOpen(false)} 
            contextType="dieline" 
          />
        )}
      </StudioErrorBoundary>
    </div>,
    document.body
  );
};

export default BoxStudioModal;
