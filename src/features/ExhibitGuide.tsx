import { useState } from 'react';
import { getTranslation } from '../i18n';
import type { ExhibitAreaCategory, Language, ZooAnimal, ZooExhibitArea } from '../models';
import { ResultLine, EmptyState, areaCategoryLabel } from './shared';

export function ExhibitGuide({
  areas,
  animals,
  search,
  language,
  onSelect,
}: {
  areas: ZooExhibitArea[];
  animals: ZooAnimal[];
  search: string;
  language: Language;
  onSelect: (area: ZooExhibitArea) => void;
}) {
  const t = getTranslation(language);
  const [category, setCategory] = useState('');
  const [hasMemo, setHasMemo] = useState(false);
  const [hasOfficialLink, setHasOfficialLink] = useState(false);
  const [hasRelatedAnimals, setHasRelatedAnimals] = useState(false);
  const query = search.trim().toLocaleLowerCase();
  const filtered = areas.filter((area) => {
    if (query && ![area.areaName, area.description, area.memo].some((value) => value?.toLocaleLowerCase().includes(query))) return false;
    if (category && area.areaCategory !== category) return false;
    if (hasMemo && !area.memo) return false;
    if (hasOfficialLink && !area.officialUrl) return false;
    if (hasRelatedAnimals && !area.relatedAnimalIds?.length) return false;
    return true;
  });
  const animalById = new Map(animals.map((animal) => [animal.id, animal]));
  return (
    <>
      <header className="section-heading">
        <h2>{t.exhibitAreas}</h2>
        <p>{t.exhibitSubtitle}</p>
      </header>
      <section className="filters">
        <div className="filter-grid compact">
          <label>
            {t.areaCategory}
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">{t.all}</option>
              {['outdoor', 'indoor', 'education', 'special_exhibition', 'other'].map((value) => (
                <option key={value} value={value}>
                  {areaCategoryLabel(value as ExhibitAreaCategory, language)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="toggles">
          <label><input type="checkbox" checked={hasMemo} onChange={(event) => setHasMemo(event.target.checked)} />{t.hasMemo}</label>
          <label><input type="checkbox" checked={hasOfficialLink} onChange={(event) => setHasOfficialLink(event.target.checked)} />{t.hasTopicPage}</label>
          <label><input type="checkbox" checked={hasRelatedAnimals} onChange={(event) => setHasRelatedAnimals(event.target.checked)} />{t.hasRelatedAnimals}</label>
        </div>
      </section>
      <ResultLine count={filtered.length} language={language} />
      {filtered.length ? (
        <section className="directory-grid">
          {filtered.map((area) => (
            <article className="animal-card exhibit-card" key={area.id}>
              <div>
                <p className="eyebrow">{areaCategoryLabel(area.areaCategory, language)}</p>
                <h3>{area.areaName}</h3>
              </div>
              <p>{area.description}</p>
              {area.memo && <p className="notice subtle">{area.memo}</p>}
              <div className="tags">
                <span>{area.relatedAnimalIds?.length ?? 0} {t.relatedAnimalCount}</span>
                {area.relatedAnimalIds?.slice(0, 3).map((id) => animalById.get(id)?.nameZh).filter(Boolean).map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </div>
              <button onClick={() => onSelect(area)}>{t.viewDetails}</button>
            </article>
          ))}
        </section>
      ) : (
        <EmptyState language={language} />
      )}
    </>
  );
}

