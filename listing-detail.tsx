import { useEffect, useState } from 'react';
import { useParams, Link, useLocation } from 'wouter';
import { ArrowRight, Heart, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useUser } from '@clerk/react';
import { getListingImageSource } from '@/lib/market-catalog';
import { formatIqd } from '@/components/listing-card';
import {
  getListMyFavoritesQueryKey,
  useAddFavorite,
  useGetListing,
  useListMyFavorites,
  useRemoveFavorite,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const listingQuery = useGetListing(id ?? '', {
    query: { enabled: Boolean(id), staleTime: 20_000 },
  });
  const favoritesQuery = useListMyFavorites({
    query: {
      enabled: Boolean(user),
      queryKey: [...getListMyFavoritesQueryKey(), user?.id],
    },
  });
  const addFavorite = useAddFavorite({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMyFavoritesQueryKey() }),
    },
  });
  const removeFavorite = useRemoveFavorite({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMyFavoritesQueryKey() }),
    },
  });
  const listing = listingQuery.data;
  const saved = Boolean(listing && favoritesQuery.data?.some((item) => item.id === listing.id));
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  useEffect(() => {
    setActiveImageIndex(0);
  }, [id]);
  if (listingQuery.isLoading) return <div className="mx-auto min-h-[60vh] max-w-4xl px-4 py-16 text-center text-sm text-[#a7a08f]" role="status" dir="rtl">جار تحميل الإعلان…</div>;
  if (!listing || listing.status === 'hidden' || listingQuery.isError) return <div className="mx-auto min-h-[60vh] max-w-4xl px-4 py-16 text-center" dir="rtl"><h1 className="text-2xl font-bold">الإعلان غير متاح</h1><p className="mt-3 text-[#a7a08f]">ربما تم حذف الإعلان أو إخفاؤه.</p><Link href="/" className="gold-button mt-6 inline-flex rounded-lg px-4 py-2.5" data-testid="link-back-market">العودة للسوق</Link></div>;
  const image = getListingImageSource(listing.images[activeImageIndex], listing.category, activeImageIndex + 1);
  const toggleFavorite = () => {
    if (!user) {
      setLocation('/sign-in');
      return;
    }
    if (saved) removeFavorite.mutate({ listingId: listing.id });
    else addFavorite.mutate({ listingId: listing.id });
  };
  return <div className="page-enter mx-auto max-w-[1180px] px-4 py-7 sm:px-7 sm:py-10" dir="rtl">
    <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-[#b6ad9b] hover:text-[#e3c766]" data-testid="link-back-to-market"><ArrowRight size={16} /> العودة إلى السوق</Link>
    <div className="grid gap-6 lg:grid-cols-[1.35fr_.75fr]">
      <div>
        <div className="overflow-hidden rounded-2xl border border-[#403b30] bg-[#211f1a]"><img src={image} alt={listing.title} className="aspect-[1.55] w-full object-cover" data-testid={`img-listing-${listing.id}`} /></div>
        {listing.images.length > 1 && <div className="mt-3 grid grid-cols-4 gap-2 sm:max-w-md">{listing.images.map((path, index) => <button key={path} type="button" onClick={() => setActiveImageIndex(index)} aria-label={`عرض الصورة ${index + 1}`} aria-pressed={activeImageIndex === index} className={`overflow-hidden rounded-lg border ${activeImageIndex === index ? 'border-[#c9a84e]' : 'border-[#403b30]'}`}><img src={getListingImageSource(path, listing.category, index)} alt="" className="aspect-square w-full object-cover" /></button>)}</div>}
        <div className="mt-6 flex flex-wrap gap-2">{[listing.category === 'motorcycle' ? 'دراجة نارية' : 'دراجة هوائية', listing.condition, `${listing.year}`].map((tag) => <span key={tag} className="rounded-md border border-[#4a4332] bg-[#211f1a] px-3 py-1.5 text-xs text-[#d4c9ae]">{tag}</span>)}</div>
        <h1 className="mt-4 text-2xl font-bold leading-relaxed text-[#f0ebdf] sm:text-3xl" data-testid="text-listing-title">{listing.title}</h1>
        <p className="mt-2 text-xs text-[#938b79]" data-testid="text-listing-number">رقم الإعلان: #{listing.listingNumber}</p>
        <p className="mt-2 flex items-center gap-2 text-sm text-[#a9a294]"><MapPin size={16} className="gold-text" />{listing.city}، {listing.district}</p>
        <div className="mt-7 border-t border-[#38342a] pt-6"><h2 className="text-lg font-semibold">عن الدراجة</h2><p className="mt-3 whitespace-pre-line text-[15px] leading-8 text-[#c5beaf]" data-testid="text-listing-description">{listing.description}</p></div>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['العلامة', listing.brand], ['الموديل', listing.model], ['سنة الصنع', `${listing.year}`], ['الحالة', listing.condition]].map(([label, value]) => <div key={label} className="rounded-xl border border-[#38342a] bg-[#211f1a] p-3"><span className="text-xs text-[#969081]">{label}</span><strong className="mt-1 block text-sm text-[#e9e2d3]">{value}</strong></div>)}</div>
      </div>
      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <div className="market-panel rounded-2xl p-5 sm:p-6">
          <p className="text-xs text-[#a69d8b]">السعر المطلوب</p><p className="mt-1 text-[32px] font-extrabold text-[#dfc36f]" data-testid="text-detail-price">{formatIqd(listing.priceIqd)} <span className="text-sm font-medium">د.ع</span></p>
          <button type="button" onClick={toggleFavorite} disabled={addFavorite.isPending || removeFavorite.isPending} className="outline-button mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm disabled:opacity-60" aria-pressed={saved} data-testid="button-detail-favorite"><Heart size={17} fill={saved ? 'currentColor' : 'none'} className={saved ? 'text-[#e0c061]' : ''} />{saved ? 'محفوظة في المفضلة' : 'أضف إلى المفضلة'}</button>
          <div className="my-5 border-t border-[#3a362d]" />
          <p className="text-xs text-[#9f988a]">تواصل مباشرة مع البائع</p>
          <p className="mt-2 font-semibold text-[#f0ebdf]">{listing.sellerName}</p>
          {listing.phone || listing.whatsapp ? <>
            {listing.phone && <a href={`tel:${listing.phone.replaceAll(' ', '')}`} className="gold-button mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold" data-testid="link-call-seller"><Phone size={17} /> اتصال {listing.phone}</a>}
            {listing.whatsapp && <a href={`https://wa.me/${listing.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="outline-button mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-sm" data-testid="link-whatsapp-seller"><MessageCircle size={17} /> مراسلة واتساب</a>}
          </> : <p className="mt-4 rounded-lg border border-[#494334] bg-[#2a271e] px-3 py-3 text-xs leading-6 text-[#c5b991]">لا يتوفر رقم تواصل لهذا الإعلان.</p>}
          <div className="mt-5 flex items-start gap-2 rounded-lg bg-[#2a271e] p-3 text-xs leading-6 text-[#b6aa84]"><ShieldCheck size={16} className="mt-1 shrink-0 text-[#d2b45d]" />قابل البائع في مكان عام، وافحص الدراجة والأوراق قبل إتمام الشراء.</div>
        </div>
        <div className="rounded-xl border border-[#38342a] px-4 py-3 text-xs leading-6 text-[#908a7c]">أُضيف الإعلان في {new Intl.DateTimeFormat('ar-IQ', { dateStyle: 'medium' }).format(new Date(listing.createdAt))}. تعامل مباشرة مع صاحب الإعلان.</div>
      </aside>
    </div>
  </div>;
}
