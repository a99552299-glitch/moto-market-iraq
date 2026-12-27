import { useState } from 'react';
import { Link } from 'wouter';
import { Eye, EyeOff, Trash2, Users, Bike, ShieldAlert, UserRoundCheck, UserRoundX } from 'lucide-react';
import { useUser } from '@clerk/react';
import {
  getGetMyProfileQueryKey,
  getListAdminListingsQueryKey,
  getListAdminUsersQueryKey,
  getListListingsQueryKey,
  useDeleteAdminListing,
  useListAdminListings,
  useListAdminUsers,
  useUpdateAdminListingStatus,
  useUpdateAdminUserStatus,
  type AdminUser,
  type Listing,
} from '@workspace/api-client-react';
import { formatIqd } from '@/components/listing-card';
import { useQueryClient } from '@tanstack/react-query';

export default function AdminPage() {
  const { user } = useUser();
  const isAdmin = user?.publicMetadata?.role === 'admin';
  const queryClient = useQueryClient();
  const listingsQuery = useListAdminListings({ query: { enabled: isAdmin } });
  const usersQuery = useListAdminUsers({ query: { enabled: isAdmin } });
  const listings = listingsQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const updateListingStatus = useUpdateAdminListingStatus();
  const deleteListing = useDeleteAdminListing();
  const updateUserStatus = useUpdateAdminUserStatus();
  const [tab, setTab] = useState<'listings' | 'users'>('listings');
  if (!isAdmin) return <div className="mx-auto min-h-[62vh] max-w-xl px-4 py-16 text-center" dir="rtl"><div className="market-panel rounded-2xl p-8"><ShieldAlert size={32} className="mx-auto text-[#c9a84e]" /><h1 className="mt-4 text-2xl font-bold">هذه الصفحة للمشرفين فقط</h1><p className="mt-3 text-sm leading-7 text-[#a7a08f]">يتطلب الوصول دور مشرف معتمداً في بيانات Clerk العامة.</p><Link href="/" className="outline-button mt-6 inline-flex rounded-lg px-4 py-2.5 text-sm" data-testid="link-admin-back">العودة للسوق</Link></div></div>;

  const refreshAdminData = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: getListAdminListingsQueryKey() }),
    queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() }),
    queryClient.invalidateQueries({ queryKey: getListListingsQueryKey() }),
    queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() }),
  ]);
  const changeStatus = (item: Listing) => updateListingStatus.mutate(
    { id: item.id, data: { status: item.status === 'hidden' ? 'active' : 'hidden' } },
    { onSuccess: () => { void refreshAdminData(); } },
  );
  const remove = (item: Listing) => {
    if (window.confirm(`حذف الإعلان «${item.title}» نهائياً؟`)) {
      deleteListing.mutate({ id: item.id }, { onSuccess: () => { void refreshAdminData(); } });
    }
  };
  const toggleUser = (record: AdminUser) => updateUserStatus.mutate(
    { userId: record.id, data: { status: record.status === 'active' ? 'suspended' : 'active' } },
    { onSuccess: () => { void refreshAdminData(); } },
  );
  return <section className="page-enter mx-auto max-w-[1380px] px-4 py-9 sm:px-7 sm:py-12" dir="rtl">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs tracking-[.12em] text-[#bda456]">مركز الإشراف</p><h1 className="mt-2 text-3xl font-bold">إدارة السوق</h1><p className="mt-2 text-sm text-[#a7a08f]">إدارة الإعلانات والحسابات المسجلة في قاعدة البيانات.</p></div><div className="flex gap-2 rounded-xl border border-[#38342a] bg-[#211f1a] p-1">
      <button onClick={() => setTab('listings')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${tab === 'listings' ? 'bg-[#c9a84e] font-semibold text-[#19170f]' : 'text-[#c3bcad]'}`} data-testid="button-admin-listings"><Bike size={16} /> الإعلانات</button><button onClick={() => setTab('users')} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${tab === 'users' ? 'bg-[#c9a84e] font-semibold text-[#19170f]' : 'text-[#c3bcad]'}`} data-testid="button-admin-users"><Users size={16} /> المستخدمون</button></div></div>
    {tab === 'listings' ? <div className="overflow-hidden rounded-2xl border border-[#38342a] bg-[#211f1a]"><div className="flex items-center justify-between border-b border-[#38342a] px-4 py-4"><h2 className="font-semibold">إعلانات السوق</h2><span className="text-xs text-[#9b9486]" data-testid="text-admin-listing-count">{listings.length} إعلان</span></div>
       {listingsQuery.isLoading ? <div className="py-12 text-center text-sm text-[#999283]" role="status">جار تحميل الإعلانات…</div>
       : listingsQuery.isError ? <div className="py-12 text-center text-sm text-[#f0b4aa]" role="alert">تعذر تحميل الإعلانات.</div>
       : listings.length ? <div className="divide-y divide-[#38342a]">{listings.map((item) => <div key={item.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between" data-testid={`row-admin-listing-${item.id}`}>
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link href={`/listing/${item.id}`} className="truncate font-semibold text-[#eee8db] hover:text-[#dfc36f]" data-testid={`admin-listing-title-${item.id}`}>{item.title}</Link><span className={`rounded-md px-2 py-1 text-[10px] ${item.status === 'active' ? 'bg-[#263222] text-[#b8ca94]' : item.status === 'hidden' ? 'bg-[#352d1c] text-[#ddc47a]' : 'bg-[#39221f] text-[#e4a89e]'}`}>{item.status === 'active' ? 'ظاهر' : item.status === 'hidden' ? 'مخفي' : 'مباع'}</span></div><p className="mt-1 text-xs text-[#979081]">{item.sellerName} · {item.city} · {formatIqd(item.priceIqd)} د.ع</p></div>
        <div className="flex shrink-0 gap-2"><button onClick={() => changeStatus(item)} className="outline-button flex h-9 items-center gap-2 rounded-lg px-3 text-xs" data-testid={`button-toggle-listing-${item.id}`}>{item.status === 'hidden' ? <Eye size={14} /> : <EyeOff size={14} />}{item.status === 'hidden' ? 'إظهار' : 'إخفاء'}</button><button onClick={() => remove(item)} className="flex h-9 items-center gap-2 rounded-lg border border-[#633e38] px-3 text-xs text-[#e6aaa0] hover:bg-[#39221f]" data-testid={`button-delete-listing-${item.id}`}><Trash2 size={14} /> حذف</button></div>
      </div>)}</div> : <div className="py-12 text-center text-sm text-[#999283]">لا توجد إعلانات مسجلة.</div>}
    </div> : <div className="overflow-hidden rounded-2xl border border-[#38342a] bg-[#211f1a]"><div className="flex items-center justify-between border-b border-[#38342a] px-4 py-4"><h2 className="font-semibold">سجل المستخدمين</h2><span className="text-xs text-[#9b9486]" data-testid="text-admin-user-count">{users.length} مستخدم</span></div>
       {usersQuery.isLoading ? <div className="py-12 text-center text-sm text-[#999283]" role="status">جار تحميل المستخدمين…</div>
       : usersQuery.isError ? <div className="py-12 text-center text-sm text-[#f0b4aa]" role="alert">تعذر تحميل المستخدمين.</div>
       : users.length ? <div className="divide-y divide-[#38342a]">{users.map((record) => <div key={record.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between" data-testid={`row-admin-user-${record.id}`}><div><p className="font-semibold text-[#eee8db]">{record.name}</p><p className="mt-1 text-xs text-[#979081]">{record.email || 'لا يوجد بريد'} {record.phone ? `· ${record.phone}` : ''}</p><span className={`mt-2 inline-flex rounded-md px-2 py-1 text-[10px] ${record.status === 'active' ? 'bg-[#263222] text-[#b8ca94]' : 'bg-[#39221f] text-[#e4a89e]'}`}>{record.status === 'active' ? 'نشط' : 'موقوف'} · {record.role === 'admin' ? 'مشرف' : 'مستخدم'}</span></div><button disabled={record.id === user?.id || updateUserStatus.isPending} onClick={() => toggleUser(record)} className="outline-button flex h-9 items-center gap-2 self-start rounded-lg px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40 sm:self-center" data-testid={`button-toggle-user-${record.id}`}>{record.status === 'active' ? <UserRoundX size={14} /> : <UserRoundCheck size={14} />}{record.status === 'active' ? 'إيقاف الحساب' : 'إعادة التفعيل'}</button></div>)}</div> : <div className="flex flex-col items-center py-12 text-center"><Users size={24} className="text-[#b79e54]" /><p className="mt-3 text-sm text-[#c2bcad]">لا توجد حسابات مسجلة بعد.</p><p className="mt-1 text-xs text-[#908a7c]">تظهر الحسابات بعد أول تسجيل دخول إلى الموقع.</p></div>}
    </div>}
     <p className="mt-5 text-xs leading-6 text-[#817b6e]">تُطبّق تغييرات الإشراف على الحسابات والإعلانات في قاعدة البيانات، وتُتحقق الصلاحيات من الخادم.</p>
  </section>;
}
