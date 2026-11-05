import { useState } from 'react'

function EditorialImage({ src, alt = '', className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={`editorial-image ${className}`.trim()} aria-hidden={alt ? undefined : 'true'}>
      {!failed && <img src={src} alt={alt} loading={loading} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
    </div>
  )
}

export default EditorialImage
