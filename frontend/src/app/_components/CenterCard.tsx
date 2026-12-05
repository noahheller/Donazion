import { Building2, MapPin } from 'lucide-react'

/** Display-only card for one donation center (same fields the original list pages showed). */
export default function CenterCard({
  index,
  center,
}: {
  index: number
  center: { name: string; location: { lat: number; lon: number; address: string; zipCode?: string } }
}) {
  return (
    <article className="center-card">
      <div className={`center-art art-${index % 4}`}>
        <Building2 size={28} />
      </div>
      <div className="center-body">
        <div className="center-title">
          <h3>{center.name}</h3>
        </div>
        <p className="address">
          <MapPin size={15} />
          <span>{center.location.address} {center.location.zipCode}</span>
        </p>
      </div>
    </article>
  )
}
