import FeatureAccessNotice from '../components/FeatureAccessNotice'

const copy = {
  en: {
    kicker: 'NEXORA / NOTIFICATIONS', title: 'Notifications', intro: 'Updates related to your Nexora activity.',
    heading: 'Notifications are not enabled yet', unavailableLabel: 'Not available yet',
    reason: 'The live notification schema and recipient-only read/update policies have not been verified. No notification data is queried or changed until those access rules are confirmed.',
    profile: 'Profile', home: 'Home',
  },
  ar: {
    kicker: 'NEXORA / الإشعارات', title: 'الإشعارات', intro: 'تحديثات مرتبطة بنشاطك على Nexora.',
    heading: 'الإشعارات غير مفعّلة بعد', unavailableLabel: 'غير متاحة حاليًا',
    reason: 'لم يتم التحقق من مخطط الإشعارات وسياسات القراءة والتحديث الخاصة بالمستلم. لا تُقرأ بيانات الإشعارات أو تُعدّل قبل تأكيد قواعد الوصول.',
    profile: 'الملف الشخصي', home: 'الرئيسية',
  },
}

export default function Notifications() {
  return <FeatureAccessNotice copy={copy} />
}
