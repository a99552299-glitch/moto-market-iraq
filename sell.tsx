import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ImagePlus, ArrowRight, CheckCircle2, Trash2, Pencil, CircleCheck, RotateCcw } from 'lucide-react';
import { useUser } from '@clerk/react';
import {
  getGetMyProfileQueryKey,
  getListAdminListingsQueryKey,
  getListListingsQueryKey,
  getListMyListingsQueryKey,
  useCreateListing,
  useDeleteListing,
  useGetListing,
  useGetMyProfile,
  useListMyListings,
  useRequestUploadUrl,
  useUpdateListing,
  useUpdateOwnListingStatus,
  type ListingInput,
  type UploadUrlRequestContentType,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { getListingImageSource, iraqiCities, brands, type Category } from '@/lib/market-catalog';

const blank = {
  category: 'motorcycle' as Category, title: '', brand: '', model: '', year: new Date().getFullYear(),
  priceIqd: '', city: '', district: '', description: '', condition: 'مستعملة — جيدة',
  phone: '', whatsapp: '',
};

function normalizeIraqiWhatsApp(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('964')) return digits;
  if (digits.startsWith('0')) return `964${digits.slice(1)}`;
  return digits;
}

function isSupportedImageType(value: string): value is UploadUrlRequestContentType {
  return value === 'image/jpeg' || value === 'image/png' || value === 'image/webp';
}

