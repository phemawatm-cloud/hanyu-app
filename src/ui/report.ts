// CORE-012: the "report a mistake" text holds only the app version and the lesson id. The learner sends it themselves.
export function issueReportText(appVersion: string, contentVersion: string, lessonId?: string): string {
  const lines = ['พู่กันจีน: แจ้งจุดผิดในเนื้อหา', `เวอร์ชันแอป: ${appVersion}`, `เวอร์ชันเนื้อหา: ${contentVersion}`];
  if (lessonId) lines.push(`บทเรียน: ${lessonId}`);
  lines.push('จุดที่ผิด: (เขียนเอง)');
  return lines.join('\n');
}
