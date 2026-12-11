export function InputField({
  label, name, value, onChange, type = "text", placeholder = "",
  error = "", required = false, autoComplete
}) {
  const id = `field-${name}`;
  return (
    <div className="r360-field">
      <label htmlFor={id}>{label}{required ? " *" : ""}</label>
      <input
        id={id} name={name} type={type} value={value} onChange={onChange}
        placeholder={placeholder} required={required} autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <small className="r360-field-error" id={`${id}-error`} role="alert">{error}</small>}
    </div>
  );
}

export function SelectField({ label, name, value, onChange, options, error = "", required = false }) {
  const id = `field-${name}`;
  return (
    <div className="r360-field">
      <label htmlFor={id}>{label}{required ? " *" : ""}</label>
      <select id={id} name={name} value={value} onChange={onChange} required={required}
        aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error && <small className="r360-field-error" id={`${id}-error`} role="alert">{error}</small>}
    </div>
  );
}

export function TextareaField({
  label, name, value, onChange, placeholder = "", error = "",
  required = false, rows = 4, maxLength
}) {
  const id = `field-${name}`;
  return (
    <div className="r360-field">
      <label htmlFor={id}>{label}{required ? " *" : ""}</label>
      <textarea id={id} name={name} value={value} onChange={onChange}
        placeholder={placeholder} required={required} rows={rows} maxLength={maxLength}
        aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
      {maxLength && <small>{value.length}/{maxLength}</small>}
      {error && <small className="r360-field-error" id={`${id}-error`} role="alert">{error}</small>}
    </div>
  );
}
