import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Search, ArrowLeft, Bike, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { ListingCard } from '@/components/listing-card';
import { iraqiCities, brands, type Category } from '@/lib/market-catalog';
import { useUser } from '@clerk/react';
import {
  getListMyFavoritesQueryKey,
  useAddFavorite,
  useListListings,
  useListMyFavorites,
  useRemoveFavorite,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

export default function HomePage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('');
  const [city, setCity] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const queryParams = useMemo(() => ({
    category: category === 'all' ? undefined : category,
    query: search.trim() || undefined,
    brand: brand || undefined,
    city: city || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
  }), [category, search, brand, city, minPrice, maxPrice]);
  const listingsQuery = useListListings(queryParams, {
    query: { placeholderData: (previous) => previous, staleTime: 20_000 },
  });
  const favoritesQuery = useListMyFavorites({
    query: {
      enabled: Boolean(user),
      queryKey: [...getListMyFavoritesQueryKey(), user?.id],
    },
  });
  const favoriteListings = favoritesQuery.data ?? [];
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
  const listings = listingsQuery.data ?? [];
  const toggleFavorite = (id: string) => {
    if (!user) {
      setLocation('/sign-in');
      return;
    }
    if (favoriteListings.some((item) => item.id === id)) {
      removeFavorite.mutate({ listingId: id });
    } else {
      addFavorite.mutate({ listingId: id });
    }
  };
  const clearFilters = () => { setSearch(''); setBrand(''); setCity(''); setMinPrice(''); setMaxPrice(''); setCategory('all'); };

  return (
    <div className="page-enter">
      <section className="relative overflow-hidden border-b border-[#38342a] bg-[#1d1b16]">
        <div className="pointer-events-none absolute -left-20 top-[-100px] h-[440px] w-[440px] rounded-full border border-[#c9a84e]/10" />
        <div className="pointer-events-none absolute -left-3 top-[-35px] h-[300px] w-[300px] rounded-full border border-[#c9a84e]/10" />
        <div className="mx-auto grid max-w-[1380px] items-center gap-4 px-4 py-10 sm:px-7 sm:py-14 lg:grid-cols-[1.1fr_.9fr] lg:gap-12 lg:py-[76px]">
          <div className="relative z-10">
            <div className="mb-5 flex w-fit items-center gap-2 rounded-full border border-[#786639]/60 bg-[#29251a] px-3 py-1.5 text-xs text-[#e0c36a]"><span className="h-1.5 w-1.5 rounded-full bg-[#d2b354]" /> سوق واحد لكل دراجات العراق</div>
            <h1 className="max-w-[700px] text-[38px] font-extrabold leading-[1.25] tracking-tight text-[#f2ede1] sm:text-[52px] lg:text-[62px]">دراجتك الجاية<br /><span className="gold-text">أقرب مما تتصور.</span></h1>
            <p className="mt-4 max-w-[500px] text-[15px] leading-8 text-[#aaa496] sm:text-[17px]">تصفّح دراجات نارية وهوائية من بائعين محليين في كل العراق. تفاصيل واضحة، تواصل مباشر، وقرارك أنت.</p>
            <div className="mt-7 flex flex-wrap gap-3"><a href="#marketplace" className="gold-button inline-flex h-12 items-center gap-2 rounded-lg px-5 text-sm font-bold" data-testid="button-browse-market"><Search size={17} /> اكتشف الإعلانات <ArrowLeft size={16} /></a><Link href="/sell" className="outline-button inline-flex h-12 items-center gap-2 rounded-lg px-5 text-sm" data-testid="link-hero-sell">اعرض دراجتك للبيع</Link></div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#a39b8b]"><span className="flex items-center gap-2"><ShieldCheck size={15} className="gold-text" /> تواصل مباشر مع البائع</span><span className="flex items-center gap-2"><Bike size={15} className="gold-text" /> نارية وهوائية</span></div>
          </div>
          <div className="relative mx-auto w-full max-w-[570px] lg:justify-self-end">
            <div className="relative overflow-hidden rounded-[28px] border border-[#51462b] bg-[#201e18] p-3 shadow-[0_28px_80px_rgba(0,0,0,.34)]">
              <img className="aspect-[1.23] w-full rounded-[20px] object-cover" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 720 550'%3E%3Cdefs%3E%3CradialGradient id='a'%3E%3Cstop stop-color='%23ba9444' stop-opacity='.25'/%3E%3Cstop offset='1' stop-color='%23191610' stop-opacity='0'/%3E%3C/radialGradient%3E%3ClinearGradient id='b' x2='0' y2='1'%3E%3Cstop stop-color='%232c2920'/%3E%3Cstop offset='1' stop-color='%23181612'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='720' height='550' fill='url(%23b)'/%3E%3Cellipse cx='370' cy='235' rx='330' ry='260' fill='url(%23a)'/%3E%3Cpath d='M0 418h720' stroke='%23685a39' stroke-opacity='.55'/%3E%3Cg fill='none' stroke='%23c8a651' stroke-width='10' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='199' cy='372' r='69'/%3E%3Ccircle cx='536' cy='372' r='69'/%3E%3Cpath d='m199 372 112-147h82l81 147h62M311 225l-32 147h195l-82-147M350 225h70l41 38h-64M340 215h65'/%3E%3C/g%3E%3Cpath d='M301 211h124l35 29H286z' fill='%23d4bc78'/%3E%3Cpath d='M0 456h720M58 478h193' stroke='%23433c2d' stroke-width='3' stroke-dasharray='5 15'/%3E%3Ctext x='48' y='66' fill='%23d4bc78' font-family='sans-serif' font-size='15' letter-spacing='5'%3EMOTO MARKET / IRAQ%3C/text%3E%3C/svg%3E" alt="رسم دراجة نارية بلون ذهبي في مساحة عرض داكنة" />
              <div className="absolute bottom-7 right-7 rounded-xl border border-[#5a4b2b] bg-[#1a1915]/90 px-4 py-3 backdrop-blur"><span className="block text-xs text-[#a8a08e]">من بغداد إلى دهوك</span><strong className="mt-1 block text-sm text-[#e8d69c]">دراجات من كل العراق</strong></div>
              <span className="absolute left-7 top-7 rounded-full border border-[#5a4b2b] bg-[#1a1915]/80 px-3 py-1.5 text-[11px] text-[#d7c17d]">تواصل مباشر مع البائع</span>
            </div>
            <div className="absolute -bottom-4 -right-3 -z-10 h-[85%] w-[80%] rounded-[28px] border border-[#aa8b42]/20" />
          </div>
        </div>
      </section>
      <section id="marketplace" className="mx-auto max-w-[1380px] px-4 py-10 sm:px-7 sm:py-14">
        <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-xs font-semibold tracking-[.12em] text-[#bda456]">السوق المحلي</p><h2 className="mt-2 text-3xl font-bold text-[#f0ebdf]">اعثر على دراجتك</h2><p className="mt-2 text-sm text-[#9e988a]">تصفّح إعلانات من بائعين محليين أو أضف إعلانك وتواصل مباشرة مع المشتري.</p></div>
          <div className="flex gap-2">
            {[{ value: 'all', label: 'الكل' }, { value: 'motorcycle', label: 'دراجات نارية' }, { value: 'bicycle', label: 'دراجات هوائية' }].map((tab) => <button key={tab.value} onClick={() => setCategory(tab.value as Category | 'all')} className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold transition sm:px-4 sm:text-sm ${category === tab.value ? 'bg-[#c9a84e] text-[#1a180f]' : 'border border-[#3e3a30] bg-[#211f1a] text-[#c1bbac] hover:border-[#75653d]'}`} data-testid={`filter-category-${tab.value}`}>{tab.label}</button>)}
          </div>
        </div>
        <div className="mb-7 rounded-2xl border border-[#38342a] bg-[#211f1a] p-3 sm:p-4">
          <div className="flex gap-2">
            <label className="relative flex min-w-0 flex-1 items-center"><Search className="absolute right-3 text-[#a39b8a]" size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} className="market-input pr-10" placeholder="ابحث عن الموديل أو العلامة..." aria-label="ابحث عن دراجة" data-testid="input-search-listings" /></label>
            <button onClick={() => setFiltersOpen(!filtersOpen)} className={`outline-button flex h-11 items-center gap-2 rounded-lg px-3 text-sm ${filtersOpen ? 'border-[#c9a84e] text-[#e0c061]' : ''}`} data-testid="button-toggle-filters"><SlidersHorizontal size={17} /><span className="hidden sm:inline">تصفية</span></button>
          </div>
          {filtersOpen && <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#3d392f] pt-3 sm:grid-cols-4">
            <label className="text-xs text-[#a7a08f]">العلامة التجارية<select value={brand} onChange={(e) => setBrand(e.target.value)} className="market-input mt-1" aria-label="العلامة التجارية" data-testid="select-filter-brand"><option value="">كل العلامات</option>{brands.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-xs text-[#a7a08f]">المدينة<select value={city} onChange={(e) => setCity(e.target.value)} className="market-input mt-1" aria-label="المدينة" data-testid="select-filter-city"><option value="">كل المدن</option>{iraqiCities.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-xs text-[#a7a08f]">السعر من (د.ع)<input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="market-input mt-1" placeholder="مثال: 500000" data-testid="input-min-price" /></label>
            <label className="text-xs text-[#a7a08f]">السعر إلى (د.ع)<input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="market-input mt-1" placeholder="مثال: 5000000" data-testid="input-max-price" /></label>
            <button onClick={clearFilters} className="mt-1 flex items-center justify-center gap-2 text-xs text-[#d1bb73] sm:col-span-4" data-testid="button-clear-filters"><RotateCcw size={13} /> مسح جميع الفلاتر</button>
          </div>}
        </div>
        <div className="mb-4 flex items-center justify-between"><p className="text-sm text-[#a9a294]" data-testid="text-results-count">{listings.length} إعلان متاح</p><Link href="/sell" className="text-xs text-[#d4b65f] hover:underline" data-testid="link-add-listing">أضف إعلاناً جديداً</Link></div>
        {listingsQuery.isLoading ? <div className="market-panel rounded-2xl px-5 py-12 text-center text-sm text-[#a7a08f]" role="status">جار تحميل الإعلانات…</div>
          : listingsQuery.isError ? <div className="market-panel rounded-2xl px-5 py-12 text-center text-sm text-[#f0b4aa]" role="alert">تعذر تحميل الإعلانات. حدّث الصفحة وحاول مرة أخرى.</div>
          : listings.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{listings.map((item, index) => <ListingCard key={item.id} listing={item} index={index} favorite={favoriteListings.some((fav) => fav.id === item.id)} onFavorite={toggleFavorite} />)}</div> :
          <div className="market-panel flex flex-col items-center rounded-2xl px-5 py-14 text-center"><Search size={28} className="gold-text" /><h3 className="mt-4 text-lg font-semibold">ما لقينا نتائج مطابقة</h3><p className="mt-2 text-sm text-[#a7a08f]">جرّب تغيير كلمات البحث أو إزالة بعض الفلاتر.</p><button onClick={clearFilters} className="gold-button mt-5 rounded-lg px-4 py-2.5 text-sm font-bold" data-testid="button-empty-clear">عرض كل الإعلانات</button></div>}
      </section>
    </div>
  );
}
