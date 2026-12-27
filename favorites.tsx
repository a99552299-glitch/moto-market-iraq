import { Link } from 'wouter';
import { Heart } from 'lucide-react';
import { useUser } from '@clerk/react';
import {
  getListMyFavoritesQueryKey,
  useListMyFavorites,
  useRemoveFavorite,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { ListingCard } from '@/components/listing-card';

export default function FavoritesPage() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const favoritesQuery = useListMyFavorites({
    query: {
      enabled: Boolean(user),
      queryKey: [...getListMyFavoritesQueryKey(), user?.id],
    },
  });
  const removeFavorite = useRemoveFavorite({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListMyFavoritesQueryKey() }),
    },
  });
  const saved = favoritesQuery.data ?? [];
  return <section className="page-enter mx-auto min-h-[60vh] max-w-[1380px] px-4 py-10 sm:px-7 sm:py-14" dir="rtl">
    <div className="mb-8 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-xl border border-[#675a35] bg-[#2a261a] text-[#dfc36f]"><Heart size={22} /></span><div><p className="text-xs text-[#bda456]">قائمتك الخاصة</p><h1 className="mt-1 text-3xl font-bold">المفضلة</h1></div></div>
    {!user ? <div className="market-panel rounded-2xl p-8 text-center"><h2 className="text-xl font-semibold">سجّل الدخول لمزامنة مفضلتك</h2><p className="mt-2 text-sm text-[#a7a08f]">تظهر إعلاناتك المحفوظة على كل أجهزتك بعد تسجيل الدخول.</p><Link href="/sign-in" className="gold-button mt-5 inline-flex rounded-lg px-5 py-3 text-sm font-bold">الدخول إلى حسابي</Link></div>
      : favoritesQuery.isLoading ? <div className="market-panel rounded-2xl py-12 text-center text-sm text-[#a7a08f]" role="status">جار تحميل المفضلة…</div>
      : favoritesQuery.isError ? <div className="market-panel rounded-2xl py-12 text-center text-sm text-[#f0b4aa]" role="alert">تعذر تحميل المفضلة. حاول مرة أخرى.</div>
      : saved.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{saved.map((item, index) => <ListingCard key={item.id} listing={item} index={index} favorite onFavorite={(id) => removeFavorite.mutate({ listingId: id })} />)}</div> :
      <div className="market-panel flex min-h-[280px] flex-col items-center justify-center rounded-2xl px-5 text-center"><Heart size={30} className="text-[#c5aa62]" /><h2 className="mt-4 text-xl font-semibold">بعد ما أضفت أي دراجة</h2><p className="mt-2 max-w-sm text-sm leading-7 text-[#a7a08f]">اضغط على رمز القلب في أي إعلان حتى تحفظه هنا وترجع له بسهولة.</p></div>}
  </section>;
}
