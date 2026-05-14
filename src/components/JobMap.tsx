"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import type { JobPosting, MapBlock } from "@/lib/job-radar/types";

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type JobMapProps = {
  mapBlock: MapBlock;
  jobs: JobPosting[];
};

export default function JobMap({ mapBlock, jobs }: JobMapProps) {
  const firstItem = mapBlock.items[0];
  const center: [number, number] = firstItem
    ? [firstItem.lat, firstItem.lng]
    : [37.3382, -121.8863];

  const jobsById = new Map(jobs.map((job) => [job.id, job]));

  return (
    <div className="h-[600px] w-full overflow-hidden rounded-2xl border border-gray-800">
      <MapContainer
        center={center}
        zoom={10}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {mapBlock.items.map((item) => {
          const job = item.refId ? jobsById.get(item.refId) : undefined;
          return (
            <Marker key={item.id} position={[item.lat, item.lng]} icon={markerIcon}>
              <Popup>
                <div className="space-y-1 text-sm">
                  <div className="font-semibold">{item.label}</div>
                  {item.subtitle && <div>{item.subtitle}</div>}
                  {job?.salaryText && <div>{job.salaryText}</div>}
                  {job?.workMode && <div>Work mode: {job.workMode}</div>}
                  {job?.postedDate && <div>Posted: {job.postedDate}</div>}
                  {job?.url && job.url !== "#" && (
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline text-blue-600"
                    >
                      View job
                    </a>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
