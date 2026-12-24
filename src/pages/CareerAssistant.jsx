import { useState } from 'react'
import Navbar from '../components/Navbar'
import { useLanguage } from '../context/language-context'
import { apiRequest } from '../services/api'

const copy = {
  en: {
    kicker: 'NEXORA / CAREER ASSISTANT', title: 'Career support, grounded in your details',
    intro: 'Choose a task and share only the context you want analyzed. This assistant does not read your profile, applications, jobs, or courses.',
    task: 'What would you like help with?', context: 'Your context', submit: 'Get guidance', busy: 'Preparing guidance…',
    placeholder: 'Paste a job description, CV excerpt, career goal, or skill list. Remove private details you do not want to share.',
    tasks: { job_matching: 'Compare my profile with a job', skills_gap: 'Identify skill gaps', learning_recommendations: 'Suggest learning topics', cv_assistance: 'Improve CV wording', career_guidance: 'Career guidance' },
    privacy: 'Avoid sharing passwords, government IDs, contact details, or confidential information. Your text is sent to the AI provider configured by the server.',
    missing: 'The AI provider is not configured on this server yet.', failed: 'Could not get guidance. Please try again.',
    retry: 'Try again', result: 'Guidance', signIn: 'Your session has expired. Sign in again.', characters: (count) => `${count} / 6,000 characters`,
  },
  ar: {
    kicker: 'NEXORA / المساعد المهني', title: 'دعم مهني يستند إلى التفاصيل التي تقدمها',
    intro: 'اختر المهمة وأدخل السياق الذي تريد تحليله فقط. لا يقرأ المساعد ملفك الشخصي أو طلباتك أو الوظائف أو الدورات.',
    task: 'ما نوع المساعدة التي تريدها؟', context: 'السياق', submit: 'الحصول على إرشاد', busy: 'جارٍ إعداد الإرشاد…',
    placeholder: 'أدخل وصف وظيفة أو مقتطفًا من سيرتك أو هدفًا مهنيًا أو قائمة مهارات. احذف التفاصيل الخاصة التي لا تريد مشاركتها.',
    tasks: { job_matching: 'مقارنة ملفي بوظيفة', skills_gap: 'تحديد فجوات المهارات', learning_recommendations: 'اقتراح موضوعات للتعلم', cv_assistance: 'تحسين صياغة السيرة الذاتية', career_guidance: 'إرشاد مهني' },
    privacy: 'تجنب مشاركة كلمات المرور أو أرقام الهوية أو بيانات الاتصال أو المعلومات السرية. يُرسل النص إلى مزود الذكاء الاصطناعي الذي يضبطه الخادم.',
    missing: 'لم يُضبط مزود الذكاء الاصطناعي على الخادم بعد.', failed: 'تعذر الحصول على الإرشاد. أعد المحاولة.',
    retry: 'إعادة المحاولة', result: 'الإرشاد', signIn: 'انتهت جلستك. سجّل الدخول مجددًا.', characters: (count) => `${count} / ٦٬٠٠٠ حرف`,
  },
}

function CareerAssistant() {
  const { language, isArabic } = useLanguage()
  const t = copy[language]
  const [task, setTask] = useState('career_guidance')
  const [context, setContext] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setResult('')
    try {
      const response = await apiRequest('/api/ai/assist', {
        authenticated: true,
        method: 'POST',
        body: JSON.stringify({ task, context }),
      })
      setResult(response.result)
    } catch (err) {
      if (err.status === 401) {
        const returnTo = `${window.location.pathname}${window.location.search}`
        window.location.assign(`/login?authRequired=1&returnTo=${encodeURIComponent(returnTo)}`)
        return
      }
      setError(err.code === 'AI_NOT_CONFIGURED' ? t.missing : t.failed)
    } finally {
      setLoading(false)
    }
  }

  const taskExamples = Object.values(t.tasks)

  return <div className="site-shell" dir={isArabic ? 'rtl' : 'ltr'}>
    <Navbar />
    <main className="account-page career-assistant-page">
      <header className="listing-heading"><span className="section-kicker">{t.kicker}</span><h1>{t.title}</h1><p>{t.intro}</p></header>
      <div className="assistant-layout">
        <aside className="assistant-sidebar" aria-label={t.task}>
          <h2>{isArabic ? 'نصائح سريعة' : 'Quick prompts'}</h2>
          <ul>
            {taskExamples.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        </aside>
        <form className="account-form career-assistant-form" onSubmit={submit}>
          <label>{t.task}<select value={task} onChange={(event) => setTask(event.target.value)}>{Object.entries(t.tasks).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>{t.context}<textarea required maxLength={6000} rows={10} value={context} onChange={(event) => setContext(event.target.value)} placeholder={t.placeholder} aria-describedby="assistant-character-count" /></label>
          <p className="assistant-character-count" id="assistant-character-count" aria-live="polite">{t.characters(context.length)}</p>
          <p className="form-hint">{t.privacy}</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={loading || !context.trim()}>{loading ? t.busy : t.submit}</button>
        </form>
      </div>
      {result && <section className="career-assistant-result" aria-live="polite"><h2>{t.result}</h2><div>{result}</div></section>}
    </main>
  </div>
}

export default CareerAssistant
