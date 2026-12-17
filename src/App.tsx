import { useCallback, useEffect, useState, lazy, Suspense } from 'react';
import { BarChart3, BookOpen, CalendarDays, Globe2, Info, Languages, LayoutList, MapPinned, Search, Sprout } from 'lucide-react';
import { getTranslation } from './i18n';
import type { Filters, Language } from './models';
import { filterAnimals } from './utils/zooData';
import { tabDatasets, useZooGuideData, type Tab } from './data/useZooGuideData';
import { LoadingState } from './features/shared';
import type { SelectedRecord } from './features/shared';
const AnimalGuide = lazy(() => import('./features/AnimalGuide').then(module => ({default:module.AnimalGuide})));
const ExhibitGuide = lazy(() => import('./features/ExhibitGuide').then(module => ({default:module.ExhibitGuide})));
const EventGuide = lazy(() => import('./features/EventGuide').then(module => ({default:module.EventGuide})));
const PlantGuide = lazy(() => import('./features/PlantGuide').then(module => ({default:module.PlantGuide})));
const BiodiversityGuide = lazy(() => import('./features/BiodiversityGuide').then(module => ({default:module.BiodiversityGuide})));
const Overview = lazy(() => import('./features/Overview').then(module => ({default:module.Overview})));
const GuideMap = lazy(() => import('./features/GuideMap').then(module => ({default:module.GuideMap})));
const DetailPanel = lazy(() => import('./features/DetailPanel').then(module => ({default:module.DetailPanel})));
const RiverfrontBirdGuide = lazy(() => import('./features/RiverfrontGuides').then(module => ({default:module.RiverfrontBirdGuide})));
const RiverfrontReptileGuide = lazy(() => import('./features/RiverfrontGuides').then(module => ({default:module.RiverfrontReptileGuide})));

type NavigationGroup = 'zoo' | 'nature' | 'visit' | 'data';


const defaultFilters: Filters = {
  search: '',
  exhibitArea: '',
  poiGroup: '',
  conservationStatus: '',
  taxonomicClass: '',
  taxonomicOrder: '',
  taxonomicFamily: '',
  diet: '',
  adoptionFocusOnly: false,
  hasCoordinates: false,
  hasTopicPage: false,
};

const tabIcons = {
  animals: LayoutList,
  plants: Sprout,
  biodiversity: Globe2,
  birds: Globe2,
  reptiles: Globe2,
  exhibits: BookOpen,
  events: CalendarDays,
  map: MapPinned,
  overview: BarChart3,
  notes: Info,
};

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Restricted storage should not block the guide.
  }
}

function useLanguage() {
  const [language, setLanguage] = useState<Language>(() =>
    safeStorageGet('taipei-zoo-guide-language') === 'en' ? 'en' : 'zh',
  );
  useEffect(() => {
    safeStorageSet('taipei-zoo-guide-language', language);
    document.documentElement.lang = language === 'zh' ? 'zh-Hant' : 'en';
  }, [language]);
  return [language, setLanguage] as const;
}

const navigationGroups: Array<{
  id: NavigationGroup;
  labelZh: string;
  labelEn: string;
  Icon: typeof LayoutList;
  tabs: Tab[];
}> = [
  { id: 'zoo', labelZh: '探索動物園', labelEn: 'Explore Zoo', Icon: LayoutList, tabs: ['animals', 'plants', 'exhibits'] },
  { id: 'nature', labelZh: '自然與野生動物', labelEn: 'Nature & Wildlife', Icon: Globe2, tabs: ['biodiversity', 'birds', 'reptiles'] },
  { id: 'visit', labelZh: '規劃參觀', labelEn: 'Plan Your Visit', Icon: MapPinned, tabs: ['map', 'events'] },
  { id: 'data', labelZh: '資料與說明', labelEn: 'Data & Notes', Icon: BarChart3, tabs: ['overview', 'notes'] },
];

