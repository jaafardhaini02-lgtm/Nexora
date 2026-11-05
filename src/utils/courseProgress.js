export function calculateCourseProgress(lessons = [], progressRecords = []) {
  const completedLessonIds = new Set(
    progressRecords.filter((record) => record?.completed_at != null).map((record) => String(record.lesson_id)),
  )
  const completedLessons = lessons.filter((lesson) => completedLessonIds.has(String(lesson.id))).length
  const totalLessons = lessons.length

  return {
    completedLessons,
    totalLessons,
    percent: totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0,
    complete: totalLessons > 0 && completedLessons === totalLessons,
  }
}
