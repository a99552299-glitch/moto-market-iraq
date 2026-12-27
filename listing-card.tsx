import { Heart, MapPin } from 'lucide-react';
import { Link } from 'wouter';
import { getListingImageSource, type Listing } from '@/lib/market-catalog';

export function formatIqd(value: number) {
  return new Intl.NumberFormat('ar-IQ').format(value);
}

export function ListingCard({ listing, favorite, onFavorite, index = 0 }: {
  listing: Listing;
  favorite: boolean;
  onFavorite: (id: string) => void;
  index?: number;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-[#38342a] bg-[#211f1a] transition duration-300 hover:-translate-y-1 hover:border-[#786639]" data-testid={`card-listing-${listing.id}`}>
      <div className="relative aspect-[1.42] overflow-hidden bg-[#191813]">
        <Link href={`/listing/${listing.id}`} aria-label={`عرض ${listing.title}`} data-testid={`link-listing-image-${listing.id}`}><img src={getListingImageSource(listing.images[0], listing.category, index)} alt={listing.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]" /></Link>
        <button type="button" onClick={() => onFavorite(listing.id)} aria-label={favorite ? 'إزالة من المفضلة' : 'أضف إلى المفضلة'} aria-pressed={favorite} className={`absolute left-3 top-3 grid h-10 w-10 place-items-center rounded-full border backdrop-blur ${favorite ? 'border-[#c9a84e] bg-[#c9a84e] text-[#1a180f]' : 'border-white/20 bg-[#171612]/80 text-white hover:text-[#e0c061]'}`} data-testid={`button-favorite-${listing.id}`}><Heart size={18} fill={favorite ? 'currentColor' : 'none'} /></button>
        <span className="absolute right-3 top-3 rounded-md border border-white/10 bg-[#171612]/85 px-2.5 py-1 text-[11px] text-[#eee6d3]">{listing.condition}</span>
      </div>
      <div className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] tracking-wide text-[#a99b70]">{listing.category === 'motorcycle' ? 'دراجة نارية' : 'دراجة هوائية'} · {listing.year}</span>
          <span className="text-xs text-[#958f81]">{listing.brand}</span>
        </div>
        <Link href={`/listing/${listing.id}`} className="block truncate text-[16px] font-semibold text-[#f4efe4] hover:text-[#e0c061]" data-testid={`link-listing-title-${listing.id}`}>{listing.title}</Link>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div><p className="text-[19px] font-bold text-[#dfc36f]" data-testid={`text-price-${listing.id}`}>{formatIqd(listing.priceIqd)} <small className="text-[11px] font-medium text-[#b8aa7b]">د.ع</small></p><p className="mt-1 flex items-center gap-1 text-xs text-[#a6a092]"><MapPin size={13} />{listing.city}، {listing.district}</p></div>
          <Link href={`/listing/${listing.id}`} className="rounded-lg border border-[#494334] px-3 py-2 text-xs text-[#e2dccb] transition hover:border-[#c9a84e]" data-testid={`link-listing-details-${listing.id}`}>التفاصيل</Link>
        </div>
      </div>
    </article>
  );
}
