import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { getTranslation } from '../i18n';
import type { Language, ZooAnimal } from '../models';
import { getOfficialTopicPageUrl } from '../utils/zooData';
import { areaCategoryLabel, eventCategoryLabel, eventStatusLabel, speciesClassGroupLabel } from './shared';
import type { SelectedRecord } from './shared';

function DetailRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return <div className="detail-row"><dt>{label}</dt><dd>{value}</dd></div>;
}

export function DetailPanel({
  record,
  animals,
  language,
  onClose,
}: {
  record: SelectedRecord;
  animals: ZooAnimal[];
  language: Language;
  onClose: () => void;
}) {
  const t = getTranslation(language);
  useEffect(() => {
    const prior=document.activeElement instanceof HTMLElement?document.activeElement:null;
    document.querySelector<HTMLElement>('.detail-panel .close')?.focus();
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose();};
    document.addEventListener('keydown',close);
    return ()=>{document.removeEventListener('keydown',close);prior?.focus();};
  },[record,onClose]);
  if ('module' in record && record.module === 'exhibit_areas') {
    const related = new Map(animals.map((animal) => [animal.id, animal]));
    return (
      <aside className="detail-panel" aria-label={record.areaName}>
        <button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <p className="eyebrow">{areaCategoryLabel(record.areaCategory, language)}</p>
        <h2>{record.areaName}</h2>
        <p>{record.description}</p>
        {record.officialUrl && <a className="primary-link" href={record.officialUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} />{t.openOfficialPage}</a>}
        <dl><DetailRow label={t.memo} value={record.memo} /><DetailRow label={t.relatedAnimalCount} value={String(record.relatedAnimalIds?.length ?? 0)} /><DetailRow label="WGS84" value={record.latitude !== undefined && record.longitude !== undefined ? `${record.latitude}, ${record.longitude}` : undefined} /></dl>
        {!!record.relatedAnimalIds?.length && <section><h3>{t.relatedAnimals}</h3><div className="tags">{record.relatedAnimalIds.map((id) => related.get(id)?.nameZh).filter(Boolean).map((name) => <span key={name}>{name}</span>)}</div></section>}
        {record.imageUrl && <p className="notice subtle">{t.zooMediaLicenseNotice}</p>}
      </aside>
    );
  }
  if ('module' in record && record.module === 'events') {
    return (
      <aside className="detail-panel" aria-label={record.title}>
        <button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <p className="eyebrow">{eventCategoryLabel(record.eventCategory, language)} · {eventStatusLabel(record.eventStatus, language)}</p>
        <h2>{record.title}</h2>
        <p>{record.summary || record.brief}</p>
        {record.officialUrl && <a className="primary-link" href={record.officialUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} />{t.openOfficialPage}</a>}
        <dl>
          <DetailRow label={t.startDate} value={record.startDate} /><DetailRow label={t.endDate} value={record.endDate} />
          <DetailRow label={t.eventTime} value={record.timeText} /><DetailRow label={t.eventLocation} value={record.locationName} />
          <DetailRow label={t.keywords} value={record.keywords.join('、')} /><DetailRow label="WGS84" value={record.latitude !== undefined && record.longitude !== undefined ? `${record.latitude}, ${record.longitude}` : undefined} />
        </dl>
        <p className="notice subtle">{t.zooEventNotice}</p>
        {record.imageUrl && <p className="notice subtle">{t.zooMediaLicenseNotice}</p>}
      </aside>
    );
  }
  if ('module' in record && record.module === 'plants') {
    return (
      <aside className="detail-panel" aria-label={record.chineseName}>
        <button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <p className="eyebrow">{[record.familyRaw, record.genusRaw].filter(Boolean).join(' · ')}</p>
        <h2>{record.chineseName}</h2>
        {record.englishName && <p className="latin">{record.englishName}</p>}
        {record.scientificName && <em>{record.scientificName}</em>}
        <p>{record.brief || record.summary}</p>
        <dl>
          <DetailRow label={t.alias} value={record.alsoKnown.join('、')} />
          <DetailRow label={t.plantFamily} value={record.familyRaw} />
          <DetailRow label={t.plantGenus} value={record.genusRaw} />
          <DetailRow label={t.plantLocation} value={record.locationAreas.join('、')} />
          <DetailRow label={t.plantFeatures} value={record.features} />
          <DetailRow label={t.plantUse} value={record.functionAndApplication} />
          <DetailRow label={t.updatedDate} value={record.updatedDate} />
          <DetailRow label="WGS84" value={record.latitude !== undefined && record.longitude !== undefined ? `${record.latitude}, ${record.longitude}` : undefined} />
        </dl>
        {!!record.mediaReferences.length && (
          <section>
            <h3>{t.mediaLinks}</h3>
            <div className="media-list">
              {record.mediaReferences.filter((media) => media.url).map((media, index) => (
                <a key={`${media.kind}-${index}`} href={media.url} target="_blank" rel="noreferrer"><ExternalLink size={16} />{media.alt || media.kind}</a>
              ))}
            </div>
            <p className="notice subtle">{t.zooMediaLicenseNotice}</p>
          </section>
        )}
      </aside>
    );
  }
  if ('module' in record && record.module === 'taipei_biodiversity_species_survey_points') {
    return (
      <aside className="detail-panel" aria-label={record.speciesName}>
        <button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <p className="eyebrow">{t.biodiversity} · {speciesClassGroupLabel(record.speciesClassGroup, language)}</p>
        <h2>{record.speciesName || t.unknown}</h2>
        <p>{t.biodiversityPopupNotice}</p>
        <dl>
          <DetailRow label={t.surveyDate} value={record.surveyDate} />
          <DetailRow label={t.speciesClass} value={record.speciesClass} />
          <DetailRow label={t.observationCount} value={record.observationCount?.toString()} />
          <DetailRow label={t.surveyMethod} value={record.surveyMethod} />
          <DetailRow label={t.coordinateUncertainty} value={record.coordinateUncertaintyRaw} />
          <DetailRow label={t.resourceYear} value={record.resourceYear?.toString()} />
          <DetailRow label={t.coordinateSystem} value={record.coordinateSystem} />
          <DetailRow label={t.distanceToTaipeiZoo} value={record.distanceToTaipeiZooKm !== undefined ? `${record.distanceToTaipeiZooKm} km` : undefined} />
          <DetailRow label="WGS84" value={record.latitude !== undefined && record.longitude !== undefined ? `${record.latitude}, ${record.longitude}` : undefined} />
          <DetailRow label={t.source} value={record.source} />
        </dl>
        <p className="notice subtle">{t.biodiversityInterpretationNote}</p>
        <p className="notice subtle">{t.wildlifeRespectNote}</p>
      </aside>
    );
  }
  if ('module' in record && record.module === 'riverfront_bird_observations') {
    return (
      <aside className="detail-panel" aria-label={record.commonNameZh}>
        <button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button>
        <p className="eyebrow">Historical riverfront observation</p>
        <h2>{record.commonNameZh}</h2>
        <p className="latin">{record.scientificName}</p>
        <dl>
          <DetailRow label="Family" value={record.familyName} /><DetailRow label="Source status" value={record.statusRaw} />
          <DetailRow label="Observation period" value={record.observationPeriod ?? undefined} /><DetailRow label="Date precision" value={record.datePrecision} />
          <DetailRow label="River area" value={record.region} /><DetailRow label="Recorded individuals" value={record.observedCount?.toString()} />
          <DetailRow label="Endemic" value={record.endemicRaw} /><DetailRow label="Alien" value={record.alienRaw} />
          <DetailRow label="TWD97" value={`${record.xTwd97Raw}, ${record.yTwd97Raw}`} /><DetailRow label="WGS84" value={record.longitude !== null && record.latitude !== null ? `${record.latitude}, ${record.longitude}` : undefined} />
        </dl>
        <p className="notice subtle">Historical survey record only; it does not establish current presence or a guaranteed sighting.</p>
      </aside>
    );
  }
  if ('module' in record && record.module === 'riverfront_reptile_observations') {
    return <aside className="detail-panel" aria-label={record.commonNameZh}><button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button><p className="eyebrow">Historical riverfront observation</p><h2>{record.commonNameZh}</h2><p className="latin">{record.scientificName}</p><dl><DetailRow label="Group" value={record.group} /><DetailRow label="Family" value={record.familyName} /><DetailRow label="Observation period" value={record.observationPeriod ?? undefined} /><DetailRow label="Time" value={record.observationTime ?? undefined} /><DetailRow label="River area" value={record.region} /><DetailRow label="Recorded individuals" value={record.observedCount?.toString()} /><DetailRow label="TWD97" value={`${record.xTwd97Raw}, ${record.yTwd97Raw}`} /><DetailRow label="WGS84" value={record.longitude !== null && record.latitude !== null ? `${record.latitude}, ${record.longitude}` : undefined} /></dl><p className="notice subtle">Historical survey record only. Keep an appropriate distance; do not touch, feed, capture, or disturb wildlife.</p></aside>;
  }
  const animal = record as ZooAnimal;
  const topicUrl = getOfficialTopicPageUrl(animal);
  return (
    <aside className="detail-panel" aria-label={animal.nameZh}>
      <button className="icon-button close" onClick={onClose} aria-label="Close"><X size={20} /></button>
      <p className="eyebrow">{animal.exhibitArea} · {animal.poiGroup}</p>
      <h2>{animal.nameZh}</h2>
      {animal.nameEn && <p className="latin">{animal.nameEn}</p>}
      {animal.scientificName && <em>{animal.scientificName}</em>}
      <p>{animal.summary}</p>
      {topicUrl && <a className="primary-link" href={topicUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} />{t.openOfficialPage}</a>}
      <dl>
        <DetailRow label={t.alias} value={animal.alias} /><DetailRow label={t.conservationStatus} value={animal.conservationStatus} />
        <DetailRow label={t.taxonomicClass} value={animal.taxonomy.className} /><DetailRow label={t.geographicDistribution} value={animal.geographicDistribution} />
        <DetailRow label={t.habitat} value={animal.habitat} /><DetailRow label={t.morphology} value={animal.morphology} />
        <DetailRow label={t.behavior} value={animal.behavior} /><DetailRow label={t.diet} value={animal.diet} />
        <DetailRow label={t.threats} value={animal.threats} /><DetailRow label={t.interpretation} value={animal.interpretation} />
      </dl>
      {!!animal.media.length && <p className="notice subtle">{t.zooMediaLicenseNotice}</p>}
    </aside>
  );
}

