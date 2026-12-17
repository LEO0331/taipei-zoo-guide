import { getTranslation } from '../i18n';
import type { ExhibitAreaCategory, BiodiversitySpeciesClassGroup, BiodiversitySurveyMethodCategory, Language, TaipeiBiodiversitySpeciesSurveyPointRecord, ZooAnimal, ZooEvent, ZooEventCategory, ZooEventStatus, ZooExhibitArea, ZooPlantRecord, RiverfrontBirdObservation, RiverfrontReptileObservation } from '../models';
export type SelectedRecord = ZooAnimal | ZooPlantRecord | TaipeiBiodiversitySpeciesSurveyPointRecord | ZooExhibitArea | ZooEvent | RiverfrontBirdObservation | RiverfrontReptileObservation;
export type MapPoint = { id: string; latitude: number; longitude: number };

export const formatTableCoordinate = (value: number | null) => value?.toFixed(4) ?? '';


export function ResultLine({ count, language }: { count: number; language: Language }) {
  const t = getTranslation(language);
  return (
    <div className="result-line">
      <strong>{count}</strong>
      <span>{t.filteredRecords}</span>
    </div>
  );
}

export function EmptyState({ language }: { language: Language }) {
  return <p className="empty-state">{getTranslation(language).noRecords}</p>;
}

export function LoadingState({ language }: { language: Language }) {
  return <p className="empty-state" role="status">{language === 'zh' ? '正在載入此分頁資料…' : 'Loading this section’s data…'}</p>;
}


export function areaCategoryLabel(category: ExhibitAreaCategory, language: Language): string {
  const t = getTranslation(language);
  return {
    outdoor: t.outdoorArea,
    indoor: t.indoorArea,
    education: t.educationArea,
    special_exhibition: t.specialExhibitionArea,
    other: t.otherArea,
    unknown: t.unknown,
  }[category];
}


export function eventCategoryLabel(category: ZooEventCategory, language: Language): string {
  const t = getTranslation(language);
  return {
    scheduled_course: t.scheduledCourse,
    keeper_talk: t.keeperTalk,
    education_station: t.educationStation,
    special_exhibition: t.specialExhibition,
    paused_or_cancelled: t.pausedOrCancelled,
    other: language === 'zh' ? '其他活動' : 'Other',
    unknown: t.unknown,
  }[category];
}

export function eventStatusLabel(status: ZooEventStatus, language: Language): string {
  const t = getTranslation(language);
  return {
    upcoming: t.upcoming,
    ongoing: t.ongoing,
    past: t.past,
    cancelled_or_paused: t.pausedOrCancelled,
    unknown: t.unknown,
  }[status];
}


export function sortedUnique(values: Array<string | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
}


export function speciesClassGroupLabel(group: BiodiversitySpeciesClassGroup, language: Language) {
  const t = getTranslation(language);
  return {
    bird: t.bird,
    mammal: t.mammal,
    reptile: t.reptile,
    amphibian: t.amphibian,
    fish: t.fish,
    insect: t.insect,
    arachnid: t.arachnid,
    crustacean: t.crustacean,
    mollusk: t.mollusk,
    plant: t.plant,
    fungus: t.fungus,
    other: t.other,
    unknown: t.unknown,
  }[group];
}

export function surveyMethodCategoryLabel(category: BiodiversitySurveyMethodCategory, language: Language) {
  const t = getTranslation(language);
  return {
    visual_observation: t.visualObservation,
    transect: t.transect,
    point_count: t.pointCount,
    trap: t.trap,
    netting: t.netting,
    audio: t.audio,
    camera: t.camera,
    literature_or_record: t.literatureOrRecord,
    other: t.other,
    unknown: t.unknown,
  }[category];
}


export function downloadCsv(filename: string, header: string, rows: string[]) {
  const url = URL.createObjectURL(new Blob([[header, ...rows].join('\n')], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}


export function BarList({ title, rows }: { title: string; rows: Array<{ id?: string; label: string; count: number }> }) {
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <section className="chart-block">
      <h3>{title}</h3>
      {rows.slice(0, 10).map((row, index) => (
        <div className="bar-row" key={row.id ?? `${row.label}-${index}`}>
          <span>{row.label}</span><div><i style={{ width: `${(row.count / max) * 100}%` }} /></div><b>{row.count}</b>
        </div>
      ))}
    </section>
  );
}

