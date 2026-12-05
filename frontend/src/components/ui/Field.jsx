const Wrapper = ({ label, htmlFor, error, hint, required, children }) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="text-xs font-medium text-rose-600">{error}</p>
    ) : hint ? (
      <p className="text-xs text-slate-500">{hint}</p>
    ) : null}
  </div>
);

export function Input({ label, id, error, hint, required, className = '', ...props }) {
  return (
    <Wrapper label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <input
        id={id}
        className={`input-base ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''} ${className}`}
        {...props}
      />
    </Wrapper>
  );
}

export function Textarea({ label, id, error, hint, required, rows = 3, className = '', ...props }) {
  return (
    <Wrapper label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <textarea
        id={id}
        rows={rows}
        className={`input-base resize-none ${error ? 'border-rose-400' : ''} ${className}`}
        {...props}
      />
    </Wrapper>
  );
}

export function Select({ label, id, error, hint, required, options = [], className = '', children, ...props }) {
  return (
    <Wrapper label={label} htmlFor={id} error={error} hint={hint} required={required}>
      <select
        id={id}
        className={`input-base cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%2364748b%22 stroke-width=%222%22%3E%3Cpath d=%22M4 6l4 4 4-4%22/%3E%3C/svg%3E')] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9 ${error ? 'border-rose-400' : ''} ${className}`}
        {...props}
      >
        {children ||
          options.map((option) => {
            const value = typeof option === 'string' ? option : option.value;
            const text = typeof option === 'string' ? option : option.label;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
      </select>
    </Wrapper>
  );
}
