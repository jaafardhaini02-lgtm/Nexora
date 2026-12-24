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
        <svg className="google-auth-logo" viewBox="0 0 24 24" role="img" aria-label="Google">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.75 3.27-8.1z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C4 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.11A6.96 6.96 0 0 1 5.5 12c0-.73.12-1.43.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84z" />
          <path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 4 3.47 2.18 7.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36z" />
        </svg>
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
