# Browse: programmes → courses → materials

**Site** (`courses.html`, `js/app.js`): Browse shows programme cards first (empty programmes are hidden).
`courses.html?dept=<programme id>` shows that programme's courses with a level filter (`&level=300`).
A course card opens `course.html?id=…&from=<programme id>`, which lists its materials.
`?q=` searches every course. The homepage department cards and `?dept=` links still work.

**App** (`mobile/`): Browse tab → programme → course → materials. It uses the same curriculum helper (`mobile/lib/curriculum.ts`).

## One data file

`data/curriculum.json` holds:

- `courses`: curated course name (and optional home `department`) by course code.
  Without an entry, a name that is a Drive folder like "Year 3" or a file name falls back to the course code.
- `programmes.<id>.alsoCourses`: courses a programme lists in addition to its own
  (Electrical lists the MATH, ENGL, ECON, ME, COE, CE, FC and GEN service courses).
  This never changes a material's or course's department.

After editing, run `node scripts/build-curriculum.mjs`. It rewrites `js/curriculum.js` (site) and
`mobile/data/curriculum.ts` (app). Commit all three.

The app reads the data from its own bundle, so an app change reaches users only with a new app build.
