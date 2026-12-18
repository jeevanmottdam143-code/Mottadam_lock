import { useLang } from '../context/LangContext.jsx';

export const EMPTY_META = { title: '', description: '', category_id: '', folder_id: '', issue_date: '', expiry_date: '', issuing_authority: '', reference_number: '', institution: '', academic_year: '', qualification: '', course: '' };

/** Shared metadata form used by the upload modal and the edit dialog. */
export default function DocumentForm({ value, onChange, categories, folders = [], group, showTitle = true }) {
  const { t } = useLang();
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const cats = group ? categories.filter((c) => c.group_key === group) : categories;
  const grouped = !group ? Object.entries(cats.reduce((a, c) => ({ ...a, [c.group_key]: [...(a[c.group_key] || []), c] }), {})) : [[group, cats]];
  const eduFields = group === 'education' || categories.find((c) => c.id === value.category_id)?.group_key === 'education';
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {showTitle && <div className="sm:col-span-2"><label className="label">{t('title')} *</label><input className="input" value={value.title} onChange={set('title')} maxLength={200} required /></div>}
      <div><label className="label">{t('category')}</label>
        <select className="input" value={value.category_id || ''} onChange={set('category_id')}>
          <option value="">-</option>
          {grouped.map(([g, list]) => <optgroup key={g} label={t(`group_${g}`)}>{list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
        </select></div>
      <div><label className="label">{t('folder')}</label>
        <select className="input" value={value.folder_id || ''} onChange={set('folder_id')}>
          <option value="">-</option>{folders.map((f) => <option key={f.id} value={f.id}>{f.kind === 'property' ? `🏠 ${f.name}` : f.name}</option>)}
        </select></div>
      <div><label className="label">{t('issue_date')}</label><input type="date" className="input" value={value.issue_date || ''} onChange={set('issue_date')} /></div>
      <div><label className="label">{t('expiry_date')}</label><input type="date" className="input" value={value.expiry_date || ''} onChange={set('expiry_date')} min={value.issue_date || undefined} /></div>
      <div><label className="label">{t('issuing_authority')}</label><input className="input" value={value.issuing_authority || ''} onChange={set('issuing_authority')} maxLength={200} /></div>
      <div><label className="label">{t('reference_number')}</label><input className="input" value={value.reference_number || ''} onChange={set('reference_number')} maxLength={100} /></div>
      {eduFields && (<>
        <div><label className="label">{t('institution')}</label><input className="input" value={value.institution || ''} onChange={set('institution')} maxLength={200} /></div>
        <div><label className="label">{t('academic_year')}</label><input className="input" placeholder="2019-2023" value={value.academic_year || ''} onChange={set('academic_year')} maxLength={20} /></div>
        <div><label className="label">{t('qualification')}</label><input className="input" value={value.qualification || ''} onChange={set('qualification')} maxLength={100} /></div>
        <div><label className="label">{t('course')}</label><input className="input" value={value.course || ''} onChange={set('course')} maxLength={100} /></div>
      </>)}
      <div className="sm:col-span-2"><label className="label">{t('description')}</label><textarea className="input min-h-[80px]" value={value.description || ''} onChange={set('description')} maxLength={2000} /></div>
    </div>
  );
}