function LanguageToggle({ language, setLanguage }: { language: Language; setLanguage: (value: Language) => void }) {
  return (
    <div className="language-toggle" aria-label="Language">
      <Languages size={17} />
      <button className={language === 'zh' ? 'active' : ''} onClick={() => setLanguage('zh')}>
        中文
      </button>
      <button className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>
        English
      </button>
    </div>
  );
}

function GroupedNavigation({ activeTab, setActiveTab, language }: { activeTab: Tab; setActiveTab: (tab: Tab) => void; language: Language }) {
  const t = getTranslation(language);
  const labels = {
    animals: t.animalGuide,
    plants: t.plantGuide,
    biodiversity: t.biodiversity,
    birds: language === 'zh' ? '河濱鳥類' : 'Riverfront Birds',
    reptiles: language === 'zh' ? '河濱爬蟲' : 'Riverfront Reptiles',
    exhibits: t.exhibitAreas,
    events: t.events,
    map: t.map,
    overview: t.dataOverview,
    notes: t.dataNotes,
  };
  const activeGroup = navigationGroups.find((group) => group.tabs.includes(activeTab)) ?? navigationGroups[0];
  return (
    <nav className="navigation" aria-label={language === 'zh' ? '主要導覽' : 'Primary navigation'}>
      <div className="primary-nav">
        {navigationGroups.map((group) => {
          const Icon = group.Icon;
          const isActive = group.id === activeGroup.id;
          return <button key={group.id} className={isActive ? 'active' : ''} onClick={() => setActiveTab(group.tabs[0])} aria-current={isActive ? 'page' : undefined}>
            <Icon size={18} /><span>{language === 'zh' ? group.labelZh : group.labelEn}</span>
          </button>;
        })}
      </div>
      <div
        className={`tabs secondary-tabs tab-count-${activeGroup.tabs.length}`}
        aria-label={language === 'zh' ? `${activeGroup.labelZh} 分頁` : `${activeGroup.labelEn} sections`}
      >
      {activeGroup.tabs.map((tab) => {
        const Icon = tabIcons[tab];
        return (
          <button key={tab} className={activeTab === tab ? 'active' : ''} onClick={() => setActiveTab(tab)}>
            <Icon size={18} />
            <span>{labels[tab]}</span>
          </button>
        );
      })}
      </div>
    </nav>
  );
}

