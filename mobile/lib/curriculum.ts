import { curriculum } from '@/data/curriculum';
import type { Course } from '@/data/mockCatalog';

/**
 * Curated course names and programme curriculum, shared with the website
 * (generated from data/curriculum.json by scripts/build-curriculum.mjs).
 */

function normalizeCode(code: string) {
  return String(code || '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

const courseMeta = new Map(
  Object.entries(curriculum.courses).map(([code, meta]) => [normalizeCode(code), meta])
);

/** A name taken from a path can be a Drive "Year 3" folder or a file name; neither is a course name. */
export function isWeakCourseName(name: string) {
  const n = String(name || '').trim();
  return (
    /^(year|semester|sem)\s*\d+$/i.test(n) ||
    /\.(pdf|pptx?|docx?|xlsx?|jpe?g|png|txt)$/i.test(n)
  );
}

/** Apply curated names / home programmes, and replace file-name "names" with the course code. */
export function applyCurriculumToCourse<T extends Course>(course: T): T {
  const meta = courseMeta.get(normalizeCode(course.code));
  const name = meta?.name
    ? meta.name
    : isWeakCourseName(course.name)
      ? course.code
      : course.name;
  const department = meta?.department || course.department;
  return {
    ...course,
    name,
    department,
    description: `Materials for ${course.code} — ${name}.`,
  };
}

/**
 * Courses shown when a programme is opened: its own courses plus the ones the
 * curriculum lists for it (Electrical also lists MATH, ENGL, ME 161, ...).
 * A course's own department is never changed.
 */
export function coursesForProgramme(programmeId: string, courses: Course[]): Course[] {
  const extra = new Set(
    (curriculum.programmes[programmeId]?.alsoCourses ?? []).map(normalizeCode)
  );
  return courses.filter(
    (c) => c.department === programmeId || extra.has(normalizeCode(c.code))
  );
}
