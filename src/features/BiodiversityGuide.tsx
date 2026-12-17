import { useState } from 'react';
import { Search } from 'lucide-react';
import { getTranslation } from '../i18n';
import type { BiodiversitySpeciesClassGroup, BiodiversitySurveyMethodCategory, Language, TaipeiBiodiversitySpeciesSurveyPointRecord, TaipeiBiodiversitySpeciesSurveyPointSummary } from '../models';
import { biodiversitySpeciesLabel } from '../utils/biodiversitySpeciesLabels';
import { buildTaipeiBiodiversitySpeciesSurveyPointSummary } from '../utils/zooGuideData';
import { ResultLine, sortedUnique, speciesClassGroupLabel, surveyMethodCategoryLabel, BarList } from './shared';

export function BiodiversityGuide({
  records,
  datasetSummary,
  search,
  language,
  onLoadDetails,
  isLoadingDetails,
  onSelect,
}: {
  records: TaipeiBiodiversitySpeciesSurveyPointRecord[];
  datasetSummary: TaipeiBiodiversitySpeciesSurveyPointSummary | null;
  search: string;
  language: Language;
  onLoadDetails: () => void;
  isLoadingDetails: boolean;
  onSelect: (record: TaipeiBiodiversitySpeciesSurveyPointRecord) => void;
}) {
  const t = getTranslation(language);
  const [year, setYear] = useState('');
  const [classGroup, setClassGroup] = useState('');
  const [method, setMethod] = useState('');
  const [withinTaipei, setWithinTaipei] = useState(false);
  const [nearZoo, setNearZoo] = useState(false);
  const hasDetails = records.length > 0;
  const years = hasDetails ? sortedUnique(records.map((record) => record.surveyYear?.toString())) : datasetSummary?.bySurveyYear.map((row) => String(row.surveyYear)) ?? [];
  const classGroups = hasDetails ? sortedUnique(records.map((record) => record.speciesClassGroup)) : datasetSummary?.bySpeciesClassGroup.map((row) => row.speciesClassGroup) ?? [];
  const methods = hasDetails ? sortedUnique(records.map((record) => record.surveyMethodCategory)) : datasetSummary?.bySurveyMethodCategory.map((row) => row.surveyMethodCategory) ?? [];
  const query = search.trim().toLocaleLowerCase();
  const filtered = records.filter((record) => {
    const searchable = [record.speciesName, record.speciesClass, record.surveyMethod, record.surveyYear?.toString(), record.resourceName];
    if (query && !searchable.some((value) => value?.toLocaleLowerCase().includes(query))) return false;
    if (year && record.surveyYear?.toString() !== year) return false;
    if (classGroup && record.speciesClassGroup !== classGroup) return false;
    if (method && record.surveyMethodCategory !== method) return false;
    if (withinTaipei && !record.isWithinTaipeiBounds) return false;
    if (nearZoo && !record.isNearZooArea) return false;
    return true;
  });
  const summary = hasDetails ? buildTaipeiBiodiversitySpeciesSurveyPointSummary(filtered) : datasetSummary ?? buildTaipeiBiodiversitySpeciesSurveyPointSummary([]);
  const cards = [
    [t.surveyRecordCount, summary.totalRecords],
    [t.surveyYearRange, summary.minSurveyYear && summary.maxSurveyYear ? `${summary.minSurveyYear}-${summary.maxSurveyYear}` : t.unknown],
    [t.latestSurveyYear, summary.latestSurveyYear ?? t.unknown],
    [t.uniqueSpeciesCount, summary.uniqueSpeciesNameCount],
    [t.recordsWithinTaipeiBounds, summary.recordsWithinTaipeiBounds],
    [t.recordsNearTaipeiZooArea, summary.recordsNearZooArea],
  ];
  return (
    <>
      <header className="section-heading">
        <h2>{t.taipeiBiodiversitySpeciesSurveyPoints}</h2>
        <p>{t.biodiversitySubtitle}</p>
      </header>
      {hasDetails ? <section className="filters">
        <div className="filter-grid compact">
          <label>{t.surveyYear}<select value={year} onChange={(event) => setYear(event.target.value)}><option value="">{t.all}</option>{years.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>{t.speciesClassGroup}<select value={classGroup} onChange={(event) => setClassGroup(event.target.value)}><option value="">{t.all}</option>{classGroups.map((value) => <option key={value} value={value}>{speciesClassGroupLabel(value as BiodiversitySpeciesClassGroup, language)}</option>)}</select></label>
          <label>{t.surveyMethodCategory}<select value={method} onChange={(event) => setMethod(event.target.value)}><option value="">{t.all}</option>{methods.map((value) => <option key={value} value={value}>{surveyMethodCategoryLabel(value as BiodiversitySurveyMethodCategory, language)}</option>)}</select></label>
        </div>
        <div className="toggles">
          <label><input type="checkbox" checked={withinTaipei} onChange={(event) => setWithinTaipei(event.target.checked)} />{t.withinTaipeiBounds}</label>
          <label><input type="checkbox" checked={nearZoo} onChange={(event) => setNearZoo(event.target.checked)} />{t.nearTaipeiZooArea}</label>
        </div>
      </section>
      : <section className="notice biodiversity-details-prompt">
        <p>{language === 'zh' ? '概覽與圖表使用輕量摘要載入。若要搜尋、篩選或查看逐筆調查資料，才需下載完整的 72,286 筆紀錄（約 113 MB）。' : 'The overview and charts load from a lightweight summary. Search, filters, and individual survey records require the full 72,286-record download (about 113 MB).'}</p>
        <button className="primary-button" onClick={onLoadDetails} disabled={isLoadingDetails}>{isLoadingDetails ? (language === 'zh' ? '正在載入詳細紀錄…' : 'Loading detailed records…') : (language === 'zh' ? '載入詳細紀錄' : 'Load detailed records')}</button>
      </section>}
      <ResultLine count={hasDetails ? filtered.length : summary.totalRecords} language={language} />
      <p className="notice subtle">{t.biodiversityMapNotice}</p>
      <section className="summary-cards">{cards.map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</section>
      <div className="chart-grid">
        <BarList title={t.speciesClasses} rows={summary.bySpeciesClassGroup.map((row) => ({ label: speciesClassGroupLabel(row.speciesClassGroup, language), count: row.recordCount }))} />
        <BarList title={t.surveyMethods} rows={summary.bySurveyMethodCategory.map((row) => ({ label: surveyMethodCategoryLabel(row.surveyMethodCategory, language), count: row.recordCount }))} />
        <BarList title={t.yearlyTrends} rows={summary.bySurveyYear.map((row) => ({ label: String(row.surveyYear), count: row.recordCount }))} />
        <BarList title={t.mostRecordedSpecies} rows={summary.topSpeciesByRecordCount.map((row, index) => ({ id: `${row.speciesName}-${index}`, label: biodiversitySpeciesLabel(row.speciesName, language), count: row.recordCount }))} />
      </div>
      <p className="notice subtle">{t.biodiversityChartNotice}</p>
      {hasDetails && <div className="table-wrap biodiversity-table">
        <table>
          <thead><tr><th>{t.surveyDate}</th><th>{t.speciesClass}</th><th>{t.speciesName}</th><th>{t.observationCount}</th><th>{t.surveyMethod}</th><th>{t.coordinateUncertainty}</th><th>{t.resourceYear}</th></tr></thead>
          <tbody>{filtered.slice(0, 100).map((record) => (
            <tr key={record.id} onClick={() => onSelect(record)}>
              <td>{record.surveyDate}</td><td>{record.speciesClass}</td><td>{record.speciesName}</td><td>{record.observationCount}</td><td>{record.surveyMethod}</td><td>{record.coordinateUncertaintyRaw}</td><td>{record.resourceYear}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      }
      <p className="notice subtle">{t.biodiversityZooExhibitDistinctionNote}</p>
      <p className="notice subtle">{t.wildlifeRespectNote}</p>
    </>
  );
}

