import { useState } from 'react';
import { getTranslation } from '../i18n';
import type { Language, ZooPlantRecord } from '../models';
import { buildZooPlantSummary } from '../utils/zooGuideData';
import { ResultLine, EmptyState, sortedUnique, BarList } from './shared';

export function PlantGuide({
  plants,
  search,
  language,
  onSelect,
}: {
  plants: ZooPlantRecord[];
  search: string;
  language: Language;
  onSelect: (plant: ZooPlantRecord) => void;
}) {
  const t = getTranslation(language);
  const [family, setFamily] = useState('');
  const [genus, setGenus] = useState('');
  const [location, setLocation] = useState('');
  const [hasScientificName, setHasScientificName] = useState(false);
  const [hasCoordinates, setHasCoordinates] = useState(false);
  const [hasFeatures, setHasFeatures] = useState(false);
  const [hasUse, setHasUse] = useState(false);
  const [hasMedia, setHasMedia] = useState(false);
  const families = sortedUnique(plants.map((plant) => plant.familyRaw));
  const genera = sortedUnique(plants.map((plant) => plant.genusRaw));
  const locations = sortedUnique(plants.flatMap((plant) => plant.locationAreas));
  const query = search.trim().toLocaleLowerCase();
  const filtered = plants.filter((plant) => {
    const searchable = [
      plant.chineseName,
      plant.englishName,
      plant.scientificName,
      plant.familyRaw,
      plant.genusRaw,
      plant.locationRaw,
      plant.brief,
      plant.features,
      plant.keywords.join(' '),
      plant.alsoKnown.join(' '),
    ];
    if (query && !searchable.some((value) => value?.toLocaleLowerCase().includes(query))) return false;
    if (family && plant.familyRaw !== family) return false;
    if (genus && plant.genusRaw !== genus) return false;
    if (location && !plant.locationAreas.includes(location)) return false;
    if (hasScientificName && !plant.scientificName) return false;
    if (hasCoordinates && plant.coordinateStatus !== 'valid') return false;
    if (hasFeatures && !plant.features) return false;
    if (hasUse && !plant.functionAndApplication) return false;
    if (hasMedia && !plant.mediaReferences.length) return false;
    return true;
  });
  const summary = buildZooPlantSummary(filtered);
  const firstBySpecies = new Map(summary.species.map((species) => [species.speciesKey, filtered.find((plant) => plant.scientificName === species.scientificName || plant.chineseName === species.chineseName)]));
  return (
    <>
      <header className="section-heading">
        <h2>{t.plantGuide}</h2>
        <p>{t.plantSubtitle}</p>
      </header>
      <section className="filters">
        <div className="filter-grid compact">
          <label>{t.plantFamily}<select value={family} onChange={(event) => setFamily(event.target.value)}><option value="">{t.all}</option>{families.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>{t.plantGenus}<select value={genus} onChange={(event) => setGenus(event.target.value)}><option value="">{t.all}</option>{genera.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>{t.plantLocation}<select value={location} onChange={(event) => setLocation(event.target.value)}><option value="">{t.all}</option>{locations.map((value) => <option key={value}>{value}</option>)}</select></label>
        </div>
        <div className="toggles">
          <label><input type="checkbox" checked={hasScientificName} onChange={(event) => setHasScientificName(event.target.checked)} />{t.hasScientificName}</label>
          <label><input type="checkbox" checked={hasCoordinates} onChange={(event) => setHasCoordinates(event.target.checked)} />{t.hasCoordinates}</label>
          <label><input type="checkbox" checked={hasFeatures} onChange={(event) => setHasFeatures(event.target.checked)} />{t.hasPlantFeatures}</label>
          <label><input type="checkbox" checked={hasUse} onChange={(event) => setHasUse(event.target.checked)} />{t.hasPlantUse}</label>
          <label><input type="checkbox" checked={hasMedia} onChange={(event) => setHasMedia(event.target.checked)} />{t.hasMediaReference}</label>
        </div>
      </section>
      <ResultLine count={filtered.length} language={language} />
      <p className="notice subtle">{t.plantDatasetNotice}</p>
      {summary.species.length ? (
        <>
          <section className="directory-grid">
            {summary.species.map((species) => {
              const plant = firstBySpecies.get(species.speciesKey);
              return (
                <article className="animal-card plant-card" key={species.speciesKey}>
                  <div>
                    <p className="eyebrow">{[species.familyChinese, species.genusChinese].filter(Boolean).join(' · ')}</p>
                    <h3>{species.chineseName}</h3>
                    {species.englishName && <p>{species.englishName}</p>}
                    {species.scientificName && <em>{species.scientificName}</em>}
                  </div>
                  <div className="tags">
                    <span>{species.recordCount} {t.plantRecordUnit}</span>
                    <span>{species.coordinateCount} {t.coordinatePointUnit}</span>
                    {species.locationAreas.slice(0, 3).map((area) => <span key={area}>{area}</span>)}
                  </div>
                  {plant && <button onClick={() => onSelect(plant)}>{t.viewDetails}</button>}
                </article>
              );
            })}
          </section>
          <div className="chart-grid">
            <BarList title={t.plantsByFamily} rows={summary.byFamily.map((row) => ({ label: row.familyRaw, count: row.uniquePlantCount }))} />
            <BarList title={t.plantsByGenus} rows={summary.byGenus.map((row) => ({ label: row.genusRaw, count: row.uniquePlantCount }))} />
            <BarList title={t.plantsByLocation} rows={summary.byLocationArea.map((row) => ({ label: row.locationArea, count: row.uniquePlantCount }))} />
          </div>
        </>
      ) : (
        <EmptyState language={language} />
      )}
    </>
  );
}

