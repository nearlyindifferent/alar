# G14: IGCSE-depth sample library

You are working in a git worktree of Alar (React + TypeScript). Do not start a dev server.

## The job

`src/lib/library.ts` holds Alar's sample library: notes a student can add to a subject (Mathematics, Physics, Chemistry, Biology). Right now there are 12 short notes. Areeb wants them as complete and deep as a strong Cambridge IGCSE / O Level revision guide (Maths 0580/4024, Physics 0625/5054, Chemistry 0620/5070, Biology 0610/5090).

Write **6 notes per subject (24 in total)**, choosing the topics students find hardest and that come up most in exams. Keep the 12 existing topics (improve them to the same depth) and add 3 more per subject. Each note:

- 600 to 1000 words of plain text (no markdown symbols like # or **; section titles on their own line, as in the current notes).
- Sections: the key ideas and definitions (exam wording), formulas with units, at least two worked examples with every step, common mistakes, exam tips, then "Practice questions" (5 to 8, mixing easy and exam-hard, with marks like [2]) and "Answers" in mark-scheme style with working.
- Correct science and maths. Check every number in every worked example and answer yourself.
- Use plain maths text that reads well: x², √, ×, ÷, →, subscripts like CO₂ (as in the current notes).

You may use the internet to check the syllabus and facts. **Do not copy text from any website, book or past paper.** Write everything in your own words, with your own numbers in the examples and questions. Copied text is not allowed in the hackathon.

## Rules

- Change only `src/lib/library.ts`. Keep the `LibraryNote` type and the `libraryFor()` function exactly as they are; only the `LIBRARY` array changes.
- No emoji anywhere.
- `npx tsc -b` and `npx vitest run` must pass.
- When done, write to your result file: the 24 titles, and any fact you were unsure of.
