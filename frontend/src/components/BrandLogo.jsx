export default function BrandLogo({ size = 'md', showLabel = true, darkText = false }) {
  const dimensions = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${dimensions} rounded-full bg-white p-1 border border-slate-200 shadow-xs flex items-center justify-center shrink-0`}
      >
        <img
          src="/Logo.svg"
          alt="RentSphere logo"
          className="w-full h-full object-contain"
        />
      </div>
      {showLabel && (
        <div className="leading-tight">
          <span
            className={`font-bold tracking-tight ${
              size === 'lg' ? 'text-xl' : 'text-lg'
            } ${darkText ? 'text-brand-charcoal' : 'text-white'}`}
          >
            RENT<span className="text-brand-teal">SPHERE</span>
          </span>
        </div>
      )}
    </div>
  );
}
