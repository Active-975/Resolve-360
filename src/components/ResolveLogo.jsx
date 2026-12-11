export default function ResolveLogo({ className = "", ...props }) {
  return (
    <span {...props} className={`resolve-brand ${className}`.trim()}>
      <span className="resolve-brand-crop"><img src="/resolve360-logo.png" alt="" /></span>
      <span className="resolve-brand-text">RESOLVE<span>360</span></span>
    </span>
  );
}
