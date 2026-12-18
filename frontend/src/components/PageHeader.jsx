export default function PageHeader({ icon: Icon, tone = 'bg-navy text-white', title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-center gap-4 justify-between">
      <div className="flex items-center gap-3.5 min-w-0">
        {Icon && <div className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${tone}`}><Icon size={23} /></div>}
        <div className="min-w-0"><h1 className="text-xl sm:text-2xl font-extrabold text-navy leading-tight">{title}</h1>{subtitle && <p className="text-sm text-ink-soft mt-0.5">{subtitle}</p>}</div>
      </div>
      {actions}
    </div>
  );
}
