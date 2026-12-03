// src/App.tsx
import { useState, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import { CatalogPage } from './pages/CatalogPage';
import type { Origin } from './workshop/construction';
import {isStation,type Station} from './workshop/catalog';
const RecordsDesk=lazy(()=>import('./workshop/RecordsDesk'));
const ExhibitProject = lazy(()=>import('./workshop/ExhibitProject'));
const ClassroomPage=lazy(()=>import('./workshop/ClassroomPage'));
const DemoPage=lazy(()=>import('./workshop/DemoPage'));
const GeneBoxPage=lazy(()=>import('./pages/GeneBoxPage'));
const ConstructionWorkshop = lazy(() => import('./workshop/ConstructionWorkshop'));
const CopyWorkshop=lazy(()=>import('./workshop/CopyWorkshop'));
const ExpressionWorkshop = lazy(() => import('./workshop/ExpressionWorkshop'));
const VerificationWorkshop = lazy(() => import('./workshop/VerificationWorkshop'));
import { useLabLanguage } from './i18n/LabLanguage';
import { LanguageToggle } from './i18n/LanguageToggle';
import { Assistant } from './assistant/Assistant';
import { HeadsetToolbar } from './vr/HeadsetToolbar';

import { markJourneyExperimentComplete } from './corridor/story';
import { ExperimentOrigin } from './components/ExperimentOrigin';
import './corridor/corridor.css';
const CastGallery = lazy(() => import('./corridor/CastGallery'));
const Corridor = lazy(() => import('./corridor/Corridor'));

const VRPage = lazy(() => import('./vr/VRPage'));

const ExperimentPage1 = lazy(() => import('./pages/ExperimentPage1').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage2 = lazy(() => import('./pages/ExperimentPage2').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage3 = lazy(() => import('./pages/ExperimentPage3').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage4 = lazy(() => import('./pages/ExperimentPage4').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage5 = lazy(() => import('./pages/ExperimentPage5').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage6 = lazy(() => import('./pages/ExperimentPage6').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage7 = lazy(() => import('./pages/ExperimentPage7').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage8 = lazy(() => import('./pages/ExperimentPage8').then((m) => ({ default: m.ExperimentPage })));
const ExperimentPage9 = lazy(() => import('./pages/ExperimentPage9').then((m) => ({ default: m.ExperimentPage })));

type ExperimentPageProps = { onExpression?: () => void; onWorkshop?: () => void; onComplete?: () => void; completionBackLabel?: string; experimentId?: string; onBack: () => void; onRestart: () => void };

const experimentComponents: Record<string, React.ComponentType<ExperimentPageProps>> = {
  '1': ExperimentPage1,
  'exp1': ExperimentPage1,
  '2': ExperimentPage2,
  'exp2': ExperimentPage2,
  '3': ExperimentPage3,
  'exp3': ExperimentPage3,
  '4': ExperimentPage4,
  'exp4': ExperimentPage4,
  '5': ExperimentPage5,
  'exp5': ExperimentPage5,
  '6': ExperimentPage6,
  'exp6': ExperimentPage6,
  '7': ExperimentPage7,
  'exp7': ExperimentPage7,
  '8': ExperimentPage8,
  'exp8': ExperimentPage8,
  '9': ExperimentPage9,
  'exp9': ExperimentPage9,
};

type Page = 'catalog' | 'classroom' | 'demo' | 'experiment' | 'vr' | 'corridor' | 'cast' | 'geneBox';

function initialPage(): Page {
  const query = new URLSearchParams(location.search);
  if (query.has('gene-box')) return 'geneBox';
  if (query.has('demo')) return 'demo';
  if (query.has('classroom')) return 'classroom';
  if (query.has('cast')) return 'cast';
  if (query.has('corridor')) return 'corridor';
  return query.has('vr') ? 'vr' : 'catalog';
}

function App() {
  const { language, toggleLanguage } = useLabLanguage();
  const [workshop, setWorkshop] = useState<(Origin & {station?: Station}) | null>(() => {
    if (initialPage() === 'geneBox') return null;
    const id=new URLSearchParams(location.search).get('challenge');
    return isStation(id)?{route:'challenge',station:id}:null;
  });
  function closeWorkshop() {
    if(workshop?.route==='challenge'){const url=new URL(location.href);url.searchParams.delete('challenge');history.replaceState(null,'',url);}
    setWorkshop(null);
  }
  const ActiveWorkshop = workshop?.station === 'copy' ? CopyWorkshop : workshop?.station === 'expression' ? ExpressionWorkshop : workshop?.station === 'verification' ? VerificationWorkshop : ConstructionWorkshop;
  const [exhibit,setExhibit]=useState<Origin|null>(null);
  const [storyOrigin, setStoryOrigin] = useState<Origin | null>(null);
  const [showVRHelp, setShowVRHelp] = useState(false);
  const [headsetMode, setHeadsetMode] = useState(() => new URLSearchParams(location.search).has('headset'));
  const [experimentRevision, setExperimentRevision] = useState(0);
  const [currentPage, setCurrentPage] = useState<Page>(initialPage);
  const [storyExperiment, setStoryExperiment] = useState(false);
  const [selectedExperiment, setSelectedExperiment] = useState<string | null>(null);
  const geneBoxEntry = useRef<HTMLButtonElement>(null);
  const assistantEntry = useRef<HTMLButtonElement>(null);
  const restoreGeneBoxFocus = useRef(false);

  const handleSelectExperiment = (id: string) => {
    setSelectedExperiment(id);
    setCurrentPage('experiment');
  };

  const handleBackToCatalog = useCallback(() => {
    if (storyExperiment) { setCurrentPage('corridor'); setSelectedExperiment(null); setStoryExperiment(false); history.replaceState(null, '', '?corridor=1'); return; }
    setCurrentPage('catalog');
    setSelectedExperiment(null);
    history.replaceState(null, '', location.pathname + (new URLSearchParams(location.search).has('headset') ? '?headset=1' : ''));
  }, [storyExperiment]);

  const closeGeneBox = useCallback(() => {
    restoreGeneBoxFocus.current = true;
    handleBackToCatalog();
  }, [handleBackToCatalog]);

  useEffect(() => {
    if (currentPage === 'catalog' && restoreGeneBoxFocus.current) {
      geneBoxEntry.current?.focus({ preventScroll: true });
      restoreGeneBoxFocus.current = false;
    }
  }, [currentPage]);

  const handleExperimentComplete = useCallback(() => {
    if (storyExperiment && selectedExperiment) markJourneyExperimentComplete(Number(selectedExperiment.replace('exp', '')));
  }, [storyExperiment, selectedExperiment]);

  const ExperimentComponent = selectedExperiment ? experimentComponents[selectedExperiment] : null;
  const loadingRoute = <p role="status" className="grid min-h-screen place-content-center bg-[#0c2120] text-white">{language==='zh'?'正在打开教学活动…':'Opening learning activity…'}</p>;

  return (
    <div className={`virtual-lab-theme min-h-screen bg-background text-foreground${currentPage === 'vr' ? ' is-vr-guide' : ''}`}>
      {currentPage !== 'catalog' && currentPage !== 'geneBox' && currentPage !== 'vr' && currentPage !== 'corridor' && currentPage !== 'cast' && <LanguageToggle language={language} onToggle={toggleLanguage} />}
      {currentPage !== 'corridor' && currentPage !== 'cast' && currentPage !== 'geneBox' &&
        <Assistant language={language} experimentId={selectedExperiment} catalogLauncher={currentPage === 'catalog' ? assistantEntry : undefined} />}
      {headsetMode && currentPage !== 'geneBox' && currentPage !== 'corridor' && currentPage !== 'vr' && !showVRHelp && <HeadsetToolbar onHelp={() => setShowVRHelp(true)} onExit={() => { setHeadsetMode(false); history.replaceState(null, '', location.pathname); }} />}
      {showVRHelp && <div className="vr-guide-overlay" role="dialog" aria-modal="true" aria-label="VR 使用说明"><Suspense fallback={<p>正在打开使用说明…</p>}><VRPage backLabel={currentPage === 'experiment' ? '返回实验' : '返回平台'} onBack={() => setShowVRHelp(false)} onStart={() => { setShowVRHelp(false); handleBackToCatalog(); }} /></Suspense></div>}
      {currentPage === 'catalog' && (
        <CatalogPage
          language={language}
          onToggleLanguage={toggleLanguage}
          geneBoxEntry={geneBoxEntry}
          assistantEntry={assistantEntry}
          onEnterGeneBox={() => { setCurrentPage('geneBox'); history.replaceState(null, '', '?gene-box=1'); }}
          onEnterCorridor={() => { setCurrentPage('corridor'); history.replaceState(null, '', '?corridor=1'); }}
          onSelectExperiment={handleSelectExperiment}
          onEnterVR={() => { setCurrentPage('vr'); history.replaceState(null, '', headsetMode ? '?vr=1&headset=1' : '?vr=1'); }}
        />
      )}
      {currentPage === 'geneBox' && <Suspense fallback={loadingRoute}><GeneBoxPage onClose={closeGeneBox} /></Suspense>}

      {currentPage==='classroom'&&<Suspense fallback={loadingRoute}><ClassroomPage language={language} onBack={handleBackToCatalog} onStation={(station,origin)=>setWorkshop({...origin,station})}/></Suspense>}
      {currentPage==='demo'&&<Suspense fallback={loadingRoute}><DemoPage language={language} onBack={handleBackToCatalog} onStation={(station,origin)=>setWorkshop({...origin,station})} onExhibit={setExhibit}/></Suspense>}
      {currentPage === 'corridor' && <Suspense fallback={<div className="p-12">正在打开基因回廊…</div>}><Corridor workshopOpen={Boolean(workshop||exhibit)} onExhibit={setExhibit} onWorkshop={setWorkshop} onBack={handleBackToCatalog} onExperiment={(id, origin) => { setStoryOrigin(origin); setStoryExperiment(true); handleSelectExperiment(`exp${id}`); }} /></Suspense>}

      {currentPage === 'cast' && <Suspense fallback={<div className="p-12">正在打开人物图鉴…</div>}><CastGallery onBack={() => { setCurrentPage('corridor'); history.replaceState(null, '', '?corridor=1'); }} /></Suspense>}
      {currentPage === 'vr' && <Suspense fallback={<div className="p-12">正在打开 VR 使用说明…</div>}><VRPage onBack={handleBackToCatalog} onStart={() => { setHeadsetMode(true); setCurrentPage('catalog'); setSelectedExperiment(null); history.replaceState(null, '', '?headset=1'); }} /></Suspense>}

      {currentPage === 'experiment' && ExperimentComponent && (
        <Suspense
          fallback={
            <div className="flex h-screen items-center justify-center bg-background text-foreground text-sm font-medium">
              Loading experiment…
            </div>
          }
        >
          <ExperimentOrigin.Provider value={storyExperiment ? { onComplete: handleExperimentComplete } : null}><ExperimentComponent 
            key={`${selectedExperiment}-${experimentRevision}`}
            experimentId={selectedExperiment ?? undefined}
            onExpression={() => setWorkshop({...((storyExperiment && storyOrigin) || {route:'course'}),station:'expression'})}
            onWorkshop={() => setWorkshop({...((storyExperiment && storyOrigin) || {route:'course'}),station:(selectedExperiment==='exp5'||selectedExperiment==='5')?'copy':['exp3','exp4','exp9','3','4','9'].includes(selectedExperiment || '')?'verification':'construction'})}
            onComplete={handleExperimentComplete}
            completionBackLabel={storyExperiment ? 'Back to Story' : undefined}
            onBack={handleBackToCatalog} 
            onRestart={() => setExperimentRevision((revision) => revision + 1)} 
          /></ExperimentOrigin.Provider>
        </Suspense>
      )}
      {exhibit && !workshop && <Suspense fallback={null}><ExhibitProject origin={exhibit} language={language} onLanguage={toggleLanguage} onClose={()=>setExhibit(null)} onStation={(station,origin)=>setWorkshop({...origin,station})}/></Suspense>}
      {workshop && <Suspense fallback={null}>{workshop.station==='identity'||workshop.station==='control'
        ? <RecordsDesk key={workshop.station} desk={workshop.station} origin={workshop} language={language} onLanguage={toggleLanguage} onClose={closeWorkshop}/>
        : <ActiveWorkshop origin={workshop} language={language} onLanguage={toggleLanguage} onClose={closeWorkshop}/>}</Suspense>}
    </div>
  );
}

export default App;
