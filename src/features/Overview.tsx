import { getTranslation } from '../i18n';
import type { Language, TaipeiBiodiversitySpeciesSurveyPointSummary, ZooAnimal, ZooEvent, ZooExhibitArea, ZooGuideSummary, ZooPlantRecord, RiverfrontBirdObservation, RiverfrontReptileObservation } from '../models';
import { RiverfrontEcologyComparison } from '../components/RiverfrontEcologyComparison';
import { buildZooAnimalSummary } from '../utils/zooData';
import { buildTaipeiBiodiversitySpeciesSurveyPointSummary, buildZooPlantSummary } from '../utils/zooGuideData';
import { areaCategoryLabel, eventCategoryLabel, eventStatusLabel, speciesClassGroupLabel, BarList } from './shared';

export function Overview({
  animals,
  plants,
  biodiversitySummary,
  birds,
  reptiles,
  areas,
  events,
  summary,
  language,
}: {
  animals: ZooAnimal[];
  plants: ZooPlantRecord[];
  biodiversitySummary: TaipeiBiodiversitySpeciesSurveyPointSummary | null;
  birds: RiverfrontBirdObservation[];
  reptiles: RiverfrontReptileObservation[];
  areas: ZooExhibitArea[];
  events: ZooEvent[];
  summary: ZooGuideSummary;
  language: Language;
}) {
  const t = getTranslation(language);
  const animalSummary = buildZooAnimalSummary(animals);
  const plantSummary = buildZooPlantSummary(plants);
  const biodiversityData = biodiversitySummary ?? buildTaipeiBiodiversitySpeciesSurveyPointSummary([]);
  const cards = [
    [t.totalAnimalRecords, animals.length],
    [t.plantRecordCount, plants.length],
    [t.plantSpeciesCount, plantSummary.species.length],
    [t.surveyRecordCount, biodiversityData.totalRecords],
    [t.uniqueSpeciesCount, biodiversityData.uniqueSpeciesNameCount],
    [t.latestSurveyYear, biodiversityData.latestSurveyYear ?? t.unknown],
    [language === 'zh' ? '河濱鳥類紀錄' : 'Riverfront bird records', summary.riverfrontBirdObservationCount ?? 0],
    [language === 'zh' ? '河濱鳥種' : 'Riverfront bird species', summary.riverfrontBirdSpeciesCount ?? 0],
    [language === 'zh' ? '河濱爬蟲紀錄' : 'Riverfront reptile records', summary.riverfrontReptileObservationCount ?? 0],
    [language === 'zh' ? '河濱爬蟲物種' : 'Riverfront reptile species', summary.riverfrontReptileSpeciesCount ?? 0],
    [language === 'zh' ? '河濱爬蟲記錄個體總數' : 'Riverfront reptile recorded individuals', summary.riverfrontReptileIndividualCount ?? 0],
    [t.plantFamilyCount, summary.plantFamilyCount ?? 0],
    [t.exhibitAreaCount, areas.length],
    [t.exhibitAreasWithCoordinates, areas.filter((area) => area.coordinateStatus === 'valid').length],
    [t.exhibitAreasLinkedToAnimals, areas.filter((area) => area.relatedAnimalIds?.length).length],
    [t.eventCount, events.length],
    [t.ongoingEventCount, summary.ongoingEventCount],
    [t.upcomingEventCount, summary.upcomingEventCount],
    [t.pausedOrCancelledEventCount, summary.pausedOrCancelledEventCount],
  ];
  return (
    <section className="dashboard">
      <section className="summary-cards">{cards.map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</section>
      <div className="overview-facts">
        <p><strong>{t.eventDateRange}</strong><span>{summary.eventDateMin} – {summary.eventDateMax}</span></p>
        <p><strong>{t.mostCommonEventLocation}</strong><span>{summary.byEventLocation[0]?.locationName ?? t.unknown}</span></p>
      </div>
      <RiverfrontEcologyComparison birds={birds} reptiles={reptiles} language={language} />
      <div className="chart-grid">
        <BarList title={t.exhibitAreasByCategory} rows={summary.byExhibitAreaCategory.map((row) => ({ label: areaCategoryLabel(row.areaCategory, language), count: row.count }))} />
        <BarList title={t.animalsByExhibitArea} rows={animalSummary.byExhibitArea.map((row) => ({ label: row.exhibitArea, count: row.count }))} />
        <BarList title={t.plantsByFamily} rows={plantSummary.byFamily.map((row) => ({ label: row.familyRaw, count: row.uniquePlantCount }))} />
        <BarList title={t.plantsByLocation} rows={plantSummary.byLocationArea.map((row) => ({ label: row.locationArea, count: row.uniquePlantCount }))} />
        <BarList title={t.speciesClasses} rows={biodiversityData.bySpeciesClassGroup.map((row) => ({ label: speciesClassGroupLabel(row.speciesClassGroup, language), count: row.recordCount }))} />
        <BarList title={t.yearlyTrends} rows={biodiversityData.bySurveyYear.map((row) => ({ label: String(row.surveyYear), count: row.recordCount }))} />
        <BarList title={t.eventsByCategory} rows={summary.byEventCategory.map((row) => ({ label: eventCategoryLabel(row.eventCategory, language), count: row.count }))} />
        <BarList title={t.eventsByStatus} rows={summary.byEventStatus.map((row) => ({ label: eventStatusLabel(row.eventStatus, language), count: row.count }))} />
        <BarList title={t.eventsByMonth} rows={summary.byEventMonth.map((row) => ({ label: row.month, count: row.count }))} />
        <BarList title={t.eventsByLocation} rows={summary.byEventLocation.map((row) => ({ label: row.locationName, count: row.count }))} />
      </div>
    </section>
  );
}

