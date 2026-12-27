import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useUser, UserProfile } from '@clerk/react';
import {
  getGetMyProfileQueryKey,
  useGetMyProfile,
  useUpdateMyProfile,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, UserRound } from 'lucide-react';

export default function AccountPage() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const profileKey = [...getGetMyProfileQueryKey(), user?.id];
  const profileQuery = useGetMyProfile({
    query: { enabled: Boolean(user), queryKey: profileKey, retry: false },
  });
  const updateProfile = useUpdateMyProfile({
    mutation: {
      onSuccess: (profile) => {
        queryClient.setQueryData(profileKey, profile);
        void queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
      },
    },
  });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!profileQuery.data) return;
    setName(profileQuery.data.name);
    setPhone(profileQuery.data.phone ?? '');
  }, [profileQuery.data]);

  if (!user) {
    return <section className="mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center" dir="rtl">
      <div className="market-panel rounded-2xl p-8">
        <UserRound size={30} className="mx-auto text-[#d4b65f]" />
        <h1 className="mt-4 text-2xl font-bold">سجّل الدخول لإدارة حسابك</h1>
        <p className="mt-3 text-sm leading-7 text-[#a7a08f]">بعد تسجيل الدخول يمكنك تحديث بيانات التواصل وإدارة إعدادات الأمان.</p>
        <Link href="/sign-in" className="gold-button mt-6 inline-flex rounded-lg px-5 py-3 text-sm font-bold">الدخول إلى حسابي</Link>
      </div>
    </section>;
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(false);
    updateProfile.mutate({ data: { name: name.trim(), phone: phone.trim() } }, {
      onSuccess: () => setSaved(true),
    });
  };

  return <section className="page-enter mx-auto max-w-[1100px] px-4 py-9 sm:px-7 sm:py-12" dir="rtl">
    <div className="mb-7 flex items-center gap-3">
      <span className="grid h-12 w-12 place-items-center rounded-xl border border-[#675a35] bg-[#2a261a] text-[#dfc36f]"><UserRound size={22} /></span>
      <div><p className="text-xs text-[#bda456]">إعدادات المستخدم</p><h1 className="mt-1 text-3xl font-bold">حسابي</h1></div>
    </div>

    <div className="grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
      <div className="market-panel rounded-2xl p-5 sm:p-7">
        <h2 className="text-lg font-semibold">بيانات السوق</h2>
        <p className="mt-2 text-sm leading-6 text-[#a7a08f]">تظهر هذه البيانات للمشترين في إعلاناتك، ويمكنك تعديلها لاحقاً.</p>
        {profileQuery.isLoading ? <p className="mt-6 text-sm text-[#a7a08f]" role="status">جار تحميل بيانات الحساب…</p>
          : profileQuery.isError ? <p className="mt-6 text-sm text-[#f0b4aa]" role="alert">تعذر تحميل بيانات الحساب. حدّث الصفحة وحاول مرة أخرى.</p>
          : <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm text-[#c4bdad]">الاسم الظاهر
              <input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="market-input mt-2" autoComplete="name" />
            </label>
            <label className="block text-sm text-[#c4bdad]">رقم الهاتف
              <input type="tel" maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} className="market-input mt-2" dir="ltr" autoComplete="tel" />
            </label>
            {updateProfile.isError && <p className="text-sm text-[#f0b4aa]" role="alert">تعذر تحديث بيانات الحساب.</p>}
            {saved && <p className="flex items-center gap-2 text-sm text-[#c6d7a7]" role="status"><CheckCircle2 size={16} /> تم حفظ بياناتك.</p>}
            <button type="submit" disabled={updateProfile.isPending} className="gold-button rounded-lg px-5 py-3 text-sm font-bold disabled:opacity-60">حفظ البيانات</button>
          </form>}
        <div className="mt-6 border-t border-[#3d392f] pt-5 text-xs leading-6 text-[#938b79]">
          <p>البريد الإلكتروني: <span className="text-[#d0c8b6]" dir="ltr">{user.primaryEmailAddress?.emailAddress ?? 'غير مضاف'}</span></p>
          <p className="mt-1">حالة الحساب: {profileQuery.data?.status === 'suspended' ? 'موقوف' : 'نشط'}</p>
        </div>
      </div>

      <div className="market-panel overflow-hidden rounded-2xl p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold">تسجيل الدخول والأمان</h2>
        <UserProfile routing="hash" />
      </div>
    </div>
  </section>;
}
