import { FILE_TYPES } from '../utils/constants.js';
import { useLang } from '../context/LangContext.jsx';

export default function FilterPanel({ filters, setFilters, categories = [], showCategory = true }) {
  const { t } = useLang();
  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const active = filters.category_id || filters.type || filters.from || filters.to;
  return (
    <div className="card p-4 grid grid-cols-2 lg:grid-cols-5 gap-3 items-end">
      {showCategory && (
        <div className="col-span-2 lg:col-span-1"><label className="label">{t('category')}</label>
          <select className="input" value={filters.category_id || ''} onChange={(e) => set('category_id', e.target.value)}>
            <option value="">{t('all')}</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>)}
      <div><label className="label">{t('file_type')}</label>
        <select className="input" value={filters.type || ''} onChange={(e) => set('type', e.target.value)}>
          {FILE_TYPES.map((f) => <option key={f.key} value={f.key}>{f.label.startsWith('type_') ? t(f.label) : f.label}</option>)}
        </select></div>
      <div><label className="label">{t('date_from')}</label><input type="date" className="input" value={filters.from || ''} onChange={(e) => set('from', e.target.value)} /></div>
      <div><label className="label">{t('date_to')}</label><input type="date" className="input" value={filters.to || ''} onChange={(e) => set('to', e.target.value)} /></div>
      <button className="btn-ghost" disabled={!active} onClick={() => setFilters((f) => ({ ...f, category_id: '', type: '', from: '', to: '' }))}>{t('clear')}</button>
    </div>
  );
}
