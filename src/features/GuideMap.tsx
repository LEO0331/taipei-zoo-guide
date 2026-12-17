import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation } from 'lucide-react';
import { getTranslation } from '../i18n';
import type { Language, TaipeiBiodiversitySpeciesSurveyPointRecord, ZooAnimal, ZooEvent, ZooExhibitArea, ZooPlantRecord, RiverfrontReptileObservation } from '../models';
import { calculateDistanceMeters, formatDistance } from '../utils/zooData';
import type { DatasetKey } from '../data/useZooGuideData';
import { validCoordinate } from '../data/datasetRepository';
import { LoadingState, areaCategoryLabel, speciesClassGroupLabel } from './shared';
import type { SelectedRecord, MapPoint } from './shared';

const mapIcon = (kind: 'animal' | 'plant' | 'biodiversity' | 'exhibit' | 'event', paused = false) =>
  L.divIcon({
    className: `guide-marker ${kind}${paused ? ' paused' : ''}`,
    html: `<span>${kind === 'animal' ? 'A' : kind === 'plant' ? 'P' : kind === 'biodiversity' ? 'B' : kind === 'exhibit' ? 'E' : 'D'}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

function MapBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length) map.fitBounds(points.map((point) => [point.latitude, point.longitude] as [number, number]), { padding: [28, 28] });
  }, [map, points]);
  return null;
}

function validPoints<T extends { id: string; coordinateStatus: string; latitude?: number; longitude?: number }>(records: T[]): Array<T & MapPoint> {
  return records.filter(
    (record): record is T & MapPoint =>
      record.coordinateStatus === 'valid' && record.latitude !== undefined && record.longitude !== undefined && validCoordinate(record.latitude,record.longitude),
  );
}

function clusterEvents(events: ZooEvent[]) {
  const clusters = new Map<string, Array<ZooEvent & MapPoint>>();
  for (const event of validPoints(events)) {
    const key = `${event.latitude.toFixed(5)}:${event.longitude.toFixed(5)}`;
    clusters.set(key, [...(clusters.get(key) ?? []), event]);
  }
  return [...clusters.values()];
}

function clusterPlants(plants: ZooPlantRecord[]) {
  const clusters = new Map<string, Array<ZooPlantRecord & MapPoint>>();
  for (const plant of validPoints(plants)) {
    const key = `${plant.latitude.toFixed(5)}:${plant.longitude.toFixed(5)}`;
    clusters.set(key, [...(clusters.get(key) ?? []), plant]);
  }
  return [...clusters.values()];
}

function clusterBiodiversity(records: TaipeiBiodiversitySpeciesSurveyPointRecord[]) {
  const clusters = new Map<string, Array<TaipeiBiodiversitySpeciesSurveyPointRecord & MapPoint>>();
  for (const record of records.filter(
    (item): item is TaipeiBiodiversitySpeciesSurveyPointRecord & MapPoint =>
      item.longitude !== undefined && item.latitude !== undefined && item.isWithinTaipeiBounds && validCoordinate(item.latitude,item.longitude),
  )) {
    const key = `${record.latitude.toFixed(3)}:${record.longitude.toFixed(3)}`;
    clusters.set(key, [...(clusters.get(key) ?? []), record]);
  }
  return [...clusters.values()];
}

export function GuideMap({
  animals,
  plants,
  biodiversity,
  reptiles,
  areas,
  events,
  language,
  isLoading,
  onLoadDataset,
  onSelect,
}: {
  animals: ZooAnimal[];
  plants: ZooPlantRecord[];
  biodiversity: TaipeiBiodiversitySpeciesSurveyPointRecord[];
  reptiles: RiverfrontReptileObservation[];
  areas: ZooExhibitArea[];
  events: ZooEvent[];
  language: Language;
  isLoading: boolean;
  onLoadDataset: (dataset: DatasetKey) => Promise<void>;
  onSelect: (record: SelectedRecord) => void;
}) {
  const t = getTranslation(language);
  const [layers, setLayers] = useState({ animals: true, plants: true, biodiversity: false, reptiles: false, exhibits: true, events: true });
  const animalPoints = validPoints(animals);
  const plantPoints = validPoints(plants);
  const biodiversityPoints = biodiversity.filter((record): record is TaipeiBiodiversitySpeciesSurveyPointRecord & MapPoint => record.longitude !== undefined && record.latitude !== undefined && record.isWithinTaipeiBounds && validCoordinate(record.latitude,record.longitude));
  const reptilePoints = reptiles.filter((record): record is RiverfrontReptileObservation & MapPoint => record.longitude !== null && record.latitude !== null && record.hasValidCoordinates && validCoordinate(record.latitude,record.longitude));
  const areaPoints = validPoints(areas);
  const eventPoints = validPoints(events);
  const toggleLayer = (layer: keyof typeof layers, dataset?: DatasetKey) => {
    setLayers((current) => ({ ...current, [layer]: !current[layer] }));
    if (dataset) void onLoadDataset(dataset);
  };
  const points = [
    ...(layers.animals ? animalPoints : []),
    ...(layers.plants ? plantPoints : []),
    ...(layers.biodiversity ? biodiversityPoints : []),
    ...(layers.reptiles ? reptilePoints : []),
    ...(layers.exhibits ? areaPoints : []),
    ...(layers.events ? eventPoints : []),
  ];
  return (
    <section className="map-section">
      <div className="layer-toggles">
        <label><input type="checkbox" checked={layers.animals} onChange={() => toggleLayer('animals')} />{t.animals}</label>
        <label><input type="checkbox" checked={layers.plants} onChange={() => toggleLayer('plants')} />{t.plantLayer}</label>
        <label><input type="checkbox" checked={layers.biodiversity} onChange={() => toggleLayer('biodiversity', 'biodiversity')} />{t.biodiversitySurveyPointLayer}</label>
        <label><input type="checkbox" checked={layers.reptiles} onChange={() => toggleLayer('reptiles', 'reptiles')} />{language === 'zh' ? '河濱爬蟲觀察' : 'Riverfront Reptiles'}</label>
        <label><input type="checkbox" checked={layers.exhibits} onChange={() => toggleLayer('exhibits')} />{t.exhibitLayer}</label>
        <label><input type="checkbox" checked={layers.events} onChange={() => toggleLayer('events')} />{t.eventLayer}</label>
      </div>
      <div className="map-shell" data-testid="guide-map">
        <MapContainer center={[24.9985, 121.582]} zoom={16} minZoom={14} scrollWheelZoom className="map">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {!isLoading && <MapBounds points={points} />}
          {layers.animals && animalPoints.map((animal, index) => (
            <Marker key={`${animal.id}-${index}`} position={[animal.latitude, animal.longitude]} icon={mapIcon('animal')}>
              <Popup><div className="popup-content"><strong>{animal.nameZh}</strong><span>{animal.exhibitArea}</span><button onClick={() => onSelect(animal)}>{t.viewDetails}</button></div></Popup>
            </Marker>
          ))}
          {layers.exhibits && areaPoints.map((area) => (
            <Marker key={area.id} position={[area.latitude, area.longitude]} icon={mapIcon('exhibit')}>
              <Popup><div className="popup-content"><strong>{area.areaName}</strong><span>{areaCategoryLabel(area.areaCategory, language)}</span><span>{area.relatedAnimalIds?.length ?? 0} {t.relatedAnimalCount}</span><button onClick={() => onSelect(area)}>{t.viewDetails}</button></div></Popup>
            </Marker>
          ))}
          {layers.plants && clusterPlants(plants).map((cluster) => {
            const first = cluster[0];
            if (cluster.length > 1) {
              return (
                <CircleMarker key={cluster.map((plant) => plant.id).join('|')} center={[first.latitude, first.longitude]} radius={12 + Math.min(cluster.length, 10)} pathOptions={{ color: '#477a36', fillColor: '#84b35b', fillOpacity: 0.82, weight: 2 }}>
                  <Popup><div className="popup-content"><strong>{cluster.length} {t.plants}</strong>{cluster.slice(0, 8).map((plant) => <button key={plant.id} onClick={() => onSelect(plant)}>{plant.chineseName}</button>)}</div></Popup>
                </CircleMarker>
              );
            }
            return <Marker key={first.id} position={[first.latitude, first.longitude]} icon={mapIcon('plant')}><Popup><div className="popup-content"><strong>{first.chineseName}</strong><span>{first.scientificName}</span><span>{first.locationAreas.join('、')}</span><button onClick={() => onSelect(first)}>{t.viewDetails}</button></div></Popup></Marker>;
          })}
          {layers.biodiversity && clusterBiodiversity(biodiversity).map((cluster) => {
            const first = cluster[0];
            if (cluster.length > 1) {
              return (
                <CircleMarker key={cluster.map((record) => record.id).join('|')} center={[first.latitude, first.longitude]} radius={9 + Math.min(cluster.length / 8, 18)} pathOptions={{ color: '#375f72', fillColor: '#6fa4aa', fillOpacity: 0.72, weight: 2 }}>
                  <Popup><div className="popup-content"><strong>{cluster.length} {t.surveyRecordCount}</strong><span>{t.biodiversityPopupNotice}</span>{cluster.slice(0, 8).map((record) => <button key={record.id} onClick={() => onSelect(record)}>{record.speciesName} · {record.surveyDate}</button>)}</div></Popup>
                </CircleMarker>
              );
            }
            return <Marker key={first.id} position={[first.latitude, first.longitude]} icon={mapIcon('biodiversity')}><Popup><div className="popup-content"><strong>{first.speciesName}</strong><span>{speciesClassGroupLabel(first.speciesClassGroup, language)} · {first.observationCount ?? t.unknown}</span><span>{first.surveyDate} · {first.surveyMethod}</span><span>{first.coordinateUncertaintyRaw}</span><span>{t.biodiversityPopupNotice}</span><button onClick={() => onSelect(first)}>{t.viewDetails}</button></div></Popup></Marker>;
          })}
          {layers.reptiles && reptilePoints.map((record) => <CircleMarker key={record.id} center={[record.latitude, record.longitude]} radius={7} pathOptions={{ color: '#3b4a25', fillColor: '#8b9c56', fillOpacity: 0.8, weight: 2 }}><Popup><div className="popup-content"><strong>{record.commonNameZh}</strong><span>{record.scientificName}</span><span>{record.familyName} · {record.region}</span><span>{record.observationPeriod} {record.observationTime ?? ''}</span><span>Historical survey record</span><button onClick={() => onSelect(record)}>{t.viewDetails}</button></div></Popup></CircleMarker>)}
          {layers.events && clusterEvents(events).map((cluster) => {
            const first = cluster[0];
            if (cluster.length > 1) {
              return (
                <CircleMarker key={cluster.map((event) => event.id).join('|')} center={[first.latitude, first.longitude]} radius={15 + Math.min(cluster.length, 12)} pathOptions={{ color: '#8a3f2b', fillColor: '#d8a331', fillOpacity: 0.88, weight: 2 }}>
                  <Popup><div className="popup-content"><strong>{cluster.length} {t.events}</strong>{cluster.slice(0, 8).map((event) => <button key={event.id} onClick={() => onSelect(event)}>{event.title} · {event.startDate}</button>)}</div></Popup>
                </CircleMarker>
              );
            }
            return <Marker key={first.id} position={[first.latitude, first.longitude]} icon={mapIcon('event', first.eventStatus === 'cancelled_or_paused')}><Popup><div className="popup-content"><strong>{first.title}</strong><span>{first.startDate} · {first.timeText}</span><span>{first.locationName}</span><button onClick={() => onSelect(first)}>{t.viewDetails}</button></div></Popup></Marker>;
          })}
        </MapContainer>
      </div>
      <p className="notice">{t.coordinateNotice}</p>
      {layers.biodiversity && <p className="notice subtle">{t.biodiversityMapNotice}</p>}
      {isLoading ? <LoadingState language={language} /> : <NearbyAnimals animals={animals} language={language} onSelect={onSelect} />}
    </section>
  );
}

function NearbyAnimals({ animals, language, onSelect }: { animals: ZooAnimal[]; language: Language; onSelect: (animal: ZooAnimal) => void }) {
  const t = getTranslation(language);
  const [nearby, setNearby] = useState<Array<ZooAnimal & { distanceMeters: number }>>([]);
  const [message, setMessage] = useState('');
  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      ({ coords }) => {
        const rows = validPoints(animals)
          .map((animal) => ({ ...animal, distanceMeters: calculateDistanceMeters(coords.latitude, coords.longitude, animal.latitude, animal.longitude) }))
          .sort((a, b) => a.distanceMeters - b.distanceMeters)
          .slice(0, 5);
        setNearby(rows);
        setMessage(rows[0] && rows[0].distanceMeters > 2500 ? t.awayFromZoo : '');
      },
      () => setMessage(t.awayFromZoo),
    );
  return (
    <section className="nearby">
      <button className="primary-button" onClick={locate}><Navigation size={17} />{t.showNearbyAnimals}</button>
      {message && <p className="notice subtle">{message}</p>}
      {!!nearby.length && <div><h3>{t.nearbyAnimals}</h3>{nearby.map((animal, index) => <button key={`${animal.id}-${index}`} onClick={() => onSelect(animal)}>{animal.nameZh} · {formatDistance(animal.distanceMeters, language)}</button>)}</div>}
    </section>
  );
}

