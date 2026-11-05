const GOOGLE_G_LOGO = 'https://developers.google.com/static/identity/images/g-logo.png'

function GoogleAuthOption({
  label,
  loadingLabel,
  dividerLabel,
  loading = false,
  disabled = false,
  onClick,
}) {
  return (
    <div className="google-auth-option">
      <button
        className="google-auth-button"
        type="button"
        onClick={onClick}
        disabled={disabled || loading}
        aria-busy={loading}
      >
        <img className="google-auth-logo" src={GOOGLE_G_LOGO} alt="" referrerPolicy="no-referrer" />
        {loading && <span className="google-auth-spinner" aria-hidden="true" />}
        <span>{loading ? loadingLabel : label}</span>
      </button>
      <div className="auth-divider" role="separator" aria-label={dividerLabel}>
        <span>{dividerLabel}</span>
      </div>
    </div>
  )
}

export default GoogleAuthOption