export default function SellPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const existingId = new URLSearchParams(window.location.search).get('id');
  const existingQuery = useGetListing(existingId ?? '', { query: { enabled: Boolean(user && existingId) } });
  const ownListingsQuery = useListMyListings({
    query: {
      enabled: Boolean(user),
      queryKey: [...getListMyListingsQueryKey(), user?.id],
    },
  });
  const profileQuery = useGetMyProfile({
    query: {
      enabled: Boolean(user),
      queryKey: [...getGetMyProfileQueryKey(), user?.id],
      retry: false,
    },
  });
  const createListing = useCreateListing();
  const updateListing = useUpdateListing();
  const updateStatus = useUpdateOwnListingStatus();
  const deleteListing = useDeleteListing();
  const requestUploadUrl = useRequestUploadUrl();
  const ownListings = ownListingsQuery.data ?? [];
  const existing = existingQuery.data ?? ownListings.find((item) => item.id === existingId);
  const allowedEdit = existing && user?.id === existing.sellerId;
  const [form, setForm] = useState({ ...blank });
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [published, setPublished] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!allowedEdit) return;
    setForm({
      category: existing.category, title: existing.title, brand: existing.brand, model: existing.model,
      year: existing.year, priceIqd: `${existing.priceIqd}`, city: existing.city, district: existing.district,
      description: existing.description, condition: existing.condition, phone: existing.phone,
      whatsapp: existing.whatsapp,
    });
    setImages(existing.images);
  }, [existing?.id, user?.id]);

  const update = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: key === 'year' ? Number(value) : value }));
  const onPick = async (files: FileList | null) => {
    if (!files) return;
    const available = Math.max(0, 4 - images.length);
    const selected = Array.from(files).slice(0, available);
    if (!selected.length) { setError('يمكن إضافة 4 صور كحد أقصى.'); return; }
    if (selected.some((file) => file.size > 12_000_000)) { setError('يجب أن يكون حجم كل صورة أقل من 12 ميغابايت.'); return; }
    if (selected.some((file) => !isSupportedImageType(file.type))) { setError('اختر صور JPG أو PNG أو WebP.'); return; }
    try {
      setUploading(true);
      const uploadedPaths: string[] = [];
      for (const file of selected) {
        if (!isSupportedImageType(file.type)) throw new Error('نوع صورة غير مدعوم');
        const signedUpload = await requestUploadUrl.mutateAsync({
          data: { name: file.name, size: file.size, contentType: file.type },
        });
        const uploadResult = await fetch(signedUpload.uploadURL, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        if (!uploadResult.ok) throw new Error('تعذر رفع الصورة');
        uploadedPaths.push(signedUpload.objectPath);
      }
      setImages((current) => [...current, ...uploadedPaths].slice(0, 4));
      setError(files.length > available ? 'تمت إضافة أول 4 صور فقط.' : '');
    } catch {
      setError('تعذر رفع الصور. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.');
    } finally {
      setUploading(false);
    }
  };

  const refreshListings = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getListListingsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListMyListingsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListAdminListingsQueryKey() }),
    ]);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!user) return;
    if (profileQuery.data?.status === 'suspended') {
      setError('حسابك موقوف. تواصل مع المشرف قبل نشر إعلان جديد.');
      return;
    }
    if (!form.title.trim() || !form.brand || !form.model.trim() || !form.priceIqd || !form.city || !form.district.trim() || !form.description.trim() || !form.phone.trim()) {
      setError('أكمل الحقول المطلوبة قبل نشر الإعلان.'); return;
    }
    if (Number(form.priceIqd) <= 0 || Number(form.year) < 1950 || Number(form.year) > 2030) {
      setError('تحقق من السعر وسنة الصنع.'); return;
    }
    const payload: ListingInput = {
      category: form.category,
      title: form.title.trim(),
      brand: form.brand,
      model: form.model.trim(),
      year: Number(form.year),
      priceIqd: Number(form.priceIqd),
      city: form.city,
      district: form.district.trim(),
      description: form.description.trim(),
      condition: form.condition,
      images,
      phone: form.phone.trim(),
      whatsapp: normalizeIraqiWhatsApp(form.whatsapp.trim() || form.phone),
    };
    try {
      const item = allowedEdit && existing
        ? await updateListing.mutateAsync({ id: existing.id, data: payload })
        : await createListing.mutateAsync({ data: payload });
      await refreshListings();
      setPublished(true);
      window.setTimeout(() => setLocation(`/listing/${item.id}`), 750);
    } catch {
      setError('تعذر حفظ الإعلان. تحقق من البيانات واتصالك بالإنترنت ثم حاول مرة أخرى.');
    }
  };

  if (!user) return <div className="mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center" dir="rtl"><div className="market-panel rounded-2xl p-8"><h1 className="text-2xl font-bold">سجّل دخولك لعرض دراجتك</h1><p className="mt-3 text-sm leading-7 text-[#a7a08f]">أنشئ حساباً مجانياً لحفظ إعلاناتك وإدارتها من أي جهاز.</p><Link href="/sign-in" className="gold-button mt-6 inline-flex rounded-lg px-5 py-3 text-sm font-bold" data-testid="link-sell-sign-in">الدخول إلى حسابي</Link></div></div>;
  if (existingId && (existingQuery.isLoading || ownListingsQuery.isLoading)) return <div className="mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center text-sm text-[#a7a08f]" role="status" dir="rtl">جار تحميل الإعلان…</div>;
  if (existingId && !allowedEdit) return <div className="mx-auto min-h-[60vh] max-w-xl px-4 py-16 text-center" dir="rtl"><div className="market-panel rounded-2xl p-8"><h1 className="text-2xl font-bold">لا يمكنك تعديل هذا الإعلان</h1><p className="mt-3 text-sm text-[#a7a08f]">يمكنك إدارة الإعلانات المنشورة من حسابك فقط.</p><Link href="/sell" className="outline-button mt-6 inline-flex rounded-lg px-4 py-2.5 text-sm">العودة إلى إعلاناتي</Link></div></div>;

  const isSuspended = profileQuery.data?.status === 'suspended';
  return <div className="page-enter mx-auto max-w-4xl px-4 py-8 sm:px-7 sm:py-12" dir="rtl">
    <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-[#b6ad9b] hover:text-[#e3c766]" data-testid="link-sell-back"><ArrowRight size={16} /> العودة للسوق</Link>
    <div className="mb-7"><p className="text-xs tracking-[.1em] text-[#bda456]">إعلانك في السوق المحلي</p><h1 className="mt-2 text-3xl font-bold">{allowedEdit ? 'تعديل الإعلان' : 'اعرض دراجتك للبيع'}</h1><p className="mt-2 text-sm text-[#a7a08f]">أضف معلومات دقيقة حتى يجدك المشتري المناسب.</p></div>
     {isSuspended && <div className="mb-4 rounded-xl border border-[#74413a] bg-[#39221f] px-4 py-3 text-sm leading-6 text-[#f0b4aa]" role="status" data-testid="status-account-suspended">حسابك موقوف. لا يمكنك نشر إعلان جديد حتى يعيد المشرف تفعيل الحساب.</div>}
    <form onSubmit={submit} className="market-panel space-y-7 rounded-2xl p-4 sm:p-7" data-testid="form-listing">
       <fieldset disabled={Boolean(existingId)}><legend className="mb-3 text-sm font-semibold text-[#e9e2d3]">نوع الدراجة</legend><div className="grid grid-cols-2 gap-2">
        {([['motorcycle', 'دراجة نارية'], ['bicycle', 'دراجة هوائية']] as const).map(([value, label]) => <button type="button" onClick={() => update('category', value)} key={value} className={`rounded-xl border p-3 text-sm ${form.category === value ? 'border-[#c9a84e] bg-[#342d1c] text-[#e5c86d]' : 'border-[#403b30] bg-[#191813] text-[#b8b2a4]'}`} data-testid={`button-category-${value}`}>{label}</button>)}
      </div></fieldset>
        <fieldset><legend className="mb-3 text-sm font-semibold text-[#e9e2d3]">صور الدراجة <span className="font-normal text-[#8e887a]">(حتى 4 صور)</span></legend><label className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#655833] bg-[#191813] text-center text-sm text-[#c8b879] hover:bg-[#201e18]" data-testid="label-select-images"><ImagePlus size={23} /><span>{uploading ? 'جار رفع الصور…' : 'اختر صوراً من جهازك'}</span><span className="text-[11px] text-[#8f897b]">JPG أو PNG أو WebP، حتى 12 ميغابايت لكل صورة</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={uploading || images.length >= 4} onChange={(e) => { void onPick(e.currentTarget.files); e.currentTarget.value = ''; }} data-testid="input-listing-images" /></label>
         {images.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{images.map((image, index) => <div key={`${index}-${image}`} className="relative aspect-square overflow-hidden rounded-lg"><img src={getListingImageSource(image, form.category, index)} alt={`صورة الدراجة ${index + 1}`} className="h-full w-full object-cover" /><button type="button" onClick={() => setImages((current) => current.filter((_, i) => i !== index))} className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-[#171612]/90 text-white" aria-label={`حذف الصورة ${index + 1}`} data-testid={`button-remove-image-${index}`}><Trash2 size={15} /></button></div>)}</div>}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-[#c4bdad] sm:col-span-2">عنوان الإعلان *<input required value={form.title} onChange={(e) => update('title', e.target.value)} className="market-input mt-2" placeholder="مثال: هوندا CB 150F بحالة ممتازة" data-testid="input-listing-title" /></label>
        <label className="text-sm text-[#c4bdad]">العلامة التجارية *<select required value={form.brand} onChange={(e) => update('brand', e.target.value)} className="market-input mt-2" data-testid="select-listing-brand"><option value="">اختر العلامة</option>{brands.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm text-[#c4bdad]">الموديل *<input required value={form.model} onChange={(e) => update('model', e.target.value)} className="market-input mt-2" placeholder="مثال: CB 150F" data-testid="input-listing-model" /></label>
        <label className="text-sm text-[#c4bdad]">سنة الصنع *<input required type="number" min="1950" max="2030" value={form.year} onChange={(e) => update('year', e.target.value)} className="market-input mt-2" data-testid="input-listing-year" /></label>
        <label className="text-sm text-[#c4bdad]">الحالة<select value={form.condition} onChange={(e) => update('condition', e.target.value)} className="market-input mt-2" data-testid="select-listing-condition"><option>جديدة</option><option>مستعملة — ممتازة</option><option>مستعملة — جيدة جداً</option><option>مستعملة — جيدة</option><option>تحتاج إلى صيانة</option></select></label>
        <label className="text-sm text-[#c4bdad]">السعر بالدينار العراقي *<input required type="number" min="1" value={form.priceIqd} onChange={(e) => update('priceIqd', e.target.value)} className="market-input mt-2" placeholder="مثال: 3500000" data-testid="input-listing-price" /></label>
        <label className="text-sm text-[#c4bdad]">المدينة *<select required value={form.city} onChange={(e) => update('city', e.target.value)} className="market-input mt-2" data-testid="select-listing-city"><option value="">اختر المدينة</option>{iraqiCities.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="text-sm text-[#c4bdad]">المنطقة *<input required value={form.district} onChange={(e) => update('district', e.target.value)} className="market-input mt-2" placeholder="مثال: الكرادة" data-testid="input-listing-district" /></label>
        <label className="text-sm text-[#c4bdad] sm:col-span-2">وصف الدراجة *<textarea required rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} className="market-input mt-2 resize-y" placeholder="اكتب تفاصيل الصيانة والحالة وأي معلومات تهم المشتري..." data-testid="textarea-listing-description" /></label>
        <label className="text-sm text-[#c4bdad]">رقم الهاتف للتواصل *<input required type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} className="market-input mt-2" placeholder="07XX XXX XXXX" dir="ltr" data-testid="input-listing-phone" /></label>
        <label className="text-sm text-[#c4bdad]">رقم واتساب<input type="tel" value={form.whatsapp} onChange={(e) => update('whatsapp', e.target.value)} className="market-input mt-2" placeholder="9647XX XXX XXXX" dir="ltr" data-testid="input-listing-whatsapp" /><span className="mt-1 block text-[11px] text-[#918a7c]">إن تركته فارغاً سنستخدم رقم الهاتف.</span></label>
      </div>
      {error && <p className="rounded-lg border border-[#743d35] bg-[#3a211e] px-4 py-3 text-sm text-[#f1b4a9]" role="alert" data-testid="status-listing-error">{error}</p>}
       {published && <p className="flex items-center gap-2 rounded-lg border border-[#526344] bg-[#243022] px-4 py-3 text-sm text-[#c6d7a7]" data-testid="status-listing-saved"><CheckCircle2 size={18} /> تم حفظ الإعلان. جارٍ فتح التفاصيل...</p>}
       <div className="border-t border-[#3d392f] pt-5"><p className="mb-4 text-xs leading-6 text-[#948d7f]">إعلانك وصوره محفوظة في حسابك ويمكنك إدارتها من أي جهاز.</p><button type="submit" disabled={published || isSuspended || uploading || profileQuery.isLoading || createListing.isPending || updateListing.isPending} className="gold-button h-12 w-full rounded-lg text-sm font-bold disabled:opacity-60 sm:w-auto sm:min-w-56" data-testid="button-submit-listing">{allowedEdit ? 'حفظ التعديلات' : 'نشر الإعلان'}</button></div>
    </form>
    <section className="mt-9" aria-labelledby="my-listings-title">
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs text-[#bda456]">إعلانات حسابك</p><h2 id="my-listings-title" className="mt-1 text-xl font-bold">إعلاناتي</h2></div><span className="text-xs text-[#969081]" data-testid="text-own-listing-count">{ownListings.length} إعلان</span></div>
       {ownListingsQuery.isLoading ? <div className="py-8 text-center text-sm text-[#999283]" role="status">جار تحميل إعلاناتك…</div>
       : ownListingsQuery.isError ? <div className="py-8 text-center text-sm text-[#f0b4aa]" role="alert">تعذر تحميل إعلاناتك.</div>
       : ownListings.length ? <div className="space-y-3">{ownListings.map((item) => <article key={item.id} className="market-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between" data-testid={`card-own-listing-${item.id}`}><div className="min-w-0"><Link href={`/listing/${item.id}`} className="truncate font-semibold text-[#eee8db] hover:text-[#dfc36f]" data-testid={`link-own-listing-${item.id}`}>{item.title}</Link><p className="mt-1 text-xs text-[#979081]">#{item.listingNumber} · {item.city} · {new Intl.NumberFormat('ar-IQ').format(item.priceIqd)} د.ع · {item.status === 'active' ? 'منشور' : item.status === 'hidden' ? 'مخفي من الإدارة' : 'مباع'}</p></div><div className="flex shrink-0 flex-wrap gap-2"><Link href={`/sell?id=${item.id}`} className="outline-button flex h-9 items-center gap-2 rounded-lg px-3 text-xs" data-testid={`link-edit-listing-${item.id}`}><Pencil size={14} /> تعديل</Link>{item.status !== 'hidden' && <button type="button" onClick={() => updateStatus.mutate({ id: item.id, data: { status: item.status === 'sold' ? 'active' : 'sold' } }, { onSuccess: () => { void refreshListings(); } })} className="outline-button flex h-9 items-center gap-2 rounded-lg px-3 text-xs" data-testid={`button-mark-sold-${item.id}`}>{item.status === 'sold' ? <RotateCcw size={14} /> : <CircleCheck size={14} />}{item.status === 'sold' ? 'إعادة النشر' : 'تحديد كمباع'}</button>}<button type="button" onClick={() => { if (window.confirm('حذف هذا الإعلان نهائياً؟')) deleteListing.mutate({ id: item.id }, { onSuccess: () => { void refreshListings(); } }); }} className="flex h-9 items-center gap-2 rounded-lg border border-[#633e38] px-3 text-xs text-[#e6aaa0]" data-testid={`button-remove-own-listing-${item.id}`}><Trash2 size={14} /> حذف</button></div></article>)}</div> : <div className="market-panel rounded-xl px-4 py-8 text-center text-sm text-[#999283]" data-testid="empty-own-listings">ما عندك إعلانات لحد الآن. ابدأ من النموذج أعلاه.</div>}
    </section>
  </div>;
}
