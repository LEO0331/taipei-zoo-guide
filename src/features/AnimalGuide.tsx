import { useMemo } from 'react';
import { getTranslation } from '../i18n';
import type { Filters, Language, ZooAnimal } from '../models';
import { filterAnimals, getFilterOptions } from '../utils/zooData';
import { ResultLine, EmptyState } from './shared';

function AnimalFilters({
  animals,
  filters,
  setFilters,
  language,
}: {
  animals: ZooAnimal[];
  filters: Filters;
  setFilters: (filters: Filters) => void;
  language: Language;
}) {
  const t = getTranslation(language);
  const options = useMemo(() => getFilterOptions(animals), [animals]);
  const update = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });
  const select = (label: string, key: keyof Filters, values: string[]) => (
    <label>
      {label}
      <select value={String(filters[key])} onChange={(event) => update({ [key]: event.target.value })}>
        <option value="">{t.all}</option>
        {values.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section className="filters">
      <div className="filter-grid compact">
        {select(t.exhibitArea, 'exhibitArea', options.exhibitAreas)}
        {select(t.conservationStatus, 'conservationStatus', options.conservationStatuses)}
        {select(t.taxonomicClass, 'taxonomicClass', options.taxonomicClasses)}
        {select(t.diet, 'diet', options.diets)}
      </div>
      <div className="toggles">
        <label>
          <input
            type="checkbox"
            checked={filters.adoptionFocusOnly}
            onChange={(event) => update({ adoptionFocusOnly: event.target.checked })}
          />
          {t.adoptionFocusSpecies}
        </label>
        <label>
          <input
            type="checkbox"
            checked={filters.hasCoordinates}
            onChange={(event) => update({ hasCoordinates: event.target.checked })}
          />
          {t.hasCoordinates}
        </label>
        <label>
          <input
            type="checkbox"
            checked={filters.hasTopicPage}
            onChange={(event) => update({ hasTopicPage: event.target.checked })}
          />
          {t.hasTopicPage}
        </label>
      </div>
    </section>
  );
}

function AnimalCard({ animal, language, onSelect }: { animal: ZooAnimal; language: Language; onSelect: () => void }) {
  const t = getTranslation(language);
  return (
    <article className="animal-card">
      <div>
        <p className="eyebrow">{[animal.exhibitArea, animal.conservationStatus].filter(Boolean).join(' · ')}</p>
        <h3>{animal.nameZh}</h3>
        {animal.nameEn && <p>{animal.nameEn}</p>}
        {animal.scientificName && <em>{animal.scientificName}</em>}
      </div>
      {animal.summary && <p>{animal.summary}</p>}
      <div className="tags">
        {[animal.taxonomy.className, animal.diet, animal.poiGroup].filter(Boolean).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      <button onClick={onSelect}>{t.viewDetails}</button>
    </article>
  );
}

export function AnimalGuide({
  animals,
  filters,
  setFilters,
  language,
  onSelect,
}: {
  animals: ZooAnimal[];
  filters: Filters;
  setFilters: (filters: Filters) => void;
  language: Language;
  onSelect: (animal: ZooAnimal) => void;
}) {
  const filtered = useMemo(() => filterAnimals(animals, filters), [animals, filters]);
  return (
    <>
      <AnimalFilters animals={animals} filters={filters} setFilters={setFilters} language={language} />
      <ResultLine count={filtered.length} language={language} />
      {filtered.length ? (
        <section className="directory-grid">
          {filtered.map((animal, index) => (
            <AnimalCard key={`${animal.id}-${index}`} animal={animal} language={language} onSelect={() => onSelect(animal)} />
          ))}
        </section>
      ) : (
        <EmptyState language={language} />
      )}
    </>
  );
}