function GlobalSearch({ value, onChange, language }: { value: string; onChange: (value: string) => void; language: Language }) {
  const t = getTranslation(language);
  return (
    <label className="search-field global-search">
      <Search size={18} />
      <input value={value} aria-label={t.searchPlaceholder} placeholder={t.searchPlaceholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function DataNotes({ language }: { language: Language }) {
  const t = getTranslation(language);
  return (
    <section className="notes-page">
      <h2>{t.dataNotes}</h2>
      <p>{t.exhibitDatasetNote}</p>
      <p>{t.eventDatasetNote}</p>
      <p>{t.plantDatasetNote}</p>
      <p>{t.biodiversityDataNote}</p>
      <p>{t.biodiversityInterpretationNote}</p>
      <p>{t.biodiversityZooExhibitDistinctionNote}</p>
      <p>{t.riverfrontBirdDataNote}</p>
      <p>{t.riverfrontReptileDataNote}</p>
      <p>{t.coordinateNotice}</p>
      <p className="notice">{t.zooMediaLicenseNotice}</p>
      <p className="notice">{t.zooGuideDisclaimer}</p>
    </section>
  );
}

function Footer({ language }: { language: Language }) {
  return <footer><Globe2 size={17} /><span>{getTranslation(language).footer}</span></footer>;
}

export default function App() {
  const [language, setLanguage] = useLanguage();
  const [activeTab, setActiveTab] = useState<Tab>('animals');
  const { animals, plants, biodiversity, biodiversitySummary, birds, reptiles, exhibitAreas, events, summary, loading, failed, loadDataset } = useZooGuideData(activeTab);
  const [search, setSearch] = useState('');
  const [animalFilters, setAnimalFilters] = useState<Filters>(defaultFilters);
  const [selected, setSelected] = useState<SelectedRecord | null>(null);
  const closeDetails = useCallback(() => setSelected(null), []);
  const t = getTranslation(language);
  const filters = { ...animalFilters, search };
  const isTabLoading = tabDatasets[activeTab].some((dataset) => loading.includes(dataset));
  const failures = failed.filter(key => tabDatasets[activeTab].includes(key) || (activeTab === 'map' && ['biodiversity','reptiles'].includes(key)) || (activeTab === 'biodiversity' && key === 'biodiversity')); 
  const requiredFailed = failures.some(key => tabDatasets[activeTab].includes(key));

  return (
    <div className="app">
      <header className="hero">
        <div><p className="eyebrow">Taipei Zoo Open Data</p><h1>{t.appTitle}</h1><p>{t.appSubtitle}</p></div>
        <LanguageToggle language={language} setLanguage={setLanguage} />
      </header>
      <main>
        <GroupedNavigation activeTab={activeTab} setActiveTab={setActiveTab} language={language} />
        {!['overview', 'notes'].includes(activeTab) && <GlobalSearch value={search} onChange={setSearch} language={language} />}
        {failures.length > 0 && <section role="alert" className="notice"><p>{language === 'zh' ? '部分資料暫時無法載入，並非零筆紀錄。' : 'Some datasets are unavailable, not zero records.'}</p><button type="button" onClick={() => failures.forEach(key => void loadDataset(key))}>{language === 'zh' ? '重試' : 'Retry'}</button></section>}
        <Suspense fallback={<LoadingState language={language} />}>
        {activeTab === 'map' ? (
          <GuideMap animals={filterAnimals(animals, filters)} plants={plants} biodiversity={biodiversity} reptiles={reptiles} areas={exhibitAreas} events={events} language={language} isLoading={isTabLoading} onLoadDataset={loadDataset} onSelect={setSelected} />
        ) : requiredFailed ? null : isTabLoading ? <LoadingState language={language} /> : <>
          {activeTab === 'animals' && <AnimalGuide animals={animals} filters={filters} setFilters={setAnimalFilters} language={language} onSelect={setSelected} />}
          {activeTab === 'plants' && <PlantGuide plants={plants} search={search} language={language} onSelect={setSelected} />}
          {activeTab === 'biodiversity' && <BiodiversityGuide records={biodiversity} datasetSummary={biodiversitySummary} search={search} language={language} onLoadDetails={() => void loadDataset('biodiversity')} isLoadingDetails={loading.includes('biodiversity')} onSelect={setSelected} />}
          {activeTab === 'birds' && <RiverfrontBirdGuide records={birds} search={search} language={language} onSelect={setSelected} />}
          {activeTab === 'reptiles' && <RiverfrontReptileGuide records={reptiles} search={search} language={language} onSelect={setSelected} />}
          {activeTab === 'exhibits' && <ExhibitGuide areas={exhibitAreas} animals={animals} search={search} language={language} onSelect={setSelected} />}
          {activeTab === 'events' && <EventGuide events={events} search={search} language={language} onSelect={setSelected} />}
          {activeTab === 'overview' && <Overview animals={animals} plants={plants} biodiversitySummary={biodiversitySummary} birds={birds} reptiles={reptiles} areas={exhibitAreas} events={events} summary={summary} language={language} />}
          {activeTab === 'notes' && <DataNotes language={language} />}
        </>}
        </Suspense>
      </main>
      <Footer language={language} />
      <Suspense fallback={<LoadingState language={language} />}>{selected && <DetailPanel record={selected} animals={animals} language={language} onClose={closeDetails} />}</Suspense>
    </div>
  );
}
