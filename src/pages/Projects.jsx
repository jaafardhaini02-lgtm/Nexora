import FeatureAccessNotice from '../components/FeatureAccessNotice'

const copy = {
  en: {
    kicker: 'NEXORA / PROJECTS', title: 'Projects', intro: 'Showcase selected work on your professional profile.',
    heading: 'Project management is not enabled yet', unavailableLabel: 'Not available yet',
    reason: 'The live visibility policies for user_projects have not been verified. Project reads and writes stay disabled until private-by-default ownership and public visibility are confirmed.',
    profile: 'Profile', home: 'Home',
  },
  ar: {
    kicker: 'NEXORA / المشاريع', title: 'المشاريع', intro: 'اعرض أعمالًا مختارة ضمن ملفك المهني.',
    heading: 'إدارة المشاريع غير مفعّلة بعد', unavailableLabel: 'غير متاحة حاليًا',
    reason: 'لم يتم التحقق من سياسات الرؤية الفعلية لجدول user_projects. تظل القراءة والكتابة معطلتين حتى تأكيد الخصوصية الافتراضية وملكية السجلات وإتاحة العرض العام.',
    profile: 'الملف الشخصي', home: 'الرئيسية',
  },
}

export default function Projects() {
  return <FeatureAccessNotice copy={copy} />
}
