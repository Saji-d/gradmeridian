import type { Metadata } from "next";
import { Heading } from "@/components/editorial";
import { destination } from "@/lib/catalog";
import { countryPhotos } from "@/lib/country-photos";

export const metadata: Metadata = { title: "Photo credits" };

export default function PhotoCredits() {
  return <div className="detail">
    <Heading title="Photo credits" description="Destination photographs from Wikimedia Commons, cropped and re-encoded for this site. Adapted versions of share-alike photos are offered under the same licence." />
    <ul className="credits">{Object.entries(countryPhotos).map(([code, photo]) => <li key={code} id={code}>
      <strong>{destination(code)}</strong>: {photo.place}. <a href={photo.source}>{photo.title}</a> by {photo.author},{" "}
      {photo.licenseUrl ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license}.
    </li>)}</ul>
  </div>;
}
