import { useState } from 'react'

function safeImageUrl(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function CompanyLogo({ name, logoUrl, size = 'regular' }) {
  const [imageFailed, setImageFailed] = useState(false)
  const imageUrl = safeImageUrl(logoUrl)
  const initial = Array.from(name?.trim() || '?')[0]?.toLocaleUpperCase() || '?'

  return (
    <span className={`company-logo company-logo-${size}`} aria-hidden="true">
      <span>{initial}</span>
      {imageUrl && !imageFailed && <img src={imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} />}
    </span>
  )
}

export default CompanyLogo

