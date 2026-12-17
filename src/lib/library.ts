// Alar's sample library: ready O Level notes with practice questions, which a student can add to a subject.
// Written for Cambridge O Level (Maths 4024, Physics 5054, Chemistry 5070, Biology 5090). Checked by the team.

export interface LibraryNote { subject: 'Mathematics' | 'Physics' | 'Chemistry' | 'Biology'; title: string; text: string }

export const LIBRARY: LibraryNote[] = [
  {
    subject: 'Mathematics', title: 'Quadratic equations',
    text: `A quadratic equation has highest power x² and appears across algebra, graphs, and geometry in Cambridge IGCSE (0580) and O Level (4024).

Key ideas and definitions
- Standard form: ax² + bx + c = 0 (a ≠ 0).
- Roots: solutions of ax² + bx + c = 0; graphically, the x-intercepts of y = ax² + bx + c.
- Turning point (vertex): minimum when a > 0 (U-shape) or maximum when a < 0 (inverted).
- Discriminant: Δ = b² − 4ac, which determines the number of real roots.

Formulas and units
- Quadratic formula: x = (−b ± √(b² − 4ac)) ÷ (2a)
- Completed square: a(x + p)² + q, giving turning point (−p, q) and symmetry line x = −p
- Discriminant Δ = b² − 4ac: Δ > 0 gives two distinct real roots; Δ = 0 gives one repeated real root; Δ < 0 gives no real roots.
- Units: state cm, m, or m² in geometry problems and reject negative lengths.

Solving methods and sketching
- Factorising (a = 1): find m, n with mn = c and m + n = b to write (x + m)(x + n) = 0.
- Factorising (a > 1, splitting the middle term): find integers multiplying to ac and adding to b, split bx, factorise in pairs, and extract the common bracket.
- Completing the square: factor a from x² and x, halve the new x-coefficient to get p, subtract p² inside the bracket, and simplify. Sketch using vertex (−p, q), y-intercept (0, c), and roots.
- Quadratic formula and word problems: rearrange to ax² + bx + c = 0 first; in geometry problems define x, form an equation (e.g. length × width = area), solve, and check context.

Worked example 1
Write 2x² − 12x + 11 in the form a(x + p)² + q, state the turning point, and solve 2x² − 12x + 11 = 0 to 3 s.f.
- Factor out 2: 2(x² − 6x) + 11.
- Complete the square: 2((x − 3)² − 9) + 11 = 2(x − 3)² − 7.
- Since a = 2 > 0, the turning point is a minimum at (3, −7).
- Solve 2(x − 3)² = 7 → (x − 3)² = 3.5 → x = 3 ± √3.5.
- Hence x = 4.87 or x = 1.13 (3 s.f.).

Worked example 2
A rectangular courtyard has length (2x + 5) m, width (x + 1) m, and area 65 m². Find its perimeter.
- Area: (2x + 5)(x + 1) = 65 → 2x² + 7x − 60 = 0.
- Split middle term (ac = −120; 15 and −8): 2x² − 8x + 15x − 60 = 0.
- Factorise: 2x(x − 4) + 15(x − 4) = 0 → (2x + 15)(x − 4) = 0.
- Roots: x = −7.5 or x = 4. Reject x = −7.5 (width > 0), so x = 4.
- Length = 13 m, width = 5 m; perimeter = 2(13 + 5) = 36 m.

Common mistakes
- Using the quadratic formula before setting the equation equal to 0.
- Dividing by x in 3x² = 12x, losing the root x = 0.
- Evaluating (−4)² as −16 instead of 16.
- Reading the vertex of (x − 3)² − 7 as (−3, −7), or forgetting to multiply −p² by a.

Exam tips
- If 2 d.p. or 3 s.f. is requested, go straight to the quadratic formula or completing the square.
- Show substitution into the formula for method marks and round only final answers.

Practice questions
1. Solve x² − 11x + 24 = 0 by factorising. [2]
2. Find the discriminant of 3x² − 4x + 5 = 0 and state the number of real roots. [2]
3. Solve 3x² + 10x − 8 = 0 by factorising. [3]
4. Solve 4x² − 7x − 5 = 0 using the quadratic formula, to 3 s.f. [3]
5. Write x² + 10x + 19 as (x + p)² + q, state its minimum point, and solve x² + 10x + 19 = 0 in surd form. [4]
6. Find the values of k for which x² + (k − 1)x + (k + 2) = 0 has one repeated real root. [5]

Answers
1. (x − 3)(x − 8) = 0 → x = 3 or x = 8.
2. Δ = (−4)² − 4(3)(5) = −44 < 0 → no real roots.
3. ac = −24 (12, −2): (3x − 2)(x + 4) = 0 → x = 2/3 or x = −4.
4. Δ = 49 + 80 = 129; x = (7 ± √129) ÷ 8 → x = 2.29 or x = −0.545 (3 s.f.).
5. (x + 5)² − 6; minimum (−5, −6); x = −5 ± √6.
6. Δ = (k − 1)² − 4(k + 2) = 0 → k² − 6k − 7 = 0 → (k − 7)(k + 1) = 0 → k = 7 or k = −1.`,
  },
  {
    subject: 'Mathematics', title: 'Simultaneous equations',
    text: `Simultaneous equations share unknowns satisfied at the same time. Cambridge IGCSE (0580) and O Level (4024) test linear pairs and systems with one linear and one non-linear equation (quadratic, circle, or hyperbola).

Key ideas and definitions
- Solution: ordered pair (x, y), or two pairs for non-linear systems, satisfying all equations simultaneously.
- Graphical meaning: solutions are the exact coordinates of intersection points between lines or curves.
- Parallel lines give no solution; a tangent line touches a curve at one repeated point.

Formulas and units
- Linear pair: ax + by = c and dx + ey = f.
- Linear and curve system: substitute the linear expression into the curve equation to form Ax² + Bx + C = 0.
- Discriminant Δ = B² − 4AC for line-curve intersections: Δ > 0 cuts at two points; Δ = 0 is tangent (one contact point); Δ < 0 misses the curve (no real intersection).
- Units: include units ($, cm, km) in word-problem answers.

Solving methods
- Elimination (two linear equations): align terms, scale equations to match one variable's magnitude, apply Same Signs Subtract (SSS) or Different Signs Add (DSA), solve, substitute back, and check in the other original equation.
- Substitution (required for linear + non-linear): isolate x or y from the linear equation (choose coefficient 1 or −1), substitute using brackets into the non-linear equation, solve the quadratic, and substitute each root back into the linear equation to pair (x, y).
- Word problems: define two variables, translate each condition into an equation, solve, and check against the wording.

Worked example 1
Solve 4x + 3y = 10 and 3x − 2y = 16 by elimination.
- Scale (1) × 2 → 8x + 6y = 20 and (2) × 3 → 9x − 6y = 48.
- Different signs on y (+6y, −6y), so add: 17x = 68 → x = 4.
- Substitute into (1): 4(4) + 3y = 10 → 3y = −6 → y = −2.
- Check in (2): 3(4) − 2(−2) = 16. Solution: x = 4, y = −2.

Worked example 2
Solve simultaneously y = 2x − 3 and x² + y² = 41.
- Substitute y = 2x − 3: x² + (2x − 3)² = 41.
- Expand: x² + 4x² − 12x + 9 = 41 → 5x² − 12x − 32 = 0.
- Factorise (ac = −160; −20 and 8): (5x + 8)(x − 4) = 0 → x = 4 or x = −1.6.
- Substitute into y = 2x − 3: when x = 4, y = 5; when x = −1.6, y = −6.2.
- Check in x² + y² = 41: 16 + 25 = 41 and 2.56 + 38.44 = 41.
- Solutions: (4, 5) and (−1.6, −6.2).

Common mistakes
- Scaling only the left-hand side and forgetting the constant on the right.
- Sign errors when subtracting negatives (e.g. 10 − (−6) = 16).
- Expanding (2x − 3)² as 4x² − 9, missing −12x.
- Not pairing each x with its matching y, or substituting into the non-linear equation and creating false extra values.

Exam tips
- Always substitute back into the linear equation to pair solutions, then verify in the non-linear equation.
- Make the variable with coefficient 1 or −1 the subject to avoid fractions.
- For tangent problems, form the combined quadratic and solve Δ = 0.

Practice questions
1. Solve by elimination: 5x + y = 17 and 3x + y = 11. [2]
2. Solve simultaneously: 3x − 4y = 23 and 2x + 5y = 0. [3]
3. Four adult and three child tickets cost $73; two adult and five child tickets cost $61. Find each ticket price. [3]
4. Find the intersections of y = x + 3 and y = x² − 2x − 7. [4]
5. Solve 2x + y = 7 and xy = 6, giving both pairs clearly. [5]
6. Line y = 3x + c is tangent to y = x² − 5x + 11. Find c and the contact point. [4]

Answers
1. Same signs on y, subtract: 2x = 6 → x = 3; 3(3) + y = 11 → y = 2. Solution: x = 3, y = 2.
2. Scale to 6x − 8y = 46 and 6x + 15y = 0; subtract: −23y = 46 → y = −2; x = 5. Solution: x = 5, y = −2.
3. 4a + 3c = 73 and 4a + 10c = 122; subtract: 7c = 49 → c = 7; 2a + 35 = 61 → a = 13. Adult $13, child $7.
4. x² − 3x − 10 = 0 → (x − 5)(x + 2) = 0 → (5, 8) and (−2, 1).
5. y = 7 − 2x → x(7 − 2x) = 6 → 2x² − 7x + 6 = 0 → (2x − 3)(x − 2) = 0 → (1.5, 4) and (2, 3).
6. x² − 8x + (11 − c) = 0; Δ = 64 − 4(11 − c) = 0 → c = −5. Then (x − 4)² = 0 → x = 4, y = 7; point (4, 7).`,
  },
  {
    subject: 'Mathematics', title: 'Trigonometry and Pythagoras',
    text: `Pythagoras' theorem and trigonometry connect sides and angles in right-angled, non-right-angled, and 3D triangles in Cambridge IGCSE (0580) and O Level (4024).

Key ideas and definitions
- Hypotenuse (H): longest side opposite 90°; Opposite (O) and Adjacent (A) depend on acute angle θ.
- Angle of elevation (upwards from horizontal) equals the alternate interior angle of depression (downwards from horizontal).
- Three-figure bearing: measured clockwise from North with three digits before any decimal (e.g. 060°, 170°).

Formulas and units
- Pythagoras: a² + b² = c² (c = hypotenuse).
- SOH CAH TOA: sin θ = O ÷ H, cos θ = A ÷ H, tan θ = O ÷ A.
- Exact values: 0° (0, 1, 0); 30° (1/2, √3/2, 1/√3); 45° (√2/2, √2/2, 1); 60° (√3/2, 1/2, √3); 90° (1, 0, tan undefined) for (sin, cos, tan).
- Sine rule: a ÷ sin A = b ÷ sin B = c ÷ sin C.
- Cosine rule: a² = b² + c² − 2bc cos A; rearranged: cos A = (b² + c² − a²) ÷ (2bc).
- Area of any triangle: Area = 1/2 ab sin C.
- Units and rounding: lengths (cm, m, km) and areas (cm², m²) to 3 s.f.; angles (°) to 1 d.p.

Rule selection and 3D trigonometry
- Use Pythagoras or SOH CAH TOA only in confirmed right-angled triangles.
- Sine rule: needs an opposite side-angle pair plus one more value. Ambiguous case: since sin(180° − θ) = sin θ, sin⁻¹ can yield acute θ and obtuse 180° − θ if both fit within 180°.
- Cosine rule: use for SAS or SSS.
- 3D trigonometry: drop a perpendicular to the base plane to isolate the right-angled triangle inside a cuboid or pyramid, find the base diagonal via Pythagoras, and solve in 2D.

Worked example 1
A boat sails 14 km from harbour P on bearing 060° to Q, then 19 km on bearing 170° to R. Find (a) PR to 3 s.f. and (b) the bearing of R from P to 1 d.p.
- Back-bearing of P from Q = 060° + 180° = 240°, so angle PQR = 240° − 170° = 70°.
- (a) Cosine rule: PR² = 14² + 19² − 2(14)(19) cos 70° = 557 − 181.9547... = 375.0452...
- PR = 19.3660... ≈ 19.4 km (3 s.f.).
- (b) Sine rule (QPR is acute as PR is longest): sin(QPR) = 19 sin 70° ÷ 19.3660... = 0.92192... → QPR = 67.2097...°.
- Bearing of R from P = 060° + 67.2097...° = 127.2° (1 d.p.).

Worked example 2
Cuboid ABCDEFGH has base ABCD with AB = 12 cm, BC = 9 cm, and vertical edge CG = 8 cm. Find (a) space diagonal AG and (b) the angle AG makes with base ABCD, to 1 d.p.
- (a) Base diagonal AC = √(12² + 9²) = √225 = 15 cm.
- Right-angled triangle ACG: AG = √(15² + 8²) = √289 = 17 cm.
- (b) Angle with base is GAC: tan(GAC) = 8 ÷ 15 → GAC = 28.072...° ≈ 28.1° (1 d.p.).

Common mistakes
- Leaving a calculator in radians (RAD) instead of degrees (DEG).
- Computing b² + c² − 2bc before multiplying by cos A.
- Measuring bearings anti-clockwise or measuring depression from the vertical.
- Reusing rounded intermediate lengths in follow-up calculations.

Exam tips
- Store full calculator accuracy in memory and round only final answers.
- Draw North lines at every turning point in bearings questions.
- Sketch the isolated 2D right-angled triangle cleanly in every 3D problem.

Practice questions
1. A right-angled triangle has hypotenuse 13.5 cm and shorter side 8.1 cm. Find the third side. [2]
2. Find the exact value of sin 60° × cos 30° + tan 45°. [2]
3. From a vertical cliff 42 m high, the angle of depression of a kayak is 26°. Find the horizontal distance to the kayak, to 3 s.f. [3]
4. In triangle XYZ, XY = 11.4 cm, XZ = 8.6 cm, and angle YXZ = 52°. Find (a) the area and (b) YZ, to 3 s.f. [3]
5. In triangle LMN, LM = 9.2 cm, MN = 6.8 cm, and angle MLN = 38°. Find both possible values of angle MNL, to 1 d.p. [4]
6. A right square-based pyramid VABCD has base side 10 cm, slant edge VA = 13 cm, and apex V above base centre M. Find (a) vertical height VM to 3 s.f. and (b) angle VAM to 1 d.p. [5]

Answers
1. √(13.5² − 8.1²) = √116.64 = 10.8 cm.
2. (√3/2)(√3/2) + 1 = 3/4 + 1 = 7/4 (1.75).
3. Elevation = 26°; d = 42 ÷ tan 26° = 86.112... ≈ 86.1 m (3 s.f.).
4. (a) 1/2(11.4)(8.6) sin 52° = 38.6 cm². (b) YZ² = 11.4² + 8.6² − 2(11.4)(8.6) cos 52° = 83.201... → YZ = 9.12 cm (3 s.f.).
5. sin(MNL) = 9.2 sin 38° ÷ 6.8 = 0.83295... → 56.4° or 180° − 56.403...° = 123.6° (1 d.p.).
6. AC = 10√2 cm, AM = 5√2 cm. (a) VM = √(13² − 50) = √119 ≈ 10.9 cm (3 s.f.). (b) cos(VAM) = 5√2 ÷ 13 → VAM = 57.0° (1 d.p.).`,
  },
  {
    subject: 'Mathematics', title: 'Circle theorems',
    text: `Circle theorems establish angle and length relationships for chords, radii, tangents, and cyclic polygons. Cambridge IGCSE (0580) and O Level (4024) award separate marks for exact geometric reasons.

Key ideas and definitions
- Chord: segment joining two circumference points; a diameter passes through centre O.
- Subtended angle: angle formed by joining both ends of an arc or chord to a point.
- Tangent: line touching the circle at one point (point of contact).
- Cyclic quadrilateral: four-sided polygon with all vertices on the circumference.
- Alternate segment: region on the opposite side of a chord from a tangent-chord angle.
- Isosceles radii triangle: two radii OA = OB form an isosceles triangle with base angles OAB = OBA.

Formulas and units
- Angle sums: straight line 180°, triangle 180°, quadrilateral 360°, full turn 360°.
- Units: angles in degrees (°) to 1 d.p. if non-exact; lengths in cm or m to 3 s.f.

The eight circle theorems (exam-ready wording)
1. The angle at the centre is twice the angle at the circumference.
2. The angle in a semicircle is 90°.
3. Angles in the same segment are equal.
4. Opposite angles of a cyclic quadrilateral add up to 180°.
5. A tangent is perpendicular to the radius at the point of contact (90°).
6. Tangents from an external point to a circle are equal in length.
7. Alternate segment theorem: the angle between a tangent and a chord equals the angle in the alternate segment.
8. The perpendicular from the centre to a chord bisects the chord.

Worked example 1
Points A, B, C, D lie in order on a circle (centre O), B on major arc AC and D on minor arc AC. Obtuse AOC = 136°. Find (a) ABC, (b) ADC, and (c) OAC, with reasons.
- (a) ABC = 136° ÷ 2 = 68° (angle at the centre is twice the angle at the circumference).
- (b) ABCD is cyclic: ADC = 180° − 68° = 112° (opposite angles of a cyclic quadrilateral add up to 180°).
- (c) OA = OC (radii), so triangle OAC is isosceles: OAC = (180° − 136°) ÷ 2 = 22°.

Worked example 2
Tangents PT and PS from external point P touch a circle (centre O) at T and S with TPS = 54°. Point R lies on major arc TS. Find (a) PTS, (b) TRS, and (c) TOS, with reasons.
- (a) PT = PS (tangents from an external point are equal in length) → PTS = (180° − 54°) ÷ 2 = 63°.
- (b) TRS = 63° (alternate segment theorem).
- (c) OTP = OSP = 90° (tangent perpendicular to radius). In quadrilateral OTPS, TOS = 360° − 90° − 90° − 54° = 126° (check: 2 × 63° = 126°).

Common mistakes
- Treating OABC (vertex at centre O) as cyclic; all four vertices must lie on the circumference.
- Assuming a chord is a diameter unless told it passes through O.
- Matching the tangent-chord angle to the wrong angle in the alternate segment theorem.
- Omitting exact theorem wording or missing isosceles triangles from two radii.

Exam tips
- Mark equal radii with ticks and tangent-radius meetings with 90° squares immediately.
- State full theorem wording beside each step whenever reasons are requested.
- For chord and radius lengths, drop a perpendicular from O to form a right-angled triangle.

Practice questions
1. AB is a diameter and C lies on the circumference with CAB = 34°. Find ABC and state the theorem. [2]
2. Points P, Q, R, S lie in order on a circle; PRQ = 41° and QPS = 107°. Find (a) PSQ and (b) QRS, with reasons. [2]
3. A circle (centre O, radius 13 cm) has chord XY = 24 cm. Find the perpendicular distance from O to XY. [3]
4. TA is tangent at A. Points B, C lie on the circle (C on major arc AB), acute TAB = 48°, and AB = BC. Find ACB and BAC. [3]
5. Points A, B, C, D lie in order on a circle (centre O), C on minor arc BD and A on major arc BD. BAD = 74° and OBC = 29°. Find (a) obtuse BOD, (b) BCD, and (c) ODC. [4]
6. Tangent ET from external point E touches a circle (centre O, radius 7 cm) at T, with EO = 25 cm. Find (a) ET and (b) TEO to 1 d.p. [4]

Answers
1. ACB = 90° (angle in a semicircle is 90°); ABC = 180° − 90° − 34° = 56°.
2. (a) PSQ = 41° (angles in the same segment are equal). (b) QRS = 180° − 107° = 73° (opposite angles of a cyclic quadrilateral add up to 180°).
3. Perpendicular bisects chord → half-chord = 12 cm; distance = √(13² − 12²) = 5 cm.
4. ACB = 48° (alternate segment theorem); AB = BC (isosceles) → BAC = 48°.
5. (a) BOD = 2 × 74° = 148° (centre twice circumference). (b) BCD = 180° − 74° = 106° (cyclic quadrilateral). (c) OB = OC → OCB = 29°, OCD = 77°; OC = OD → ODC = 77°.
6. (a) OTE = 90° (tangent perpendicular to radius); ET = √(25² − 7²) = 24 cm. (b) sin(TEO) = 7 ÷ 25 → TEO = 16.3° (1 d.p.).`,
  },
  {
    subject: 'Mathematics', title: 'Vectors',
    text: `Vectors describe magnitude and direction, underpinning translations, displacements, and geometric proofs in Cambridge IGCSE (0580) and O Level (4024).

Key ideas and definitions
- Scalar: magnitude only (mass, speed, distance); Vector: magnitude and direction (displacement, velocity, force).
- Column vector notation: printed vertically with x above y in exams. In plain text here, a column vector is written (x, y), where the top entry is horizontal x-shift (+ right, − left) and bottom entry is vertical y-shift (+ up, − down).
- Position vector OP→ runs from origin O to P(x, y), giving column vector (x, y).
- Equal vectors share magnitude and direction; −a reverses direction, so BA→ = −AB→.

Formulas and notation
- Displacement: AB→ = OB→ − OA→ (end minus start); triangle law: AC→ = AB→ + BC→.
- Operations for a = (x₁, y₁), b = (x₂, y₂), scalar k: a ± b = (x₁ ± x₂, y₁ ± y₂), ka = (kx₁, ky₁).
- Magnitude: |a| = √(x² + y²) (units: coordinate units, cm, or m).
- Parallel vectors: a = kb for non-zero scalar k (k > 0 same direction; k < 0 opposite).
- Ratio division: if AP : PB = m : n on AB, then AP→ = (m ÷ (m + n)) AB→ and OP→ = OA→ + (m ÷ (m + n))(OB→ − OA→).

Collinearity and geometric proofs
- To prove A, B, and C are collinear (on one straight line), establish BOTH:
  - Parallelism: factor two vectors (e.g. AB→ and AC→) to show AC→ = k AB→.
  - Shared point: state explicitly that both share point A, so A, B, and C are collinear.

Worked example 1
Point A has position vector (2, −5) and B has position vector (8, 3). Find (a) AB→, (b) |AB→|, and (c) show c = (−9, −12) is parallel to AB→.
- (a) AB→ = OB→ − OA→ = (8 − 2, 3 − (−5)) = (6, 8).
- (b) |AB→| = √(6² + 8²) = √100 = 10 units.
- (c) −9 ÷ 6 = −1.5 and −12 ÷ 8 = −1.5 → c = −1.5 AB→.
- Being a scalar multiple of AB→, c is parallel (opposite direction, 1.5 times as long).

Worked example 2
Given OA→ = a, OB→ = b, OC→ = 2a, midpoint M of OB, and P on AB with AP : PB = 1 : 2, prove C, P, M are collinear and find CP : PM.
- OM→ = 1/2 b and AB→ = b − a.
- AP→ = 1/3(b − a) → OP→ = a + 1/3(b − a) = 2/3 a + 1/3 b.
- CP→ = OP→ − OC→ = −4/3 a + 1/3 b = 1/3(b − 4a).
- CM→ = OM→ − OC→ = 1/2 b − 2a = 1/2(b − 4a).
- Hence CP→ = (1/3 ÷ 1/2) CM→ = 2/3 CM→.
- Parallel with shared point C → C, P, M are collinear; PM→ = 1/3 CM→, so CP : PM = 2 : 1.

Common mistakes
- Computing AB→ as OA→ − OB→ instead of OB→ − OA→.
- Turning ratio AP : PB = 2 : 3 into 2/3 instead of 2/5.
- Proving parallelism without stating the shared point in collinearity proofs.
- Evaluating (−3)² as −9 instead of 9 in |a|.

Exam tips
- Write the letter route (e.g. OP→ = OA→ + AP→) before substituting a and b.
- Factor fractions so both vectors display the exact same bracket (e.g. b − 4a).
- Sketch ratios on a quick line segment to verify fractions visually.

Practice questions
1. For column vectors p = (5, −2) and q = (−3, 4), find (a) 2p − q and (b) |q|. [2]
2. Point P is (−4, 7) and PQ→ = (9, −12). Find (a) coordinates of Q and (b) length PQ. [2]
3. Show algebraically whether u = (6, −15) and v = (−10, 25) are parallel. [3]
4. In parallelogram OABC, OA→ = a, OC→ = c, and M is midpoint of BC. Express OM→ and AM→ in terms of a and c. [3]
5. R has position vector (1, 4) and S has (11, −6). Point T lies on RS with RT : TS = 3 : 2. Find OT→. [4]
6. In triangle OXY, OX→ = 3p and OY→ = 3q. A lies on OX with OA : AX = 2 : 1, B is midpoint of XY, and Y is midpoint of OC. Prove A, B, C are collinear. [5]

Answers
1. (a) (10, −4) − (−3, 4) = (13, −8). (b) |q| = √((−3)² + 4²) = 5.
2. (a) OQ→ = (−4, 7) + (9, −12) = (5, −5) → Q(5, −5). (b) PQ = √(81 + 144) = 15.
3. −10 ÷ 6 = −5/3 and 25 ÷ (−15) = −5/3 → v = −5/3 u, so parallel.
4. CM→ = 1/2 a; OM→ = c + 1/2 a; AM→ = OM→ − OA→ = c − 1/2 a.
5. RS→ = (10, −10); RT→ = 3/5(10, −10) = (6, −6); OT→ = (1, 4) + (6, −6) = (7, −2).
6. OA→ = 2p, OB→ = 3/2 p + 3/2 q, OC→ = 6q. AB→ = −1/2 p + 3/2 q = 1/2(3q − p); AC→ = 6q − 2p = 2(3q − p) = 4 AB→. Parallel with shared point A → collinear.`,
  },
  {
    subject: 'Mathematics', title: 'Probability and tree diagrams',
    text: `Probability quantifies likelihood from 0 to 1. Cambridge IGCSE (0580) and O Level (4024) test possibility space diagrams, tree diagrams (with and without replacement), Venn diagrams, and conditional probability.

Key ideas and definitions
- Probability scale: 0 ≤ P(A) ≤ 1 (0 impossible, 1 certain); write as fractions, decimals, or percentages, never ratios.
- Mutually exclusive events: cannot happen together, so P(A ∩ B) = 0.
- Independent events: one result does not affect the next (e.g. with replacement).
- Dependent (conditional) events: the first result changes the next probability (e.g. without replacement).
- Complement A': event that A does not occur.

Formulas and notation
- Equally likely outcomes: P(A) = favourable outcomes ÷ total outcomes.
- Complement: P(A') = 1 − P(A); expected frequency = n × P(A) (units: times/items in n trials).
- Mutually exclusive OR: P(A or B) = P(A) + P(B); general Venn rule: P(A ∪ B) = P(A) + P(B) − P(A ∩ B).
- Independent AND: P(A and B) = P(A) × P(B).
- Conditional probability: P(A | B) = P(A given B) = P(A ∩ B) ÷ P(B) = n(A ∩ B) ÷ n(B).
- Set notation: A ∪ B (A or B or both), A ∩ B (A and B), A' (not A).

Diagrams and combined events
- Possibility space diagrams: draw a two-way grid of all equally likely pairs (e.g. 36 cells for two dice) and count favourable outcomes.
- Tree diagrams: branches from each node sum to 1. Multiply ALONG branches (AND); add final paths DOWN (OR).
  - With replacement: second-stage probabilities stay identical (independent).
  - Without replacement: decrease denominator by 1, and decrease numerator by 1 only for the item removed (conditional).
- Shortcut: P(at least one A) = 1 − P(no A).

Worked example 1
A bag has 5 red and 3 blue counters. Two are drawn without replacement. Find P(a) both red, (b) different colours, and (c) at least one blue.
- First draw: P(R) = 5/8, P(B) = 3/8. Second draw (7 left): after R, P(R) = 4/7, P(B) = 3/7; after B, P(R) = 5/7, P(B) = 2/7.
- (a) P(R, R) = 5/8 × 4/7 = 20/56 = 5/14.
- (b) P(R, B) + P(B, R) = 15/56 + 15/56 = 30/56 = 15/28.
- (c) P(at least one blue) = 1 − 5/14 = 9/14.

Worked example 2
Among 60 students, 34 study French (F), 28 study Geography (G), and 12 study neither. Find (a) how many study both, (b) P(F ∪ G) and P(F ∩ G'), and (c) P(F | G).
- (a) n(F ∪ G) = 60 − 12 = 48; overlap n(F ∩ G) = 34 + 28 − 48 = 14.
- Venn regions: F only = 20, both = 14, G only = 14, neither = 12 (sum = 60).
- (b) P(F ∪ G) = 48/60 = 4/5 (0.8); P(F ∩ G') = 20/60 = 1/3.
- (c) Restrict to 28 Geography students: P(F | G) = 14/28 = 1/2 (0.5).

Common mistakes
- Forgetting to decrease denominator and matching numerator in without-replacement trees.
- Adding instead of multiplying along branches, or counting RB while forgetting BR.
- Putting full circle total (34) into 'F only' without subtracting the overlap.
- Using total 60 instead of n(G) = 28 in P(F | G).

Exam tips
- Verify each node's branches sum to 1 and all end-of-tree probabilities sum to 1.
- Keep unsimplified common denominators while adding paths, then simplify at the end.
- Leave exact fractions or exact decimals (or round repeating decimals to 3 s.f.).

Practice questions
1. A biased spinner lands on 1, 2, 3, or 4 with probabilities 0.15, 0.25, 0.40, and p. Find p and expected 4s in 300 spins. [2]
2. Two fair six-sided dice are rolled and added. Using a possibility space diagram, find P(sum = 9). [2]
3. Tariq catches the early bus with probability 0.7 independently each day. Over two mornings, find P(a) both and (b) exactly one. [3]
4. A box has 6 green and 4 black pens. Two are picked without replacement. Find (a) P(same colour) and (b) P(2nd green | 1st black). [4]
5. Of 45 athletes, 25 run (R), 22 swim (S), and 10 do both. Find (a) P(R ∪ S), (b) P(R' ∩ S'), and (c) P(S | R). [4]
6. A jar has 4 mint, 3 lemon, and 2 berry sweets. Three are taken without replacement. Find (a) P(all mint) and (b) P(at least one lemon). [5]

Answers
1. p = 1 − 0.80 = 0.20; expected frequency = 300 × 0.20 = 60 times.
2. 36 pairs; sum 9 from (3, 6), (4, 5), (5, 4), (6, 3) → 4/36 = 1/9.
3. (a) 0.7 × 0.7 = 0.49. (b) (0.7 × 0.3) + (0.3 × 0.7) = 0.42.
4. (a) (6/10 × 5/9) + (4/10 × 3/9) = 42/90 = 7/15. (b) 6 green left of 9 → 6/9 = 2/3.
5. Regions: R only = 15, both = 10, S only = 12, neither = 8. (a) 37/45. (b) 8/45. (c) 10/25 = 2/5 (0.4).
6. Total = 9. (a) 4/9 × 3/8 × 2/7 = 24/504 = 1/21. (b) P(no lemon) = 6/9 × 5/8 × 4/7 = 5/21 → P(at least one lemon) = 1 − 5/21 = 16/21.`,
  },
  {
    subject: 'Physics', title: 'Forces and motion',
    text: `Forces govern motion, acceleration, collisions, and stopping. This note covers kinematics graphs, Newton's laws, momentum, terminal velocity, and stopping distances for Cambridge IGCSE 0625 / O Level 5054.

Key ideas and definitions
- Scalar: magnitude only (distance, speed, mass, time, energy).
- Vector: magnitude and direction (displacement, velocity, acceleration, force, momentum, weight).
- Speed: distance per unit time. Velocity: speed in a given direction.
- Acceleration: rate of change of velocity; deceleration is negative acceleration.
- Mass: amount of matter and inertia (kg); constant everywhere. Weight: gravitational force on mass (N); varies with g.
- Momentum: mass × velocity (vector). Impulse: force × time, equal to change in momentum.

Formulas and units
- v = d/t; average speed = total distance / total time (m/s, m, s)
- a = (v − u)/t (m/s², m/s, s)
- Weight: W = mg, with g = 9.8 N/kg near Earth (N, kg, N/kg)
- Newton's second law: F = ma, where F is resultant force (N, kg, m/s²)
- Momentum: p = mv (kg m/s); Impulse: FΔt = Δp = mv − mu (N s or kg m/s)

Graphs, Newton's laws, terminal velocity and stopping distance
- Distance-time graph: gradient = speed; flat = stationary; straight slope = constant speed; upward curve = acceleration; flattening curve = deceleration.
- Speed-time graph: gradient = acceleration; flat = constant speed; area under graph = distance travelled.
- Newton's first law: rest or constant velocity continues unless a resultant force acts.
- Newton's second law: resultant force F = ma along the acceleration direction.
- Newton's third law: if A exerts a force on B, B exerts an equal, opposite force of the same type on A.
- Conservation of momentum: in a closed system (no external forces), total momentum before equals total momentum after.
- Terminal velocity: weight W accelerates a skydiver down while air resistance R increases with speed until R = W (zero resultant force, constant terminal velocity). Opening a parachute makes R > W, giving an upward resultant force and rapid deceleration until R = W again at a lower terminal velocity.
- Stopping distance = thinking + braking distance. Thinking distance increases with speed and reaction time (tiredness, alcohol, distractions). Braking distance increases with speed, mass, worn tyres/brakes, and wet/icy roads.

Worked example 1
A van accelerates uniformly from 6.0 m/s to 24.0 m/s in 12 s, then moves at 24.0 m/s for 15 s. Find (a) acceleration in the first 12 s, and (b) total distance in 27 s.
(a) a = (24.0 − 6.0)/12 = 18.0/12 = 1.5 m/s².
(b) Area under speed-time graph: d₁ = 0.5 × (6.0 + 24.0) × 12 = 180 m; d₂ = 24.0 × 15 = 360 m; total d = 180 + 360 = 540 m.

Worked example 2
A 1400 kg car at 15 m/s collides and couples with a stationary 1100 kg trailer. Find (a) combined velocity, and (b) average force on the trailer for 0.25 s contact.
(a) Momentum before = 1400 × 15 = 21 000 kg m/s; combined mass = 2500 kg; v = 21 000/2500 = 8.4 m/s.
(b) Impulse on trailer Δp = 1100 × (8.4 − 0) = 9240 kg m/s; F = 9240/0.25 = 36 960 N ≈ 3.7 × 10⁴ N (2 s.f.).

Common mistakes
- Taking area under a distance-time graph instead of a speed-time graph.
- Using applied force instead of resultant force in F = ma.
- Dropping minus signs on rebound velocities in momentum problems.
- Saying a parachute makes a skydiver move upwards (resultant force is upwards, decelerating downward motion).

Exam tips
- Check the front cover for g: Cambridge 2023–2028 papers use g = 9.8 N/kg, whereas older pre-2023 papers used 10 N/kg.
- Define a positive direction before momentum calculations and convert km or minutes to m and s first.

Practice questions
1. Distinguish between a scalar and a vector, giving one example of each. [2]
2. A cyclist covers 2.7 km in 5.0 minutes. Calculate her average speed in m/s. [2]
3. Find the weight of a 65 kg astronaut on Earth (g = 9.8 N/kg) and her mass on the Moon (g = 1.6 N/kg). [2]
4. A 1250 kg car has 4200 N driving force and 1450 N resistive force. Calculate its acceleration. [3]
5. Explain, using forces, why a skydiver slows rapidly after opening a parachute and reaches a lower constant speed. [4]
6. A 0.45 kg ball at 18 m/s hits a wall perpendicularly and rebounds at 12 m/s after 0.030 s contact. Find (a) change in momentum, and (b) average wall force. [5]

Answers
1. Scalar has magnitude only (e.g. speed); vector has magnitude and direction (e.g. velocity).
2. d = 2700 m; t = 300 s; v = 2700/300 = 9.0 m/s.
3. W = 65 × 9.8 = 637 N ≈ 640 N (2 s.f.); mass stays 65 kg.
4. Resultant F = 4200 − 1450 = 2750 N; a = 2750/1250 = 2.2 m/s².
5. Parachute increases area so air resistance exceeds weight; upward resultant force causes rapid deceleration. As speed drops, air resistance falls until it equals weight; resultant force is zero, giving lower terminal velocity.
6. Take initial direction positive (u = +18 m/s, v = −12 m/s). (a) Δp = 0.45 × (−12 − 18) = −13.5 kg m/s (14 kg m/s to 2 s.f., reversed). (b) F = −13.5/0.030 = −450 N (450 N away from wall).`,
  },
  {
    subject: 'Physics', title: 'Electricity: current, voltage and resistance',
    text: `Electric circuits transfer energy from sources to components. This note covers charge, current, e.m.f., potential difference, resistance, I-V graphs, circuit rules, potential dividers, power, and mains safety.

Key ideas and definitions
- Current (I): rate of flow of charge. Conventional current flows + to −; free electrons in metals flow − to +.
- Electromotive force (e.m.f.): electrical work done by a source moving unit charge around a complete circuit (V = J/C).
- Potential difference (p.d.): work done by unit charge passing through a component (V = J/C).
- Resistance (R): ratio of p.d. to current (R = V/I), in ohms (Ω).
- Ohm's law: current in a metallic conductor is proportional to p.d. at constant temperature.

Formulas and units
- Charge: Q = It (C, A, s); Voltage: V = W/Q (V, J, C); Resistance: R = V/I (Ω)
- Series: R = R₁ + R₂; Parallel: 1/R = 1/R₁ + 1/R₂
- Potential divider: Vout = Vin × R₂/(R₁ + R₂) or V₁/V₂ = R₁/R₂
- Power: P = IV = I²R = V²/R (W)
- Energy: E = IVt = Pt (J); 1 kWh = 1 kW × 1 h = 3.6 × 10⁶ J

Components, circuits, meters and safety
- I-V graphs (I vertical, V horizontal): ohmic resistor gives a straight line through the origin (constant R). Filament lamp curves flatter at higher V because heating raises R. Diode passes almost zero current in reverse bias and conducts sharply above ~0.6 V forward bias.
- Wire resistance: R ∝ L/A (proportional to length L, inversely proportional to area A; depends on material and temperature).
- Series: same current everywhere; p.d. splits (Vtotal = V₁ + V₂).
- Parallel: same p.d. across branches; current splits (Itotal = I₁ + I₂); combined R is smaller than the smallest branch resistor.
- Potential dividers: NTC thermistor resistance drops as temperature rises; LDR resistance drops as light intensity rises, shifting sensor share of Vin to vary Vout.
- Meters: ammeter in series (very low R); voltmeter in parallel (very high R).
- Mains safety: live-wire fuse melts if current exceeds its rating. Earthing links a metal case to earth so a fault draws huge current and blows the fuse. Double-insulated plastic casings need no earth wire.

Worked example 1
A 12 V battery feeds a 4.0 Ω resistor in series with 6.0 Ω and 12 Ω resistors in parallel. Find (a) total resistance, (b) battery current, and (c) p.d. across the parallel pair.
(a) 1/Rp = 1/6.0 + 1/12 = 3/12 → Rp = 4.0 Ω; Rtotal = 4.0 + 4.0 = 8.0 Ω.
(b) I = V/Rtotal = 12/8.0 = 1.5 A.
(c) Vp = IRp = 1.5 × 4.0 = 6.0 V.

Worked example 2
A 2.3 kW kettle runs on 230 V mains for 3.5 minutes. (a) Find current and pick a fuse (3 A, 5 A, 13 A). (b) Find energy in kJ and kWh.
(a) I = P/V = 2300/230 = 10 A → choose 13 A fuse (next rating above 10 A).
(b) t = 210 s; E = 2300 × 210 = 483 000 J = 483 kJ (480 kJ to 2 s.f.).
- In kWh: E = 2.3 × (3.5/60) = 0.134 kWh ≈ 0.13 kWh (2 s.f.).

Common mistakes
- Forgetting to invert 1/R at the end of parallel resistance calculations.
- Using tangent gradient instead of V/I at a point on a curved I-V graph.
- Placing a fuse in the neutral wire instead of the live wire.
- Using minutes with watts instead of seconds (for J) or hours and kW (for kWh).

Exam tips
- Check which axis is I and which is V before describing an I-V graph.
- On thermistor/LDR dividers, trace: stimulus changes → sensor R changes → share of total R changes → p.d. across sensor changes.

Practice questions
1. Define electromotive force (e.m.f.) and state its SI unit. [2]
2. A lamp draws 0.35 A for 4.0 minutes. Calculate the charge passing through it. [2]
3. A copper wire (1.5 m, area 0.40 mm²) has resistance 0.064 Ω. Find the resistance of a copper wire of length 3.0 m and area 0.20 mm² at the same temperature. [2]
4. Describe the I-V graph of a filament lamp and explain its shape. [3]
5. A 9.0 V battery feeds a 1.5 kΩ resistor and NTC thermistor in series. At one temperature the thermistor is 3.0 kΩ. (a) Find its p.d. (b) Explain how this p.d. changes when temperature rises. [4]
6. A 1.8 kW heater runs 2.5 h daily for 4 days at $0.24/kWh. Find (a) energy in kWh, and (b) cost. [4]

Answers
1. Electrical work done by a source moving unit charge around a complete circuit; SI unit is volt (V).
2. t = 240 s; Q = 0.35 × 240 = 84 C.
3. Length doubles (×2), area halves (×2): R = 0.064 × 4 = 0.256 Ω ≈ 0.26 Ω (2 s.f.).
4. Passes through origin and curves flatter towards V axis at higher V; larger current heats filament, raising resistance so current rises less steeply.
5. (a) Rtotal = 4.5 kΩ; Vth = 9.0 × (3.0/4.5) = 6.0 V. (b) Higher temperature lowers NTC resistance, reducing its share of total resistance, so p.d. across it falls.
6. (a) Time = 10 h; E = 1.8 × 10 = 18 kWh. (b) Cost = 18 × $0.24 = $4.32.`,
  },
  {
    subject: 'Physics', title: 'Energy, work and power',
    text: `Energy conservation links speed, height, work, efficiency, and electricity generation. Cambridge 0625 and 5054 use the energy stores-and-pathways model with g = 9.8 N/kg.

Key ideas and definitions
- Conservation of energy: energy cannot be created or destroyed, only transferred between stores; total energy in a closed system remains constant.
- Energy stores (8): kinetic, gravitational potential, elastic/strain, chemical, internal/thermal, nuclear, electrostatic, magnetic.
- Transfer pathways (4): mechanical work (force over distance), electrical work (current), heating (temperature difference), radiation (waves such as light or sound).
- Mechanical work done: energy transferred when a force moves in its own direction.
- Power: rate of doing work or transferring energy (work done per unit time).
- Efficiency: ratio of useful energy (or power) output to total energy (or power) input.

Formulas and units
- Kinetic energy: Eₖ = 1/2 mv² (J, kg, m/s)
- Gravitational potential energy change: ΔEₚ = mgΔh, using g = 9.8 N/kg (J, kg, N/kg, m)
- Mechanical work: W = Fd (J = N m, N, m)
- Power: P = W/t = ΔE/t (watts W = J/s, J, s)
- Efficiency = (useful energy output / total energy input) × 100% = (useful power output / total power input) × 100%

Conversions and electricity generation
- Falling objects and pendulums: ignoring air resistance, loss in ΔEₚ equals gain in Eₖ: mgh = 1/2 mv². Mass cancels, giving v = √(2gh). Air resistance transfers energy to thermal stores, reducing final speed.
- Non-renewable resources: fossil fuels (coal, oil, gas) and nuclear fuel. Reliable and high energy density, but finite; fossil fuels emit CO₂ (climate change) and SO₂ (acid rain), while nuclear produces long-lived radioactive waste.
- Renewable resources: solar, wind, hydroelectric, geothermal, tidal, wave, biomass. Inexhaustible with little or no operational CO₂, but wind/solar are intermittent, hydro dams flood habitats, and geothermal is location-limited.
- Power stations: thermal (fossil/biomass) stations burn fuel to boil water into high-pressure steam spinning a turbine and generator. Nuclear stations use fission heat to raise steam for the same turbine-generator stage. Hydroelectric stations release high-reservoir water through water turbines. Wind turbines use moving air to spin blades coupled to a generator.

Worked example 1
A 2.5 kg stone falls from rest off an 18 m cliff (ignore air resistance, g = 9.8 N/kg). Find (a) loss in gravitational potential energy, and (b) impact speed.
(a) ΔEₚ = mgΔh = 2.5 × 9.8 × 18 = 441 J ≈ 440 J (2 s.f.).
(b) 1/2 mv² = mgh → v = √(2gh) = √(2 × 9.8 × 18) = √352.8 = 18.78 m/s ≈ 19 m/s (2 s.f.).

Worked example 2
An electric winch lifts a 450 kg crate 14 m vertically in 25 s with 3.5 kW input (g = 9.8 N/kg). Find (a) useful work done, (b) useful output power, and (c) efficiency.
(a) W = ΔEₚ = 450 × 9.8 × 14 = 61 740 J ≈ 62 kJ (2 s.f.).
(b) Useful P = W/t = 61 740/25 = 2469.6 W ≈ 2.5 kW (2 s.f.).
(c) Efficiency = (2469.6/3500) × 100% = 70.56% ≈ 71% (2 s.f.).

Common mistakes
- Squaring 1/2 m as well as v in Eₖ = 1/2 mv², or forgetting the square root when solving for v.
- Inverting efficiency and getting a result above 100%.
- Using mass (kg) instead of weight (mg in N) for vertical lifting force in W = Fd.
- Claiming renewables cause zero environmental impact rather than no operational greenhouse emissions.

Exam tips
- Write ΔEₚ = ΔEₖ first on falling-object or pendulum problems to earn the method mark.
- Convert kW and MW to watts before multiplying by seconds, and check whether efficiency is wanted as % or decimal.

Practice questions
1. State the principle of conservation of energy. [2]
2. A cyclist pushes a bike with 85 N horizontally over 40 m. Calculate the mechanical work done. [2]
3. Calculate the kinetic energy of a 1600 kg van moving at 15 m/s. [2]
4. A 0.30 kg pendulum bob starts from rest 0.45 m above its lowest point. Ignoring air resistance, find its maximum speed (g = 9.8 N/kg). [3]
5. A geothermal plant has 120 MW thermal input and 28% efficiency. Find (a) useful electrical power output, and (b) thermal energy wasted in 1.0 minute. [4]
6. Compare wind power and coal-fired stations in terms of renewability, environmental impact, and reliability. [4]

Answers
1. Energy cannot be created or destroyed, only transferred between stores; total energy in a closed system stays constant.
2. W = Fd = 85 × 40 = 3400 J (3.4 kJ).
3. Eₖ = 1/2 × 1600 × 15² = 800 × 225 = 180 000 J = 180 kJ.
4. v = √(2gh) = √(2 × 9.8 × 0.45) = √8.82 = 2.97 m/s ≈ 3.0 m/s (2 s.f.).
5. (a) Useful P = 0.28 × 120 = 33.6 MW ≈ 34 MW (2 s.f.). (b) Wasted P = 120 − 33.6 = 86.4 MW; wasted E = 86.4 × 10⁶ × 60 = 5.184 × 10⁹ J ≈ 5.2 GJ (2 s.f.).
6. Wind is renewable, coal is non-renewable. Coal emits CO₂ (global warming) and SO₂ (acid rain); wind emits no operational greenhouse gases (but has visual/noise effects). Coal gives reliable on-demand power; wind is intermittent and weather-dependent.`,
  },
  {
    subject: 'Physics', title: 'Waves, reflection, refraction and optics',
    text: `Waves transfer energy without transferring matter. This note covers wave types, wave equations, reflection, refraction, total internal reflection, thin converging lenses, and the electromagnetic spectrum.

Key ideas and definitions
- Transverse wave: oscillations perpendicular to energy transfer (EM waves, water waves, waves on a string).
- Longitudinal wave: oscillations parallel to energy transfer, forming compressions and rarefactions (sound waves, seismic P-waves).
- Wavelength (λ): shortest distance between adjacent points in phase, e.g. crest to crest (m).
- Frequency (f): complete waves passing a point per second (Hz). Period (T): time for one oscillation (s).
- Amplitude: maximum displacement from the undisturbed rest position (m).
- Wavefront: line joining adjacent points in phase, always perpendicular to travel direction.

Formulas and units
- Wave speed: v = fλ (m/s, Hz, m); Period: T = 1/f (s, Hz)
- Refractive index: n = sin i / sin r = c/v (no unit; i in air/vacuum, r in medium)
- Critical angle: sin c = 1/n (medium-to-air boundary)
- EM wave speed in vacuum/air: c = 3.0 × 10⁸ m/s

Reflection, refraction, lenses and the electromagnetic spectrum
- Reflection: angle of incidence i equals angle of reflection r, both measured from the normal (90° to surface). A plane mirror forms a virtual, upright, same-size, laterally inverted image at equal distance behind the mirror.
- Refraction: waves change speed across a boundary. Entering an optically denser medium (or shallower water), speed and wavelength decrease while frequency stays constant, and light bends towards the normal. Entering a less dense medium, it speeds up and bends away.
- Total internal reflection (TIR): occurs when light travels from optically denser to less dense medium AND i > critical angle c. Optical fibres use repeated TIR inside glass cores for high-speed telecoms and medical endoscopes.
- Thin converging lens: parallel rays meet at principal focus F; optical centre to F is focal length f. Real images project onto a screen; virtual images cannot. Object beyond 2F: real, inverted, diminished (camera). Between F and 2F: real, inverted, magnified (projector). Inside F: virtual, upright, magnified (magnifying glass).
- Electromagnetic spectrum (increasing frequency, decreasing wavelength): radio, microwave, infrared, visible, ultraviolet, X-rays, gamma rays. All are transverse and travel at 3.0 × 10⁸ m/s in vacuum. Uses and hazards: radio (broadcasting), microwaves (satellites, cooking; internal tissue heating), infrared (heaters, remotes; burns), visible (sight, fibres), UV (sterilisation; skin cancer, eye damage), X-rays (bone imaging, security; ionising cell mutation), gamma (radiotherapy, sterilisation; severe ionisation/cancer).

Worked example 1
A transmitter emits radio waves at 6.0 × 10⁷ Hz in air (c = 3.0 × 10⁸ m/s). Find (a) period, and (b) wavelength.
(a) T = 1/(6.0 × 10⁷) = 1.67 × 10⁻⁸ s ≈ 1.7 × 10⁻⁸ s (2 s.f.).
(b) λ = c/f = (3.0 × 10⁸)/(6.0 × 10⁷) = 5.0 m.

Worked example 2
Light enters glass from air at i = 42° and refracts to r = 26°. Find (a) refractive index n, (b) speed in glass (c = 3.0 × 10⁸ m/s), and (c) critical angle c.
(a) n = sin 42°/sin 26° = 0.6691.../0.4383... = 1.5264... ≈ 1.53 (3 s.f., or 1.5 to 2 s.f.).
(b) v = c/n = (3.0 × 10⁸)/1.5264... = 1.965 × 10⁸ m/s ≈ 2.0 × 10⁸ m/s (2 s.f.).
(c) sin c = 1/1.5264... = 0.6551... → c = sin⁻¹(0.6551...) = 40.9° ≈ 41° (2 s.f.).

Common mistakes
- Measuring i and r from the surface rather than the normal.
- Saying frequency changes during refraction (frequency is fixed by the source).
- Putting the glass angle in the numerator of n = sin i / sin r.
- Leaving a calculator in radians instead of degrees.

Exam tips
- Draw rays with a ruler and arrows; use dashed lines for normals and virtual rays.
- Check that n > 1 for glass, water, or diamond; n < 1 means the ratio is inverted.

Practice questions
1. State the difference between transverse and longitudinal waves, with one example of each. [2]
2. A sound wave has frequency 850 Hz and wavelength 0.40 m. Calculate its speed. [2]
3. Water waves of wavelength 6.0 cm move at 24 cm/s in deep water, then slow to 16 cm/s in shallow water. Find (a) frequency, and (b) shallow-water wavelength. [3]
4. Diamond has refractive index 2.42. Calculate the critical angle from diamond to air. [3]
5. State the two conditions for total internal reflection, and give one use of optical fibres. [4]
6. List the seven electromagnetic spectrum regions in order of increasing frequency, and state one use and one hazard of X-rays. [4]

Answers
1. Transverse: oscillations perpendicular to energy transfer (e.g. light). Longitudinal: oscillations parallel to energy transfer (e.g. sound).
2. v = fλ = 850 × 0.40 = 340 m/s.
3. (a) f = 24/6.0 = 4.0 Hz. (b) Frequency stays 4.0 Hz; λ = 16/4.0 = 4.0 cm.
4. sin c = 1/2.42 = 0.4132 → c = 24.4° (24° to 2 s.f.).
5. Conditions: light moves from optically denser to less dense medium, AND i > critical angle c. Use: medical endoscopes (or fibre-optic telecoms).
6. Radio, microwave, infrared, visible, ultraviolet, X-rays, gamma rays. Use: medical bone imaging. Hazard: ionising radiation causing cell/DNA damage and cancer.`,
  },
  {
    subject: 'Physics', title: 'Electromagnetism and transformers',
    text: `Electric currents create magnetic fields, magnetic fields push on currents, and changing magnetic fields induce voltages. These effects power motors, generators, and national grids.

Key ideas and definitions
- Magnetic field: region where a magnetic pole experiences a force; lines point North to South outside a magnet, closer lines meaning stronger field.
- Right-hand grip rule (straight wire): thumb = conventional current; curled fingers = circular field direction.
- Right-hand grip rule (solenoid): curled fingers = conventional current in coils; thumb = North pole (uniform field inside, bar-magnet pattern outside).
- Electromagnet: solenoid with a soft-iron core (magnetises and demagnetises easily). Strengthened by higher current, more turns, or a soft-iron core.
- Motor effect: force on a current-carrying wire perpendicular to a magnetic field (zero if parallel).
- Electromagnetic induction: cutting magnetic field lines or changing magnetic flux through a coil induces an e.m.f. (and current if circuit is closed).
- Lenz's law: induced current direction always opposes the change producing it (conservation of energy).

Formulas and units
- Turns ratio: Vₚ/Vₛ = Nₚ/Nₛ (volts V, turns dimensionless)
- Ideal transformer power: VₚIₚ = VₛIₛ (W, V, A)
- Cable heating power loss: Ploss = I²R (W, A, Ω)

Motors, generators, transformers and transmission
- Fleming's left-hand rule (motors): mutually perpendicular left-hand fingers: Thumb = Motion/Force, First finger = Field (N→S), seCond finger = conventional Current (+→−).
- DC motor: opposite forces on opposite sides of a coil produce a turning moment. A split-ring commutator reverses coil current every half turn (when vertical) so rotation continues one way. Turning force rises with higher current, stronger magnet, more turns, or a soft-iron core.
- Induced e.m.f. rises with faster relative motion, stronger magnet, or more coil turns.
- AC generator: rotating coil connects via slip rings and carbon brushes, producing alternating e.m.f. (maximum when coil is horizontal cutting lines fastest; zero when vertical). Doubling rotation speed doubles both peak e.m.f. and frequency.
- Transformers: primary and secondary coils share a laminated soft-iron core (soft iron channels changing flux; laminations reduce eddy currents). Works on AC only (steady DC gives constant flux, zero induced e.m.f.). Step-up: Nₛ > Nₚ (Vₛ > Vₚ); step-down: Nₛ < Nₚ (Vₛ < Vₚ).
- High-voltage transmission: for fixed power P = IV, stepping up voltage lowers current I. Since Ploss = I²R, raising voltage 10× cuts current by 10 and slashes cable loss 100×.

Worked example 1
A step-down transformer has 1200 primary turns and 75 secondary turns on 240 V AC, supplying 3.2 A to a lamp. Assuming 100% efficiency, find (a) secondary voltage, and (b) primary current.
(a) Vₛ = 240 × (75/1200) = 240/16 = 15 V.
(b) Iₚ = (VₛIₛ)/Vₚ = (15 × 3.2)/240 = 48/240 = 0.20 A.

Worked example 2
A station transmits 4.0 MW along cables of total resistance 8.0 Ω. Find cable heat loss at (a) 20 kV, and (b) 200 kV.
(a) At 20 000 V: I₁ = (4.0 × 10⁶)/(2.0 × 10⁴) = 200 A; Ploss = 200² × 8.0 = 320 000 W = 320 kW.
(b) At 200 000 V: I₂ = (4.0 × 10⁶)/(2.0 × 10⁵) = 20 A; Ploss = 20² × 8.0 = 3200 W = 3.2 kW (100× smaller).

Common mistakes
- Using the right hand instead of left hand for motors, or electron flow instead of conventional current.
- Confusing split-ring commutators (DC motor) with slip rings (AC generator).
- Using V²/R with transmission voltage for cable loss instead of I²R.
- Claiming step-up transformers create energy (current falls proportionally so output power cannot exceed input).

Exam tips
- In transformer explanations, trace every step: AC in primary → alternating magnetic field in soft-iron core → changing flux cuts secondary → alternating e.m.f. induced.
- Specify "soft iron" (temporary magnet), never steel, for electromagnet and transformer cores.

Practice questions
1. State two ways to increase the strength of an electromagnet. [2]
2. A horizontal wire carries conventional current left to right in a vertically downward magnetic field. Use Fleming's left-hand rule to state the force direction. [2]
3. Explain the role of the split-ring commutator in a DC motor. [3]
4. Explain why a transformer does not work with a steady DC battery. [3]
5. An ideal step-up transformer raises 11 kV to 275 kV. Primary has 400 turns and 50 A. Find (a) secondary turns, and (b) secondary current. [4]
6. A coil rotates steadily in an AC generator. Explain how the e.m.f.-time graph changes if rotation speed doubles. [4]

Answers
1. Any two: increase current; add more coil turns; insert a soft-iron core.
2. First finger down (field), second finger right (current) → thumb points into the page.
3. It reverses coil current every half turn (when vertical) so forces on the sides swap together, keeping the turning moment in the same direction for continuous rotation.
4. Steady DC produces a constant magnetic field; with no changing flux in the secondary coil, no e.m.f. is induced.
5. (a) Nₛ = 400 × (275/11) = 400 × 25 = 10 000 turns. (b) Iₛ = (11 × 50)/275 = 2.0 A.
6. Peak e.m.f. doubles (field lines cut twice as fast) and frequency doubles (period halves, twice as many cycles per second).`,
  },
  {
    subject: 'Physics', title: 'Nuclear physics and radioactivity',
    text: `Unstable nuclei emit ionising radiation to become more stable. This note covers nuclide notation, radiation properties, field deflection, decay equations, half-life with background subtraction, fission, fusion, uses, and safety.

Key ideas and definitions
- Nuclide notation (e.g. ²³⁸₉₂U): proton/atomic number Z (bottom) = protons; nucleon/mass number A (top) = protons + neutrons; neutrons N = A − Z.
- Isotopes: atoms of the same element with equal proton number Z but different neutron numbers (different A); same chemistry, different stability.
- Radioactive decay is random (unpredictable per nucleus) and spontaneous (unaffected by temperature, pressure, or chemical state).
- Background radiation: constant ambient radiation from radon gas (largest natural source), rocks/buildings, cosmic rays, food/drink, and medical sources.
- Half-life (t½): average time for half the unstable nuclei to decay, or for activity/corrected count rate to halve. Activity unit: becquerel (1 Bq = 1 decay/s).

Formulas and units
- Neutrons: N = A − Z; Corrected count rate = measured rate − background rate
- Alpha decay: A drops by 4, Z drops by 2, emitting ⁴₂He
- Beta-minus decay: neutron becomes proton + electron (⁰₋₁e); A unchanged, Z rises by 1
- Gamma emission: EM wave γ released; A and Z unchanged
- Activity after n half-lives: Aₙ = A₀/2ⁿ

Radiation properties, fields, fission vs fusion, uses and safety
- Alpha (α, ⁴₂He): +2 charge, heavy, strongly ionising, stopped by paper or 3–5 cm air.
- Beta (β⁻, ⁰₋₁e from nucleus): −1 charge, light, moderately ionising, stopped by 3–5 mm aluminium.
- Gamma (γ, EM wave): 0 charge, 0 mass, weakly ionising, greatly reduced by thick lead or metres of concrete.
- Deflection: in electric fields, α deflects slightly towards negative plate, β strongly towards positive plate (tiny mass), γ undeflected. In magnetic fields, α and β deflect opposite ways (Fleming's left-hand rule; β moves opposite to conventional current), γ undeflected.
- Nuclear fission: heavy nucleus (e.g. ²³⁵₉₂U) absorbs a slow neutron, splitting into two lighter daughter nuclei + 2–3 neutrons + large energy (chain reaction).
- Nuclear fusion: light nuclei (e.g. hydrogen isotopes) fuse at extreme temperature/pressure into a heavier nucleus (helium), releasing huge energy (powers stars).
- Uses and safety: smoke detectors (α, strongly ionising, short range); foil/paper thickness gauges (β, partial absorption); medical tracers (short half-life γ); radiotherapy (focused γ); carbon-14 dating (β). Handle with long tongs, lead-lined boxes, short exposure, point away, wear film badges.

Worked example 1
(a) Radium-226 (²²⁶₈₈Ra) emits an alpha particle to form radon (Rn). Write the balanced equation and find radon's neutrons. (b) Carbon-14 (¹⁴₆C) undergoes beta-minus decay to nitrogen (N). Write the equation.
(a) ²²⁶₈₈Ra → ²²²₈₆Rn + ⁴₂He (222 + 4 = 226; 86 + 2 = 88). Neutrons = 222 − 86 = 136.
(b) ¹⁴₆C → ¹⁴₇N + ⁰₋₁e (14 + 0 = 14; 7 − 1 = 6).

Worked example 2
Background rate is 24 counts/min. With a source nearby, a GM tube reads 344 counts/min, falling to 64 counts/min after 36 minutes. Find (a) half-life, and (b) measured reading after a further 24 minutes.
(a) Corrected: 344 − 24 = 320 counts/min; after 36 min: 64 − 24 = 40 counts/min.
- Halvings: 320 → 160 → 80 → 40 (3 half-lives). Half-life = 36/3 = 12 minutes.
(b) Further 24 min = 2 half-lives: 40 → 20 → 10 counts/min (corrected). Measured = 10 + 24 = 34 counts/min.

Common mistakes
- Forgetting to subtract background before halving, or to add it back for a measured reading.
- Decreasing Z by 1 in beta-minus decay instead of increasing Z by 1.
- Saying lead completely stops gamma rather than greatly reduces it.
- Thinking beta particles come from electron shells instead of the nucleus.

Exam tips
- From a decay graph, subtract background first, then check two halvings (e.g. 80→40 and 40→20) to verify half-life.
- Check top (A) and bottom (Z) totals balance across the arrow.

Practice questions
1. Define isotopes in terms of subatomic particles. [2]
2. State the numbers of protons, neutrons, and electrons in a neutral cobalt-60 (⁶⁰₂₇Co) atom. [2]
3. Thorium-234 (²³⁴₉₀Th) decays by beta-minus to protactinium (Pa), which decays by beta-minus to uranium (U). Write both balanced equations. [3]
4. A sample has initial corrected activity 480 Bq and half-life 6.0 hours. Find its corrected activity after 24 hours. [3]
5. Background rate is 18 counts/s. With a source present, the reading is 210 counts/s, dropping to 42 counts/s after 45 minutes. Calculate the half-life. [4]
6. Explain why a long half-life beta emitter monitors aluminium foil thickness rather than an alpha or gamma emitter. [4]

Answers
1. Atoms of the same element with the same number of protons but different numbers of neutrons.
2. Protons = 27; neutrons = 60 − 27 = 33; electrons = 27.
3. ²³⁴₉₀Th → ²³⁴₉₁Pa + ⁰₋₁e; then ²³⁴₉₁Pa → ²³⁴₉₂U + ⁰₋₁e.
4. Half-lives = 24/6.0 = 4; activity = 480/2⁴ = 480/16 = 30 Bq.
5. Corrected: 210 − 18 = 192 counts/s; 42 − 18 = 24 counts/s. Halvings: 192 → 96 → 48 → 24 (3 half-lives). Half-life = 45/3 = 15 minutes.
6. Alpha is fully blocked by thin foil; gamma passes through with little absorption; beta is partially absorbed so count rate tracks thickness. Long half-life ensures count-rate changes reflect thickness rather than rapid source decay.`,
  },
  {
    subject: 'Chemistry', title: 'The mole and calculations',
    text: `Stoichiometry links balanced equations to masses, gas volumes, and solution concentrations using one consistent three-step mole ratio method.

Key ideas and definitions
- Mole (mol): amount of substance containing 6.02 × 10²³ particles (atoms, molecules, ions, or formula units), the Avogadro constant (Nₐ).
- Relative atomic mass (Aᵣ): average mass of naturally occurring atoms of an element on a scale where carbon-12 has mass 12.
- Relative molecular/formula mass (Mᵣ): sum of Aᵣ of all atoms in a formula (no units).
- Standard Cambridge Aᵣ: H=1, C=12, N=14, O=16, Na=23, Mg=24, Al=27, S=32, Cl=35.5, K=39, Ca=40, Fe=56, Cu=64, Zn=65.
- Limiting reactant: completely consumed first and controls maximum product yield; the other reactant is in excess.
- Empirical formula: simplest whole-number ratio of atoms. Molecular formula: actual number of each atom per molecule.

Formulas and units
- Moles: n = mass (g) ÷ Mᵣ; particles = n × 6.02 × 10²³
- Gas volume at r.t.p.: V (dm³) = n × 24 (1 dm³ = 1000 cm³)
- Concentration: c (mol/dm³) = n ÷ V (dm³); mass conc. (g/dm³) = mass ÷ V = c × Mᵣ
- Percentage yield = (actual ÷ theoretical) × 100%
- Percentage purity = (pure mass ÷ impure sample mass) × 100%

Three-step mole ratio and formula method
- Step 1: Convert known mass, gas volume, or solution concentration and volume into moles.
- Step 2: Apply the balanced-equation mole ratio to find moles of the target substance.
- Step 3: Convert target moles to mass, gas volume, or concentration.
- Empirical formula: divide each element's mass or % by Aᵣ, divide by the smallest value, and scale to whole numbers; multiply by (Mᵣ ÷ empirical mass) for molecular formula.

Worked example 1
1.44 g of Mg reacts with 50.0 cm³ of 1.60 mol/dm³ HCl. Find the limiting reactant and volume of H₂ at r.t.p.
Mg(s) + 2HCl(aq) → MgCl₂(aq) + H₂(g)
1. n(Mg) = 1.44 ÷ 24 = 0.0600 mol; n(HCl) = 1.60 × (50.0 ÷ 1000) = 0.0800 mol.
2. Ratio Mg : HCl = 1 : 2, so 0.0600 mol Mg needs 0.120 mol HCl; only 0.0800 mol is present, so HCl is limiting and Mg is in excess.
3. Ratio HCl : H₂ = 2 : 1, so n(H₂) = 0.0800 ÷ 2 = 0.0400 mol.
4. V(H₂) = 0.0400 × 24 = 0.960 dm³ (960 cm³).

Worked example 2
2.80 g of impure Na₂CO₃ is dissolved to make 250.0 cm³ of solution. A 25.0 cm³ portion requires 20.0 cm³ of 0.250 mol/dm³ HCl for neutralisation. Find percentage purity.
Na₂CO₃(aq) + 2HCl(aq) → 2NaCl(aq) + H₂O(l) + CO₂(g)
1. n(HCl) = 0.250 × 0.0200 = 0.00500 mol.
2. Ratio 1 : 2 gives n(Na₂CO₃) in 25.0 cm³ = 0.00250 mol.
3. In 250.0 cm³: n(Na₂CO₃) = 0.00250 × 10 = 0.0250 mol.
4. Mᵣ(Na₂CO₃) = 2(23) + 12 + 3(16) = 106; pure mass = 0.0250 × 106 = 2.65 g.
5. % purity = (2.65 ÷ 2.80) × 100% = 94.6%.

Common mistakes
- Forgetting to divide cm³ by 1000 to obtain dm³.
- Using the excess reactant instead of the limiting reactant.
- Including equation balancing numbers inside Mᵣ.
- Omitting the titration scaling factor (250 ÷ 25 = 10).

Exam tips
- Always write the balanced equation first and check stoichiometric ratios.
- Keep full calculator precision and round only the final answer to 3 s.f.
- Check sanity: % yield and % purity cannot exceed 100%.

Practice questions
1. Define the mole and state the Avogadro constant. [2]
2. Calculate Mᵣ of Al₂(SO₄)₃ and the moles in 17.1 g. [2]
3. A KOH solution has concentration 0.450 mol/dm³. Find its concentration in g/dm³ and the mass of KOH in 200 cm³. [3]
4. A compound has 54.55% C, 9.09% H, 36.36% O by mass and Mᵣ = 88. Find its empirical and molecular formulae. [4]
5. Fe₂O₃(s) + 3CO(g) → 2Fe(l) + 3CO₂(g). From 40.0 g Fe₂O₃ with excess CO, 23.8 g Fe is obtained. Calculate % yield. [4]
6. Find the volume of CO₂ (cm³ at r.t.p.) when 3.50 g CaCO₃ reacts with 50.0 cm³ of 1.20 mol/dm³ HNO₃: CaCO₃ + 2HNO₃ → Ca(NO₃)₂ + H₂O + CO₂. [4]

Answers
1. Amount of substance containing 6.02 × 10²³ particles [1]; Nₐ = 6.02 × 10²³ particles/mol [1].
2. Mᵣ = 2(27) + 3(32 + 64) = 342 [1]; n = 17.1 ÷ 342 = 0.0500 mol [1].
3. Mᵣ(KOH) = 39 + 16 + 1 = 56 [1]; conc. = 0.450 × 56 = 25.2 g/dm³ [1]; mass = 25.2 × 0.200 = 5.04 g [1].
4. Moles: C = 54.55÷12 = 4.546, H = 9.09÷1 = 9.09, O = 36.36÷16 = 2.273 [1]; divide by 2.273 → 2 : 4 : 1 [1]; empirical formula C₂H₄O (mass 44) [1]; 88÷44 = 2 → molecular formula C₄H₈O₂ [1].
5. Mᵣ(Fe₂O₃) = 160; n = 40.0÷160 = 0.250 mol [1]; theoretical n(Fe) = 0.500 mol [1]; theoretical mass = 0.500 × 56 = 28.0 g [1]; % yield = (23.8÷28.0) × 100% = 85.0% [1].
6. Mᵣ(CaCO₃) = 100; n(CaCO₃) = 0.0350 mol; n(HNO₃) = 1.20 × 0.0500 = 0.0600 mol [1]; needs 0.0700 mol HNO₃ so HNO₃ is limiting [1]; n(CO₂) = 0.0300 mol [1]; V = 0.0300 × 24 = 0.720 dm³ = 720 cm³ [1].`,
  },
  {
    subject: 'Chemistry', title: 'Acids, bases and salts',
    text: `Acids, bases, and salts connect proton-transfer definitions, oxide classification, salt solubility rules, laboratory preparation methods, and qualitative gas tests.

Key ideas and definitions
- Brønsted-Lowry acid: proton (H⁺) donor. Brønsted-Lowry base: proton (H⁺) acceptor. Alkali: soluble base releasing OH⁻ ions in water.
- Strong acid: completely dissociates in aqueous solution (HCl, H₂SO₄, HNO₃). Weak acid: partially dissociates reversibly (CH₃COOH ⇌ CH₃COO⁻ + H⁺).
- pH scale (0–14): acidic < 7, neutral = 7, alkaline > 7.
- Indicators: litmus (red acid, blue alkali); thymolphthalein (colourless acid/neutral, blue alkali); methyl orange (red acid, yellow alkali); universal indicator (red pH 1–2, orange/yellow 3–6, green 7, blue 8–11, violet 12–14).

Formulas and units
- Acid + reactive metal → salt + H₂
- Acid + metal oxide/hydroxide → salt + H₂O
- Acid + metal carbonate → salt + H₂O + CO₂
- Ionic neutralisation: H⁺(aq) + OH⁻(aq) → H₂O(l)
- Titration: n (mol) = c (mol/dm³) × V (dm³), 1 dm³ = 1000 cm³

Oxides, solubility, salt preparation, and gas tests
- Oxides: basic (metal oxides, e.g. MgO, CuO); acidic (non-metal oxides, e.g. SO₂, CO₂); amphoteric (Al₂O₃, ZnO react with both acids and alkalis); neutral (CO, NO, H₂O).
- Solubility rules: all Na⁺, K⁺, NH₄⁺, NO₃⁻ salts are soluble; chlorides soluble except AgCl, PbCl₂; sulfates soluble except BaSO₄, PbSO₄, CaSO₄; carbonates and hydroxides insoluble except Na⁺, K⁺, NH₄⁺ (Ca(OH)₂ sparingly soluble).
- Three salt preparation methods:
  - Excess insoluble base/carbonate/metal + warm acid → filter excess solid → heat filtrate to crystallisation point → cool → filter, rinse with cold distilled water, pat dry.
  - Titration (Group I/ammonium soluble salts): pipette alkali + indicator, add acid from burette to endpoint, repeat without indicator using exact volumes, evaporate and crystallise.
  - Precipitation (insoluble salts): mix two aqueous solutions containing the required ions → filter precipitate → wash with distilled water → dry.
- Gas tests: H₂ pops with a lighted splint; CO₂ turns limewater milky; O₂ relights a glowing splint; NH₃ turns damp red litmus blue; Cl₂ bleaches damp litmus paper white.

Worked example 1
Describe how to prepare pure, dry CuSO₄·5H₂O crystals from CuO and dilute H₂SO₄, and explain why Cu metal cannot be used.
Equation: CuO(s) + H₂SO₄(aq) → CuSO₄(aq) + H₂O(l).
1. Warm dilute H₂SO₄ and stir in excess black CuO until unreacted solid remains (all acid neutralised).
2. Filter off excess CuO to collect blue CuSO₄(aq) filtrate.
3. Heat filtrate to crystallisation point, leave to cool so blue crystals form, then filter, rinse with cold distilled water, and pat dry between filter papers.
4. Copper metal does not react with dilute H₂SO₄ because Cu is below H in the reactivity series.

Worked example 2
25.0 cm³ of 0.400 mol/dm³ KOH(aq) is titrated with 0.250 mol/dm³ H₂SO₄(aq) to make K₂SO₄. Find the acid volume needed and state how to obtain dry crystals.
2KOH(aq) + H₂SO₄(aq) → K₂SO₄(aq) + 2H₂O(l); ionic: H⁺(aq) + OH⁻(aq) → H₂O(l).
1. n(KOH) = 0.400 × 0.0250 = 0.0100 mol.
2. Ratio 2 : 1 gives n(H₂SO₄) = 0.00500 mol.
3. V(H₂SO₄) = 0.00500 ÷ 0.250 = 0.0200 dm³ = 20.0 cm³.
4. Repeat mixing 25.0 cm³ KOH and 20.0 cm³ H₂SO₄ without indicator to avoid contamination, heat to crystallisation point, cool, filter, and dry.

Common mistakes
- Confusing acid strength (degree of dissociation) with concentration (mol/dm³).
- Evaporating hydrated salts completely to dryness (destroys water of crystallisation).
- Forgetting to repeat titrations without indicator.
- Writing limewater turns colourless instead of milky/cloudy for CO₂.

Exam tips
- Check salt solubility first to select excess-solid, titration, or precipitation.
- Memorise the two amphoteric oxides (Al₂O₃, ZnO) and three insoluble sulfates (BaSO₄, PbSO₄, CaSO₄).
- Include state symbols in precipitation ionic equations, marking the precipitate (s).

Practice questions
1. Define a Brønsted-Lowry acid and contrast strong and weak acids. [2]
2. Give the colours of thymolphthalein and methyl orange in NaOH(aq). [2]
3. Classify SO₂, MgO, ZnO, and CO as acidic, basic, amphoteric, or neutral. [2]
4. Write symbol and ionic equations for mixing BaCl₂(aq) and Na₂SO₄(aq), and state how to isolate the pure dry precipitate. [3]
5. ZnCO₃ reacts with dilute HCl. Give the balanced equation with state symbols, name the gas, and state its test and observation. [4]
6. Find the volume of 0.150 mol/dm³ H₂SO₄ required to neutralise 25.0 cm³ of 0.300 mol/dm³ NaOH, and explain why indicator is omitted when repeating. [4]

Answers
1. Proton (H⁺) donor [1]. Strong acid dissociates completely in water; weak acid dissociates only partially [1].
2. Thymolphthalein: blue [1]; methyl orange: yellow [1].
3. SO₂ acidic, MgO basic, ZnO amphoteric, CO neutral (all four [2], two or three [1]).
4. BaCl₂(aq) + Na₂SO₄(aq) → BaSO₄(s) + 2NaCl(aq) [1]; Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s) [1]; filter, wash with distilled water, and dry [1].
5. ZnCO₃(s) + 2HCl(aq) → ZnCl₂(aq) + H₂O(l) + CO₂(g) [2]; carbon dioxide [1]; bubble into limewater, turns milky [1].
6. 2NaOH + H₂SO₄ → Na₂SO₄ + 2H₂O [1]; n(NaOH) = 0.00750 mol, n(H₂SO₄) = 0.00375 mol [1]; V = 0.00375÷0.150 = 0.0250 dm³ = 25.0 cm³ [1]; prevents indicator contaminating the salt [1].`,
  },
  {
    subject: 'Chemistry', title: 'Atomic structure and bonding',
    text: `Subatomic structure determines electronic configuration, which governs how atoms form ionic, covalent, giant covalent, and metallic structures and explains their melting points and electrical conductivity.

Key ideas and definitions
- Subatomic particles: proton (charge +1, relative mass 1), neutron (0, mass 1), electron (−1, mass 1/1840).
- Proton/atomic number (Z): number of protons. Nucleon/mass number (A): protons + neutrons.
- Isotopes: atoms of the same element with the same number of protons but different numbers of neutrons; identical chemical properties because they have the same electronic configuration.
- Electronic configuration (up to Z=20): shells fill 2,8,8,2 (e.g. Ca is 2,8,8,2). Group number = outer-shell electrons; period number = occupied shells.

Formulas and units
- Neutrons = A − Z
- Electrons: neutral atom = Z; cation Mⁿ⁺ = Z − n; anion Xⁿ⁻ = Z + n
- Relative atomic mass: Aᵣ = Σ(isotope mass × % abundance) ÷ 100 (no units)

Structure, bonding, and physical properties
- Ionic bonding: strong electrostatic attraction between oppositely charged ions formed by electron transfer from metal to non-metal. Giant ionic lattice gives high melting/boiling points; conducts electricity when molten or aqueous (mobile ions), not when solid (fixed ions).
- Covalent bonding: shared pairs of electrons between non-metals. Simple molecular substances (CO₂, CH₄, H₂O) have strong covalent bonds inside molecules but weak intermolecular forces between molecules → low melting/boiling points and no electrical conduction (no mobile ions or delocalised electrons).
- Giant covalent structures:
  - Diamond: each C forms 4 covalent bonds in a rigid tetrahedral lattice → very hard, high m.p., non-conductor.
  - Graphite: each C forms 3 covalent bonds in hexagonal layers; weak forces between layers allow sliding (soft lubricant); 1 delocalised electron per C conducts electricity along layers.
  - Silicon(IV) oxide (SiO₂): giant tetrahedral lattice (Si bonded to 4 O, O to 2 Si) → hard, high m.p., non-conductor like diamond.
- Metallic bonding: lattice of positive metal ions in a sea of delocalised electrons; strong electrostatic attraction gives high m.p., sliding ion layers make metals malleable and ductile, and mobile delocalised electrons conduct heat and electricity.

Worked example 1
Element X has two isotopes: ⁶⁹X (60.0%) and ⁷¹X (40.0%). Calculate Aᵣ(X), and find the protons, neutrons, electrons, and electronic configuration of ²⁷₁₃Al³⁺.
1. Aᵣ(X) = ((69 × 60.0) + (71 × 40.0)) ÷ 100 = (4140 + 2840) ÷ 100 = 69.8.
2. For ²⁷₁₃Al³⁺: Z = 13 → 13 protons.
3. Neutrons = 27 − 13 = 14.
4. Neutral Al has 13 electrons (2,8,3); losing 3 electrons gives 10 electrons, configuration 2,8.

Worked example 2
Explain the melting points and conductivity of MgO (m.p. 2852 °C), CO₂ (sublimes −78 °C), and SiO₂ (m.p. 1710 °C).
1. MgO: Mg (2,8,2) transfers 2 electrons to O (2,6) forming Mg²⁺ and O²⁻ (both 2,8). High energy is needed to overcome strong electrostatic attractions in the giant ionic lattice (very high m.p.). Molten MgO conducts via mobile ions.
2. CO₂: simple molecular (O=C=O). Strong C=O bonds lie inside molecules, but only weak intermolecular forces act between molecules, needing little energy to overcome. Neutral molecules with no delocalised electrons cannot conduct.
3. SiO₂: giant covalent lattice. Melting requires breaking many strong covalent bonds throughout the lattice (very high m.p.); all outer electrons are localised in bonds, so it does not conduct.

Common mistakes
- Claiming covalent bonds break when simple molecular substances melt or boil (only weak intermolecular forces are overcome).
- Saying molten ionic compounds conduct via free electrons instead of mobile ions.
- Stating isotopes have identical chemical properties due to mass rather than electronic configuration.
- Describing forces within graphite layers as weak instead of strong covalent bonds.

Exam tips
- Always name the structure type first (giant ionic, simple molecular, giant covalent, metallic) before linking to properties.
- Name the charge carriers explicitly: delocalised electrons (metals, graphite) vs mobile ions (molten/aqueous ionic).
- Ensure total ionic charges balance to zero when writing formulae (e.g. Al₂O₃).

Practice questions
1. State the relative mass and charge of a proton, neutron, and electron. [2]
2. Calcium has Z=20, A=40. Give the protons, neutrons, electrons, and electronic configuration of Ca²⁺. [2]
3. Boron is 20.0% ¹⁰B and 80.0% ¹¹B. Calculate Aᵣ(B) and explain why both isotopes react identically. [3]
4. Explain why solid NaCl does not conduct electricity whereas molten NaCl does. [3]
5. Compare the bonding and electrical conductivity of diamond and graphite. [4]
6. Describe metallic bonding in aluminium and explain why it is malleable and conducts electricity. [4]

Answers
1. Proton: mass 1, +1; neutron: mass 1, 0; electron: mass 1/1840, −1 (all three [2], two [1]).
2. 20 protons, 20 neutrons, 18 electrons [1]; configuration 2,8,8 [1].
3. Aᵣ = ((10 × 20.0) + (11 × 80.0)) ÷ 100 = 10.8 [2]. Same protons and electrons give identical electronic configuration (2,3) [1].
4. Giant ionic lattice [1]; ions are fixed in solid [1], but mobile in molten NaCl to carry charge [1].
5. Both are giant covalent carbon structures [1]. Diamond: 4 bonds per C, no delocalised electrons, non-conductor [1]. Graphite: 3 bonds per C in layers [1], 1 delocalised electron per C moves to conduct [1].
6. Lattice of positive Al³⁺ ions in a sea of delocalised electrons with strong electrostatic attraction [2]. Ion layers slide without breaking metallic bonding (malleable) [1]; delocalised electrons move freely to carry charge [1].`,
  },
  {
    subject: 'Chemistry', title: 'Electrolysis',
    text: `Electrolysis decomposes molten or aqueous ionic compounds using electricity, enabling aluminium extraction, brine processing, copper refining, and electroplating.

Key ideas and definitions
- Electrolysis: breakdown of a molten or aqueous ionic compound by passing electricity.
- Electrolyte: molten or aqueous ionic compound conducting via mobile ions and decomposing.
- Inert electrodes (graphite, platinum): conduct electricity without reacting chemically.
- Anode: positive electrode attracting anions; oxidation (loss of electrons) occurs.
- Cathode: negative electrode attracting cations; reduction (gain of electrons) occurs.
- OIL RIG: Oxidation Is Loss, Reduction Is Gain of electrons. Electrons flow externally anode → cathode; ions carry charge in the electrolyte.

Formulas and units
- Molten PbBr₂: cathode Pb²⁺ + 2e⁻ → Pb; anode 2Br⁻ → Br₂ + 2e⁻
- Aqueous H₂ cathode: 2H⁺(aq) + 2e⁻ → H₂(g)
- Concentrated halide anode: 2Cl⁻(aq) → Cl₂(g) + 2e⁻
- Aqueous O₂ anode: 4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻
- Aluminium extraction: cathode Al³⁺ + 3e⁻ → Al; anode 2O²⁻ → O₂ + 4e⁻
- Stoichiometry: n = mass ÷ Mᵣ; gas volume at r.t.p. V (dm³) = n × 24

Selective discharge, copper cells, electroplating, and aluminium extraction
- Molten binary salts have two ion types: metal at cathode, non-metal at anode (molten PbBr₂ gives silvery lead and brown Br₂ vapour).
- Aqueous selective discharge (water supplies H⁺ and OH⁻):
  - Cathode: metals below H (Cu²⁺, Ag⁺) form metal; for more reactive metals (K⁺, Na⁺, Ca²⁺, Mg²⁺, Al³⁺, Zn²⁺), H⁺ discharges as H₂.
  - Anode: concentrated halides (Cl⁻, Br⁻, I⁻) form halogens; dilute halides, SO₄²⁻, or NO₃⁻ discharge OH⁻ to form O₂ + H₂O.
- Concentrated NaCl(aq) (brine): cathode H₂, anode Cl₂, remaining Na⁺ and OH⁻ form alkaline NaOH(aq).
- Aqueous CuSO₄: graphite electrodes give pink-brown Cu at cathode, O₂ at anode, fading blue colour, leaving H₂SO₄. Active copper electrodes (refining): impure Cu anode dissolves (Cu → Cu²⁺ + 2e⁻), pure Cu coats cathode (Cu²⁺ + 2e⁻ → Cu), blue colour stays constant.
- Electroplating: object = cathode, plating metal = anode, electrolyte = aqueous ions of plating metal (prevents corrosion, improves appearance).
- Aluminium extraction: purified bauxite (Al₂O₃) dissolves in molten cryolite to lower melting point/operating temperature and improve conductivity. Hot O₂ burns carbon anodes (C + O₂ → CO₂), requiring regular replacement.

Worked example 1
Predict products, half-equations, and pH change for electrolysing concentrated NaCl(aq) (brine) using graphite electrodes.
1. Ions present: Na⁺, Cl⁻, H⁺, OH⁻.
2. Cathode: Na is more reactive than H, so H⁺ discharges: 2H⁺(aq) + 2e⁻ → H₂(g).
3. Anode: concentrated Cl⁻ discharges: 2Cl⁻(aq) → Cl₂(g) + 2e⁻.
4. Overall: 2H⁺(aq) + 2Cl⁻(aq) → H₂(g) + Cl₂(g). Na⁺ and OH⁻ remain as alkaline NaOH(aq), so pH rises.

Worked example 2
510 g of pure Al₂O₃ is electrolysed in molten cryolite. Write the overall equation and find the mass of Al and volume of O₂ (r.t.p.).
1. Balance electrons (4 × cathode, 3 × anode → 12e⁻): 2Al₂O₃(l) → 4Al(l) + 3O₂(g).
2. Mᵣ(Al₂O₃) = 2(27) + 3(16) = 102; n(Al₂O₃) = 510 ÷ 102 = 5.00 mol.
3. Ratio 2 : 4 → n(Al) = 10.0 mol; mass = 10.0 × 27 = 270 g.
4. Ratio 2 : 3 → n(O₂) = 7.50 mol; V(O₂) = 7.50 × 24 = 180 dm³.

Common mistakes
- Discharging Na⁺ instead of H⁺ from aqueous NaCl.
- Putting electrons on the wrong side of half-equations.
- Claiming electrons move through the electrolyte instead of ions.
- Calling cryolite a catalyst (it is a solvent lowering melting point and boosting conductivity).

Exam tips
- Use PANIC (Positive Anode, Negative Is Cathode) with OIL RIG.
- Verify both atom balance and charge balance in every half-equation.
- Contrast CuSO₄ with graphite (blue fades) vs copper electrodes (blue constant).

Practice questions
1. Define electrolysis and explain why solid PbBr₂ does not conduct while molten PbBr₂ does. [2]
2. Write cathode and anode half-equations for molten PbBr₂ electrolysis. [2]
3. Dilute H₂SO₄(aq) is electrolysed using platinum electrodes. Write both half-equations and explain the 2 : 1 H₂ : O₂ volume ratio. [3]
4. Explain why Al₂O₃ is dissolved in molten cryolite and why carbon anodes must be replaced. [3]
5. Compare observations for aqueous CuSO₄ using (a) graphite and (b) copper electrodes. [4]
6. A steel spoon is silver-plated. State cathode, anode, electrolyte, and both half-equations. [4]

Answers
1. Breakdown of a molten or aqueous ionic compound by electricity [1]. Ions are fixed in solid PbBr₂ but mobile when molten [1].
2. Cathode: Pb²⁺ + 2e⁻ → Pb [1]; anode: 2Br⁻ → Br₂ + 2e⁻ [1].
3. Cathode: 2H⁺ + 2e⁻ → H₂ (or 4H⁺ + 4e⁻ → 2H₂) [1]; anode: 4OH⁻ → O₂ + 2H₂O + 4e⁻ [1]. Per 4 mol electrons, 2 mol H₂ and 1 mol O₂ form → 2 : 1 volume ratio [1].
4. Cryolite lowers melting point/operating temperature and improves conductivity [2]. O₂ oxidises hot carbon anodes to CO₂, wearing them away [1].
5. Graphite: Cu coats cathode, O₂ at anode, blue fades [2]. Copper: anode dissolves (loses mass), Cu deposits on cathode (gains mass), blue stays constant [2].
6. Cathode: steel spoon; anode: silver bar; electrolyte: AgNO₃(aq) [2]. Cathode: Ag⁺ + e⁻ → Ag [1]; anode: Ag → Ag⁺ + e⁻ [1].`,
  },
  {
    subject: 'Chemistry', title: 'Rates of reaction and reversible reactions',
    text: `Reaction kinetics explains reaction speed through collision theory, while chemical equilibrium governs reversible reactions and compromise conditions in the Haber and Contact processes.

Key ideas and definitions
- Rate of reaction: change in concentration, mass, or volume of a reactant or product per unit time.
- Collision theory: reacting particles must collide with energy ≥ activation energy (Eₐ) to react.
- Activation energy (Eₐ): minimum energy colliding particles need to react.
- Catalyst: increases rate via an alternative pathway with lower Eₐ, remaining chemically unchanged.
- Reversible reaction (⇌): products can react back to reform reactants.
- Dynamic equilibrium (closed system): forward rate equals reverse rate, and concentrations stay constant.

Formulas and units
- Mean rate = Δvolume ÷ time (cm³/s) or Δmass ÷ time (g/s); disappearing cross rate ∝ 1 ÷ time (s⁻¹)
- Haber process: N₂(g) + 3H₂(g) ⇌ 2NH₃(g), exothermic (450 °C, 20 000 kPa / 200 atm, Fe catalyst)
- Contact process: 2SO₂(g) + O₂(g) ⇌ 2SO₃(g), exothermic (450 °C, 200 kPa / 2 atm, V₂O₅ catalyst)

Measuring rates, collision factors, and equilibrium
- Measuring rate: gas syringe (volume vs time), balance mass loss (cotton wool stops acid spray while CO₂ escapes), or disappearing cross timing yellow sulfur precipitation.
- Rate graphs: gradient = rate; steeper = faster; flat = finished; final height depends only on moles of limiting reactant.
- Factors increasing rate: higher concentration or gas pressure packs more particles per unit volume (more frequent collisions); smaller pieces increase surface area (more frequent collisions); higher temperature increases kinetic energy (more frequent collisions AND far higher proportion with E ≥ Eₐ); catalysts lower Eₐ.
- Reversible tests: blue CuSO₄·5H₂O ⇌ white CuSO₄ + 5H₂O (forward endothermic); pink CoCl₂·6H₂O ⇌ blue CoCl₂ + 6H₂O.
- Le Chatelier shifts: raising temperature shifts endothermic (lowering shifts exothermic); raising pressure shifts toward fewer gas moles; adding reactant shifts right; catalyst speeds both directions equally so equilibrium is reached faster with unchanged yield.
- Industrial compromises: Haber uses N₂ (liquid air) and H₂ (natural gas + steam); 450 °C balances yield and rate, and 20 000 kPa pushes 4 → 2 gas moles safely. Contact uses 450 °C and 200 kPa because yield already reaches ~98–99%.

Worked example 1
CaCO₃ reacts with excess HCl. Gas syringe readings: 0 s = 0, 20 s = 36, 40 s = 58, 60 s = 70, 80 s = 72, 100 s = 72 cm³. Find mean rates for 0–20 s and 20–60 s, explain why rate slows, and predict the curve for powdered CaCO₃ (same mass).
1. Rate (0–20 s) = (36−0) ÷ 20 = 1.80 cm³/s.
2. Rate (20–60 s) = (70−36) ÷ (60−20) = 34 ÷ 40 = 0.85 cm³/s.
3. Acid concentration and CaCO₃ surface area drop, lowering successful collision frequency; at 80 s limiting CaCO₃ finishes so the curve flattens.
4. Powder has larger surface area → steeper initial gradient, finishes earlier, same final 72 cm³.

Worked example 2
For N₂(g) + 3H₂(g) ⇌ 2NH₃(g) (exothermic), explain how (a) higher pressure, (b) higher temperature, and (c) Fe catalyst affect NH₃ yield and rate.
1. Pressure: 4 → 2 gas moles; higher pressure shifts right (yield rises) and packs particles closer (rate rises).
2. Temperature: shifts left in endothermic direction (yield falls); higher kinetic energy raises collision frequency and proportion with E ≥ Eₐ (rate rises).
3. Catalyst: lowers Eₐ equally both ways → faster rate, equilibrium reached quicker, yield unchanged.

Common mistakes
- Writing concentrations are equal at equilibrium (they are constant, not equal).
- Claiming catalysts increase equilibrium yield.
- Explaining temperature effects without citing the higher proportion of collisions with E ≥ Eₐ.
- Sketching a higher final gas plateau when temperature, catalyst, or surface area rises.

Exam tips
- Always write 'more frequent successful collisions' in rate answers.
- Count only GAS moles for pressure shifts.
- Memorise exact Haber and Contact temperatures, pressures, and catalysts.

Practice questions
1. Define activation energy and state how a catalyst speeds up a reaction. [2]
2. State the colour change when water is added to anhydrous (a) CuSO₄ and (b) CoCl₂. [2]
3. 0.48 g Mg reacts with excess HCl making 480 cm³ H₂ in 60 s. Find mean rate (cm³/s) and how the curve changes 15 °C hotter. [3]
4. State two features of dynamic equilibrium in a closed system. [3]
5. Explain via collision theory why higher temperature sharply increases rate. [4]
6. For 2SO₂(g) + O₂(g) ⇌ 2SO₃(g) (exothermic), state Contact conditions and explain why very high pressure is avoided. [4]

Answers
1. Minimum energy colliding particles need to react [1]. Catalyst offers an alternative pathway with lower Eₐ [1].
2. (a) White to blue [1]; (b) blue to pink [1].
3. Mean rate = 480÷60 = 8.0 cm³/s [1]. Higher temperature gives steeper initial gradient, finishes before 60 s [1], same final 480 cm³ [1].
4. Forward rate equals reverse rate [1]; concentrations stay constant [1]; both reactions continue in a closed system [1].
5. Particles gain kinetic energy and move faster [1], colliding more frequently [1]; a far higher proportion have energy ≥ Eₐ [1], raising successful collision frequency [1].
6. 450 °C, 200 kPa (2 atm), V₂O₅ catalyst [2]. Though 3 → 2 gas moles favours high pressure, yield is already ~98–99% at 200 kPa [1], so high-pressure equipment and compression are uneconomical [1].`,
  },
  {
    subject: 'Chemistry', title: 'Organic chemistry: alkanes, alkenes, alcohols and carboxylic acids',
    text: `Organic chemistry groups carbon compounds into homologous series whose functional groups determine characteristic reactions, industrial processes, and polymerisation pathways.

Key ideas and definitions
- Homologous series: organic family with the same general formula and functional group, consecutive members differing by CH₂, similar chemical properties, and a gradual physical-property trend.
- Structural isomers: same molecular formula, different structural formulae (e.g. butane CH₃CH₂CH₂CH₃ and 2-methylpropane CH₃CH(CH₃)CH₃).
- Prefixes (1–4 carbons): meth-, eth-, prop-, but-.
- Saturated (alkanes: C−C single bonds only) vs unsaturated (alkenes: C=C double bond).
- Cracking: breaks long-chain alkanes into shorter alkanes, alkenes, and sometimes H₂ at high temperature (~600–700 °C) with Al₂O₃/SiO₂ catalyst.

Formulas and units
- Alkanes CₙH₂ₙ₊₂; alkenes CₙH₂ₙ; alcohols CₙH₂ₙ₊₁OH; carboxylic acids CₙH₂ₙ₊₁COOH
- Alkane substitution (UV): CH₄ + Cl₂ → CH₃Cl + HCl
- Fermentation (yeast, ~30–35 °C, anaerobic): C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂
- Ethene hydration (300 °C, 6000 kPa, H₃PO₄): C₂H₄ + H₂O → C₂H₅OH
- Ethanol combustion: C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O
- Esterification (conc. H₂SO₄, warm): carboxylic acid + alcohol ⇌ ester + H₂O

Petroleum, key reactions, and polymers
- Fractional distillation separates petroleum by boiling point: shorter chains (weaker intermolecular forces, lower b.p.) exit near the top; longer chains exit near the bottom.
- Alkanes undergo complete combustion (CO₂ + H₂O) or incomplete combustion (CO/C + H₂O), plus UV substitution with Cl₂.
- Alkenes turn aqueous bromine from orange-brown to colourless via addition (C₂H₄ + Br₂ → C₂H₄Br₂). Addition also occurs with H₂ (Ni catalyst, ~150–200 °C → alkane) and steam (H₃PO₄, 300 °C, 6000 kPa → alcohol).
- Ethanol routes: fermentation uses renewable glucose and low energy, but is slow, batch-based, and yields impure aqueous ethanol needing distillation; ethene hydration is fast, continuous, and pure, but relies on non-renewable crude oil and high energy.
- Ethanol oxidises to ethanoic acid using warmed acidified KMnO₄ (purple to colourless) or bacterial oxidation in air.
- Carboxylic acids are weak acids reacting with metals (salt + H₂), bases (salt + H₂O), and carbonates (salt + H₂O + CO₂). Esters are named alcohol (−yl) then acid (−oate), e.g. ethyl ethanoate (CH₃COOC₂H₅).
- Addition polymerisation joins alkene monomers by opening C=C with no by-product (n C₂H₄ → −[CH₂−CH₂]ₙ−). Condensation polymerisation joins bifunctional monomers while eliminating a small molecule like H₂O: nylon (polyamide, −CONH−) and PET (polyester, −COO−).

Worked example 1
Decane (C₁₀H₂₂) is cracked to hexane (C₆H₁₄) and two ethene molecules. Write the equation, give a test distinguishing the products, and state the poly(ethene) repeat unit.
1. Equation: C₁₀H₂₂ → C₆H₁₄ + 2C₂H₄ (check: 10 C = 6 + 4; 22 H = 14 + 8).
2. Add aqueous bromine: hexane stays orange-brown; ethene rapidly turns colourless via addition (C₂H₄ + Br₂ → C₂H₄Br₂).
3. Poly(ethene) repeat unit: −[CH₂−CH₂]− (C=C becomes C−C).

Worked example 2
Fermentation of 90.0 g glucose (C₆H₁₂O₆) makes ethanol. Find the theoretical mass of ethanol and CO₂ volume (r.t.p.), then write the equation and ester name for ethanol + propanoic acid (C₂H₅COOH).
1. C₆H₁₂O₆(aq) → 2C₂H₅OH(aq) + 2CO₂(g); Mᵣ(C₆H₁₂O₆) = 6(12)+12+6(16) = 180.
2. n(glucose) = 90.0 ÷ 180 = 0.500 mol → n(ethanol) = 1.00 mol, n(CO₂) = 1.00 mol.
3. Mᵣ(C₂H₅OH) = 46 → mass = 1.00 × 46 = 46.0 g; V(CO₂) = 1.00 × 24 = 24.0 dm³.
4. With conc. H₂SO₄: C₂H₅COOH + C₂H₅OH ⇌ C₂H₅COOC₂H₅ + H₂O (ethyl propanoate).

Common mistakes
- Writing bromine water turns 'clear' instead of 'colourless'.
- Reversing ester names (alcohol gives −yl, carboxylic acid gives −oate).
- Keeping a C=C double bond inside an addition polymer repeat unit.
- Omitting H₂O in esterification or condensation polymerisation.

Exam tips
- Verify carbon and hydrogen atom counts in cracking and combustion equations.
- Ensure every carbon forms exactly 4 bonds when drawing isomers.
- Split esters at −COO−: the group on single-bonded O is the −yl alcohol part.

Practice questions
1. Define a homologous series and state the general formula of alkenes. [2]
2. Name and write structural formulae for the two structural isomers of C₄H₁₀. [2]
3. Write the equation for UV substitution of methane with Cl₂, and explain why alkanes are less reactive than alkenes. [3]
4. State reagents and conditions to convert propene (C₃H₆) into (a) propane and (b) propanol. [3]
5. Compare ethanol manufacture by fermentation and ethene hydration (one advantage and one disadvantage each). [4]
6. Ethanoic acid is warmed with propan-1-ol and conc. H₂SO₄. Write the equation, name the ester, and state one difference between addition and condensation polymerisation. [4]

Answers
1. Family with same general formula and functional group, consecutive members differing by CH₂, similar chemical properties [1]; alkenes CₙH₂ₙ [1].
2. Butane CH₃CH₂CH₂CH₃ [1]; 2-methylpropane CH₃CH(CH₃)CH₃ [1].
3. CH₄ + Cl₂ → CH₃Cl + HCl [1]. Alkanes have only strong single bonds (saturated) [1]; alkenes have a reactive C=C double bond undergoing addition [1].
4. (a) H₂, Ni catalyst (150–200 °C) [1]; (b) steam H₂O(g), H₃PO₄ catalyst, 300 °C, 6000 kPa [2].
5. Fermentation: renewable sugar/low energy (+), slow batch/impure needing distillation (−) [2]. Hydration: fast continuous/pure (+), non-renewable crude oil/high energy (−) [2].
6. CH₃COOH + C₃H₇OH ⇌ CH₃COOC₃H₇ + H₂O [2]; propyl ethanoate [1]; addition gives only the polymer whereas condensation also eliminates a small molecule like H₂O [1].`,
  },
  {
    subject: 'Biology', title: 'Cells and movement in and out of cells',
    text: `Cells are the structural and functional units of living organisms. Substances move across cell membranes by diffusion, osmosis, and active transport.

Key ideas and definitions
- Animal cells: nucleus (DNA controlling activities), cytoplasm (site of metabolic reactions), cell membrane (partially permeable barrier), mitochondria (aerobic respiration), ribosomes (protein synthesis).
- Plant cells additionally have: cellulose cell wall (strength, prevents bursting), chloroplasts (photosynthesis), and a large permanent vacuole containing cell sap (maintains turgor).
- Bacterial cells: cell wall, cell membrane, cytoplasm, ribosomes, circular DNA, and plasmids; no nucleus.
- Diffusion: net movement of particles from higher to lower concentration, down a concentration gradient, due to random kinetic movement.
- Osmosis: net movement of water molecules from a region of higher water potential to a region of lower water potential, through a partially permeable membrane.
- Active transport: movement of particles through a cell membrane from lower to higher concentration, against a concentration gradient, using energy from respiration and carrier proteins.

Formulas and units
- Magnification: M = I ÷ A (I = image size, A = actual size; identical units; M written as ×value).
- Conversions: 1 cm = 10 mm; 1 mm = 1000 µm.
- Percentage change in mass = ((final mass − initial mass) ÷ initial mass) × 100%.

Specialised cells and transport effects
- Specialised cells: ciliated cells sweep mucus out of airways; root hair cells have long extensions for large surface area to absorb water and mineral ions; palisade mesophyll cells are packed with chloroplasts; xylem vessels are dead, hollow, lignified tubes transporting water; red blood cells are biconcave with haemoglobin and no nucleus; sperm cells have a tail, mitochondria, and enzymes, while egg cells store nutrients and have a jelly coat.
- Diffusion factors: larger surface area, higher temperature, steeper concentration gradient, and shorter distance increase rate.
- Osmosis effects: in pure water (higher external water potential), plant cells become turgid (high turgor pressure against cell wall), while animal cells burst (lysis). In concentrated solution (lower external water potential), plant cells become flaccid then plasmolysed, while animal cells shrink (crenation).
- Active transport examples: uptake of mineral ions (e.g. NO₃⁻) by root hair cells and glucose absorption in intestinal villi.

Worked example 1
A micrograph shows a palisade cell with image length 54 mm at magnification ×900. Find the actual length in µm.
Step 1: Convert I to µm: 54 × 1000 = 54 000 µm.
Step 2: Rearrange M = I ÷ A to A = I ÷ M.
Step 3: A = 54 000 ÷ 900 = 60 µm.

Worked example 2
A potato cylinder starts at 4.20 g and weighs 3.57 g after 45 minutes in 0.6 mol/dm³ sucrose solution. Calculate percentage change in mass and explain why it changed.
Step 1: Mass change = 3.57 − 4.20 = −0.63 g.
Step 2: Percentage change = (−0.63 ÷ 4.20) × 100% = −15.0%.
Step 3: Potato cells have a higher water potential than the sucrose solution, so water moves out by osmosis through the partially permeable membrane; cells become flaccid or plasmolysed.

Common mistakes
- Describing osmosis with "water concentration" instead of water potential.
- Forgetting to convert image and actual sizes to the same unit before dividing.
- Claiming plant cells burst in pure water; the cellulose cell wall prevents bursting.
- Stating active transport uses energy from photosynthesis instead of respiration.

Exam tips
- Always write "net movement" for diffusion and osmosis.
- Where percentage mass change equals 0% on a potato graph, solution water potential matches the potato tissue.
- Gently blot potato cylinders before weighing to remove surface water.

Practice questions
1. Name two structures found in both bacterial and animal cells. [2]
2. Define active transport. [3]
3. State two adaptations of a root hair cell for absorption. [2]
4. Compare what happens to a red blood cell and a plant cell in distilled water. [3]
5. A red blood cell of actual diameter 7.5 µm is drawn 3.0 cm wide. Calculate the magnification. [3]
6. A carrot strip increases from 3.20 g to 3.68 g in pure water. Calculate percentage change in mass and state the cell condition. [3]

Answers
1. Any two from: cell membrane; cytoplasm; ribosomes.
2. Movement of particles through a cell membrane from lower to higher concentration (against a concentration gradient); using energy from respiration; via carrier proteins.
3. Long extension gives large surface area; many mitochondria release energy for active transport of mineral ions.
4. Water enters both by osmosis from higher to lower water potential; red blood cell swells and bursts (lysis); plant cell becomes turgid because the cellulose cell wall prevents bursting.
5. 3.0 cm = 30 mm = 30 000 µm; M = 30 000 ÷ 7.5 = ×4000.
6. Change = 3.68 − 3.20 = +0.48 g; % change = (0.48 ÷ 3.20) × 100% = +15.0%; cells are turgid.`,
  },
  {
    subject: 'Biology', title: 'Photosynthesis',
    text: `Photosynthesis converts light energy into chemical energy stored in carbohydrates, supplying energy for plant growth and almost all food webs.

Key ideas and definitions
- Photosynthesis: the process by which plants synthesise carbohydrates from raw materials using energy from light.
- Chlorophyll: green pigment in chloroplasts that transfers light energy into chemical energy for making carbohydrates.
- Limiting factor: an environmental factor in short supply that restricts the rate of photosynthesis.
- Hydrogencarbonate indicator: red at normal CO₂, yellow at high CO₂ (net respiration), and purple at low CO₂ (net photosynthesis).

Formulas and units
- Word equation: carbon dioxide + water → glucose + oxygen (with light and chlorophyll).
- Balanced symbol equation: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂.
- Rate (aquatic plant) = volume of O₂ ÷ time (cm³/min) or bubbles ÷ time (bubbles/min).
- Percentage decrease = ((initial rate − final rate) ÷ initial rate) × 100%.

Leaf adaptations, fate of glucose, and mineral ions
- Leaf cross-section: waxy cuticle reduces water loss; transparent upper epidermis lets light through; palisade mesophyll is packed with chloroplasts near the top surface; spongy mesophyll has air spaces for rapid CO₂ diffusion; lower epidermis has stomata with guard cells controlling gas exchange; vascular bundle contains xylem (water and minerals) and phloem (sucrose).
- Fate of glucose: respiration for energy; stored as insoluble starch; cellulose for cell walls; sucrose for transport in phloem; nectar to attract pollinators; combined with nitrate ions to make amino acids and proteins.
- Mineral deficiencies: nitrate ions (NO₃⁻) make amino acids and proteins, so deficiency causes stunted growth; magnesium ions (Mg²⁺) make chlorophyll, so deficiency causes yellowing between veins (chlorosis).

Limiting factors and practical tests
- Limiting factors: light intensity, CO₂ concentration, and temperature. On a rate graph, the rising slope shows the x-axis factor is limiting; a horizontal plateau shows another factor has become limiting. Above optimum temperature, rate falls because enzymes denature.
- Starch test: boil leaf in water to kill cells; heat in hot ethanol inside a water bath (flame off, flammable) to remove chlorophyll; rinse in warm water to soften; add iodine solution (brown-orange → blue-black if starch is present).
- Aquatic plant rate: place pondweed in sodium hydrogencarbonate solution (excess CO₂) at constant temperature, vary lamp distance, and count bubbles or measure O₂ volume per minute.

Worked example 1
Pondweed 15 cm from a lamp produces 42 bubbles in 3 minutes; at 30 cm it produces 12 bubbles in 3 minutes. Calculate both rates and the percentage decrease.
Step 1: Rate at 15 cm = 42 ÷ 3 = 14 bubbles/min.
Step 2: Rate at 30 cm = 12 ÷ 3 = 4 bubbles/min.
Step 3: Decrease = 14 − 4 = 10 bubbles/min; percentage decrease = (10 ÷ 14) × 100% = 71.4%. Greater distance lowers light intensity, making light limiting.

Worked example 2
At 20 °C and 0.04% CO₂, raising light intensity plateaus O₂ output at 1.8 cm³/min. Raising CO₂ to 0.4% at 20 °C raises the plateau to 3.6 cm³/min. Raising temperature to 30 °C at 0.4% CO₂ raises it to 5.4 cm³/min. Find the overall increase factor and identify each limiting factor.
Step 1: Factor = 5.4 ÷ 1.8 = 3 (threefold increase).
Step 2: At 1.8 cm³/min, CO₂ is limiting because raising CO₂ doubles the plateau.
Step 3: At 3.6 cm³/min, temperature is limiting; higher temperature increases kinetic energy and frequency of enzyme-substrate collisions.

Common mistakes
- Putting "energy" inside the chemical equation instead of light and chlorophyll over the arrow.
- Heating ethanol directly over a Bunsen flame during the starch test.
- Confusing magnesium (makes chlorophyll) with nitrate (makes amino acids).
- Claiming plants only respire in the dark; plants respire continuously.

Exam tips
- State that measuring O₂ volume with a gas syringe is more accurate than counting bubbles of unequal size.
- Destarch plants in darkness for 24–48 hours before testing whether light or CO₂ is needed.
- Always quote graph data before identifying a limiting factor.

Practice questions
1. Write the balanced symbol equation for photosynthesis. [2]
2. State the role of chlorophyll. [2]
3. Explain why magnesium deficiency stunts plant growth. [3]
4. Pondweed releases 7.2 cm³ of O₂ in 8 minutes. Calculate the mean rate in cm³/min. [2]
5. Predict and explain the colour of red hydrogencarbonate indicator with pondweed after 2 hours (a) in bright light and (b) in darkness. [4]
6. Describe how palisade mesophyll and spongy mesophyll are adapted for photosynthesis. [4]

Answers
1. 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (1 mark formulae; 1 mark balancing).
2. Transfers light energy into chemical energy; for synthesising carbohydrates.
3. Magnesium ions are needed to make chlorophyll; less chlorophyll absorbs less light; less photosynthesis makes less glucose for respiration and growth.
4. Rate = 7.2 ÷ 8 = 0.9 cm³/min.
5. (a) Purple; photosynthesis exceeds respiration so net CO₂ is absorbed, lowering CO₂. (b) Yellow; no photosynthesis in darkness while respiration releases CO₂, raising CO₂.
6. Palisade mesophyll: packed with chloroplasts near upper surface to maximise light absorption. Spongy mesophyll: air spaces allow rapid CO₂ diffusion to photosynthesising cells.`,
  },
  {
    subject: 'Biology', title: 'Enzymes and digestion',
    text: `Enzymes speed up metabolic reactions at body temperature. In the alimentary canal, mechanical and chemical digestion convert large insoluble food molecules into small soluble ones for absorption.

Key ideas and definitions
- Enzyme: a protein that functions as a biological catalyst, speeding up metabolic reactions without being changed or used up.
- Mechanism and specificity: the active site has a specific 3D shape complementary to one substrate shape; binding forms an enzyme-substrate complex before products are released.
- Denaturation: permanent change in active site shape caused by high temperature or extreme pH breaking bonds, so the substrate no longer fits.
- Mechanical digestion: physical breakdown of food into smaller pieces without chemical change (teeth, stomach churning, bile emulsification).
- Chemical digestion: enzymatic breakdown of large insoluble molecules into small soluble molecules.
- Absorption and assimilation: absorption moves small molecules across the small intestine wall into blood or lymph; assimilation is uptake and use of nutrients by cells.

Formulas and units
- Relative reaction rate from endpoint time = 1 ÷ time (s⁻¹), or 1000 ÷ time (arbitrary units).
- Mean rate of pH decrease = change in pH ÷ time (pH units/min).
- Typical human optima: temperature ≈ 37 °C; pepsin ≈ pH 2; amylase, trypsin, and lipase ≈ pH 7–8.

Temperature, pH, digestive enzymes, bile, and absorption
- Temperature: warming up to optimum increases kinetic energy and frequency of effective collisions; above optimum, bonds break and the active site denatures permanently.
- pH: extreme pH values above or below the optimum also denature the active site.
- Digestive enzymes: salivary amylase (mouth) and pancreatic amylase (duodenum) break starch → maltose; maltase on small intestine epithelial membranes breaks maltose → glucose; pepsin (stomach) and trypsin (duodenum) break protein → amino acids; pancreatic lipase (duodenum) breaks fats/lipids → fatty acids + glycerol.
- Stomach HCl: kills bacteria in food and provides acidic optimum pH (~pH 2) for pepsin.
- Bile: made in the liver, stored in the gall bladder, secreted into the duodenum; alkaline to neutralise acidic chyme and give optimum pH for intestinal enzymes, and emulsifies fats into small droplets increasing surface area for lipase. Bile is NOT an enzyme.
- Ileum absorption: villi and microvilli give a huge surface area; one-cell-thick epithelium gives a short diffusion distance; dense capillary network maintains a concentration gradient for glucose and amino acids; lacteal absorbs fatty acids and glycerol.

Worked example 1
Amylase digests starch at pH 7 in 80 s at 25 °C and 20 s at 37 °C, but starch remains after 300 s at 65 °C. Calculate relative rates (1 ÷ time) at 25 °C and 37 °C, their ratio, and explain 65 °C.
Step 1: Rate at 25 °C = 1 ÷ 80 = 0.0125 s⁻¹.
Step 2: Rate at 37 °C = 1 ÷ 20 = 0.0500 s⁻¹.
Step 3: Ratio = 0.0500 ÷ 0.0125 = 4 (four times faster at 37 °C).
Step 4: At 65 °C, bonds break and the active site denatures permanently, so starch cannot bind.

Worked example 2
Two tubes hold milk (lipids) and lipase at 37 °C, pH 8. Tube A has bile salts; Tube B has water. Tube A drops 1.5 pH units in 6 min; Tube B takes 15 min. Calculate each mean rate and explain.
Step 1: Tube A = 1.5 ÷ 6 = 0.25 pH units/min.
Step 2: Tube B = 1.5 ÷ 15 = 0.10 pH units/min (Tube A is 2.5 times faster).
Step 3: Lipase produces fatty acids lowering pH; bile emulsifies fats into smaller droplets, increasing surface area for lipase.

Common mistakes
- Writing that high temperatures "kill" enzymes; enzymes are proteins and denature.
- Calling bile an enzyme; bile only neutralises acid and emulsifies fats mechanically.
- Saying substrate and active site have the "same shape" instead of "complementary shapes".
- Confusing absorption with assimilation.

Exam tips
- Below optimum temperature, always link higher rate to kinetic energy and more frequent effective collisions.
- Remember maltase sits on the epithelium of the small intestine (maltose → glucose).
- Pair every villus structure with its functional benefit.

Practice questions
1. Define enzyme. [2]
2. State two roles of hydrochloric acid in the stomach. [2]
3. Explain why enzymes show specificity. [2]
4. State the two functions of bile in the duodenum. [3]
5. A protease digests egg white in 50 s at pH 2 and 125 s at pH 4. Calculate the rate (1000 ÷ time) at each pH and name the organ where it acts. [3]
6. Explain how a villus in the ileum is adapted for absorption. [4]

Answers
1. A protein functioning as a biological catalyst; speeds up metabolic reactions without being changed.
2. Kills bacteria in food; provides acidic optimum pH (~pH 2) for pepsin.
3. Active site has a specific 3D shape; complementary only to one substrate shape to form an enzyme-substrate complex.
4. Alkaline to neutralise acidic chyme and give optimum pH for small intestine enzymes; emulsifies fats into small droplets increasing surface area for lipase.
5. pH 2: 1000 ÷ 50 = 20 arbitrary units; pH 4: 1000 ÷ 125 = 8 arbitrary units; stomach (pepsin).
6. Villi and microvilli give huge surface area; one-cell-thick epithelium gives short diffusion distance; capillary network maintains concentration gradient for glucose/amino acids; lacteal absorbs fats.`,
  },
  {
    subject: 'Biology', title: 'Respiration and gas exchange',
    text: `Respiration releases energy from nutrient molecules inside cells. The human gas exchange system ventilates the lungs so O₂ enters blood for aerobic respiration and CO₂ is removed.

Key ideas and definitions
- Uses of energy: muscle contraction, protein synthesis, cell division, active transport, growth, nerve impulses, and maintaining constant body temperature.
- Aerobic respiration: chemical reactions in cells using oxygen to break down glucose, releasing a relatively large amount of energy.
- Anaerobic respiration: breakdown of glucose without oxygen, releasing much less energy per glucose molecule.
- Oxygen debt: extra oxygen needed after vigorous exercise to break down accumulated lactic acid aerobically in the liver.

Formulas and units
- Aerobic respiration: glucose + oxygen → carbon dioxide + water; C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O.
- Anaerobic (human muscle): glucose → lactic acid.
- Anaerobic (yeast): glucose → ethanol (alcohol) + carbon dioxide; C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂ (breadmaking: CO₂ raises dough; brewing: ethanol).
- Minute ventilation = breathing rate (breaths/min) × breath volume (dm³) = dm³/min.

Gas exchange system, ventilation, and exercise
- Airways: trachea (held open by cartilage rings), bronchi, bronchioles, alveoli. Goblet cells secrete mucus trapping dust and pathogens; ciliated epithelium sweeps mucus upward.
- Alveoli adaptations: large total surface area; thin one-cell-thick walls; dense capillary blood supply maintaining steep concentration gradients; moist lining so gases dissolve.
- Ventilation: during inhalation, external intercostal muscles contract pulling ribs up and out, diaphragm contracts and flattens, thorax volume increases, air pressure falls below atmospheric pressure, and air rushes in. During exhalation, external intercostals relax so ribs move down and in, diaphragm relaxes and domes upward, thorax volume decreases, pressure rises above atmospheric pressure, and air is forced out.
- Inspired vs expired air: O₂ 21% → 16%; CO₂ 0.04% → 4%; water vapour variable → saturated; N₂ ≈78% unchanged. Limewater turns from clear/colourless to cloudy/milky white with CO₂.
- Exercise and oxygen debt: exercise raises blood CO₂, detected by the brain to increase breathing rate and depth. In vigorous exercise, anaerobic respiration builds up lactic acid in muscles; afterwards, fast heart rate transports lactic acid in blood to the liver, and deep fast breathing supplies O₂ for aerobic breakdown of lactic acid in the liver.

Worked example 1
At rest, breathing rate is 14 breaths/min with breath volume 0.50 dm³. During running, rate rises to 35 breaths/min and volume to 2.20 dm³. Calculate minute ventilation for both and percentage increase.
Step 1: Rest = 14 × 0.50 = 7.0 dm³/min.
Step 2: Running = 35 × 2.20 = 77.0 dm³/min.
Step 3: Increase = 77.0 − 7.0 = 70.0 dm³/min; percentage increase = (70.0 ÷ 7.0) × 100% = 1000%.

Worked example 2
After a 400 m sprint, blood lactic acid rises from 1.2 mmol/dm³ to 10.8 mmol/dm³. Calculate the factor of increase and explain why breathing and heart rate stay high afterwards.
Step 1: Factor = 10.8 ÷ 1.2 = 9 times higher.
Step 2: Anaerobic respiration produced lactic acid (oxygen debt).
Step 3: Fast heart rate keeps transporting lactic acid to the liver; deep fast breathing supplies O₂ for aerobic breakdown of lactic acid in the liver.

Common mistakes
- Confusing cellular respiration with physical breathing (ventilation).
- Writing that respiration "creates" or "produces" energy instead of "releases" energy.
- Claiming human anaerobic respiration makes CO₂ (only yeast does; humans make lactic acid).
- Saying the diaphragm "pushes air out" without stating volume decreases and pressure rises.

Exam tips
- Always give the full chain for ventilation: muscle action → rib/diaphragm movement → thorax volume → pressure relative to atmosphere → airflow.
- Memorise the exact inspired/expired percentages (O₂ 21%→16%, CO₂ 0.04%→4%, N₂ 78%, water vapour variable→saturated).

Practice questions
1. State three uses of energy released by respiration in living organisms. [3]
2. Write the balanced symbol equation for anaerobic respiration in yeast. [2]
3. State the roles of goblet cells and ciliated cells in the trachea. [2]
4. A student exhales 15 dm³ of air in 1 minute containing 4% CO₂. Calculate the volume of CO₂ exhaled. [2]
5. Describe how inhalation occurs in humans. [4]
6. Compare aerobic and anaerobic respiration in human muscles. [4]

Answers
1. Any three from: muscle contraction; protein synthesis; cell division; active transport; growth; nerve impulses; maintaining constant body temperature.
2. C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂ (1 mark formulae; 1 mark balancing).
3. Goblet cells secrete mucus to trap dust/pathogens; cilia sweep mucus upward away from lungs.
4. Volume = 0.04 × 15 = 0.60 dm³ (or 600 cm³).
5. External intercostals contract moving ribs up and out; diaphragm contracts and flattens; thorax volume increases; lung pressure drops below atmospheric pressure so air rushes in.
6. Aerobic uses O₂, anaerobic does not; aerobic forms CO₂ and H₂O, anaerobic forms lactic acid; aerobic releases a large amount of energy, anaerobic releases much less; anaerobic creates an oxygen debt.`,
  },
  {
    subject: 'Biology', title: 'Transport in humans and plants',
    text: `Mammals rely on a double circulatory system powered by a four-chambered heart, while flowering plants transport water, mineral ions, and organic nutrients through xylem and phloem.

Key ideas and definitions
- Double circulation: blood passes through the heart twice per circuit: a lower-pressure pulmonary circuit to the lungs and a higher-pressure systemic circuit to the body, preventing mixing of oxygenated and deoxygenated blood and maintaining high pressure to body tissues.
- Coronary heart disease (CHD): blockage of coronary arteries by fatty deposits/plaques restricting O₂ to heart muscle; risk factors include saturated fat diet, smoking, stress, lack of exercise, and genetics.
- Transpiration: loss of water vapour from leaves by evaporation from mesophyll cell surfaces and diffusion out through stomata.
- Translocation: movement of sucrose and amino acids in phloem from sources (leaves) to sinks (roots, fruits, growing points).

Formulas and units
- Cardiac output = heart rate (beats/min) × stroke volume (cm³/beat) = cm³/min (÷ 1000 for dm³/min).
- Potometer water uptake volume = bubble distance (mm) × capillary area (mm²) = mm³.
- Rate of water uptake = volume (mm³) ÷ time (min) = mm³/min.

Heart, vessels, blood, and plant transport
- Heart: four chambers (left/right atria and ventricles) separated by a septum; left ventricle has a thicker muscular wall than the right ventricle to pump blood at higher pressure around the whole body. Atrioventricular and semilunar valves prevent backflow. Vessels: vena cava, pulmonary artery, pulmonary vein, aorta, and coronary arteries. Heart activity is tracked via pulse, heart sounds, or ECG.
- Blood vessels: arteries (thick muscular elastic walls, narrow lumen, high pressure, no valves except at heart); veins (thinner walls, wide lumen, lower pressure, valves); capillaries (one-cell-thick wall, tiny lumen, short diffusion distance).
- Blood components: red blood cells (biconcave, no nucleus, haemoglobin carries O₂); white blood cells (phagocytes engulf pathogens; lymphocytes make antibodies); platelets (convert soluble fibrinogen to insoluble fibrin mesh for clotting); plasma (transports dissolved CO₂, glucose, amino acids, urea, hormones, ions, heat).
- Plant transport: xylem (dead, hollow, lignified vessels carrying water and mineral ions upward by transpiration pull); phloem (living cells carrying sucrose and amino acids).
- Transpiration factors: higher temperature, lower humidity, higher wind speed, and higher light intensity all increase transpiration rate.

Worked example 1
An athlete has a resting heart rate of 56 beats/min and stroke volume 75 cm³. During exercise, heart rate rises to 160 beats/min and stroke volume to 110 cm³. Calculate cardiac output in dm³/min for both.
Step 1: Rest = 56 × 75 = 4200 cm³/min = 4.20 dm³/min.
Step 2: Exercise = 160 × 110 = 17 600 cm³/min = 17.6 dm³/min.
Step 3: Increase = 17.6 − 4.2 = 13.4 dm³/min, supplying more O₂ and glucose to muscles.

Worked example 2
A shoot is attached to a potometer with capillary cross-sectional area 0.80 mm². The bubble moves 24 mm in 12 min in still air and 54 mm in 12 min in moving air. Calculate both rates in mm³/min and explain.
Step 1: Still air volume = 24 × 0.80 = 19.2 mm³; rate = 19.2 ÷ 12 = 1.60 mm³/min.
Step 2: Moving air volume = 54 × 0.80 = 43.2 mm³; rate = 43.2 ÷ 12 = 3.60 mm³/min.
Step 3: Moving air sweeps away water vapour outside stomata, maintaining a steeper diffusion gradient.

Common mistakes
- Stating all arteries carry oxygenated blood; the pulmonary artery carries deoxygenated blood (pulmonary vein carries oxygenated blood).
- Claiming the left ventricle pumps more blood volume than the right; both pump equal volumes, but the left produces higher pressure.
- Saying a potometer measures transpiration directly; it measures water uptake.

Exam tips
- On heart diagrams, left and right are reversed as if facing the patient, so the thick left ventricle is drawn on the right.
- For blood clotting, always mention fibrinogen converting to an insoluble fibrin mesh.

Practice questions
1. State two structural differences between an artery and a vein. [2]
2. Explain why the left ventricle wall is thicker than the right ventricle wall. [2]
3. State the roles of lymphocytes and platelets. [2]
4. Explain how blockage of a coronary artery damages heart muscle. [3]
5. In a potometer of cross-sectional area 0.50 mm², a bubble moves 36 mm in 15 minutes. Calculate the rate of water uptake in mm³/min. [3]
6. Explain how higher humidity and higher temperature affect transpiration rate. [4]

Answers
1. Any two from: arteries have thicker muscular/elastic walls; arteries have a narrower lumen; veins have valves along their length.
2. Left ventricle generates higher pressure; to pump blood around the entire body, whereas the right ventricle pumps only to the lungs.
3. Lymphocytes produce antibodies; platelets trigger clotting (fibrinogen → fibrin mesh).
4. Fatty deposits/plaques restrict blood flow; less O₂ and glucose reach heart muscle; less aerobic respiration causes muscle cell death (heart attack).
5. Volume = 36 × 0.50 = 18.0 mm³; rate = 18.0 ÷ 15 = 1.2 mm³/min.
6. Higher humidity lowers transpiration by reducing the water vapour diffusion gradient outside stomata; higher temperature increases kinetic energy, speeding up evaporation and diffusion.`,
  },
  {
    subject: 'Biology', title: 'Genetics, inheritance and natural selection',
    text: `Genetics explains how DNA, genes, and chromosomes control inheritance. Combined with random mutation and selection pressures, variation drives evolution by natural selection.

Key ideas and definitions
- Chromosome: thread of DNA carrying genetic information as genes.
- Gene and allele: a gene is a length of DNA coding for a protein; an allele is an alternative form of a gene.
- Genotype and phenotype: genotype is the genetic make-up (alleles present); phenotype is the observable features.
- Homozygous and heterozygous: homozygous has two identical alleles (TT or tt); heterozygous has two different alleles (Tt).
- Dominant and recessive: a dominant allele is always expressed when present; a recessive allele is expressed only when homozygous recessive.
- Haploid and diploid: haploid gametes have one set of unpaired chromosomes (n = 23); diploid body cells have two sets (2n = 46).
- Mutation: random genetic change in DNA base sequence creating new alleles; increased by ionising radiation and some chemicals.

Formulas and units
- Heterozygous monohybrid cross (Aa × Aa): 1 AA : 2 Aa : 1 aa; phenotypic ratio 3 : 1.
- Test cross with heterozygote (Aa × aa): 1 : 1 phenotypic ratio.
- Human sex determination (XX × XY): 50% female (XX), 50% male (XY) each birth.
- Expected offspring count = probability × total offspring.

Cell division, inheritance, variation, and evolution
- Mitosis vs meiosis: mitosis is nuclear division producing genetically identical diploid cells for growth, repair, and asexual reproduction; meiosis is reduction division producing genetically different haploid gametes for sexual reproduction.
- Codominance (ABO blood groups): Iᴬ and Iᴮ are codominant, Iᴼ is recessive. Genotypes/phenotypes: Group A (IᴬIᴬ, IᴬIᴼ), Group B (IᴮIᴮ, IᴮIᴼ), Group AB (IᴬIᴮ), Group O (IᴼIᴼ).
- Sex-linked inheritance: gene located on a sex chromosome (usually X). For red-green colour blindness (Xᴮ normal, Xᵇ colour blind), males (XᵇY) need only one recessive allele, while females need two (XᵇXᵇ) and XᴮXᵇ are carriers.
- Variation: discontinuous variation has distinct categories controlled only by genes (e.g. blood group); continuous variation shows a smooth range controlled by genes and environment (e.g. height).
- Natural selection: variation exists in a population → mutation creates new alleles → competition/selection pressure → individuals with advantageous alleles survive and reproduce → pass alleles to offspring → allele frequency increases over generations (e.g. antibiotic-resistant bacteria like MRSA).
- Selective breeding: humans choose parents with desirable features, breed them, select best offspring, and repeat over generations.

Worked example 1
A mother is blood group A (IᴬIᴼ) and a father is blood group B (IᴮIᴼ). Show the genetic diagram, offspring phenotypes, and ratio.
Step 1: Parent genotypes IᴬIᴼ × IᴮIᴼ; gametes: mother (Iᴬ, Iᴼ), father (Iᴮ, Iᴼ).
Step 2: Punnett square genotypes: IᴬIᴮ, IᴬIᴼ, IᴮIᴼ, IᴼIᴼ.
Step 3: Phenotypes: AB, A, B, O; ratio 1 AB : 1 A : 1 B : 1 O (25% each).

Worked example 2
Colour blindness is X-linked recessive (Xᴮ normal, Xᵇ colour blind). A carrier female (XᴮXᵇ) and normal male (XᴮY) have children. Find the probability that (a) any child is colour blind and (b) a son is colour blind.
Step 1: Gametes: mother (Xᴮ, Xᵇ); father (Xᴮ, Y).
Step 2: Offspring: XᴮXᴮ (normal female), XᴮXᵇ (carrier female), XᴮY (normal male), XᵇY (colour-blind male).
Step 3: (a) 1 in 4 = 25% (0.25). (b) Among the 2 male outcomes (XᴮY, XᵇY), 1 is affected = 50% (0.50).

Common mistakes
- Choosing similar upper/lower case letters (e.g. C/c) in Punnett squares.
- Writing that bacteria "mutate because of antibiotics" or become "immune"; mutations are random before exposure, and bacteria become resistant.
- Omitting parent phenotypes, genotypes, or gametes from genetic diagrams.

Exam tips
- In natural selection questions, include all five steps: variation/mutation, selection pressure, survival, reproduction passing alleles, and rising allele frequency.
- Use a test cross with a homozygous recessive individual to identify an unknown dominant genotype.

Practice questions
1. Distinguish between a gene and an allele. [2]
2. State two differences between mitosis and meiosis. [2]
3. Compare continuous and discontinuous variation with one example of each. [3]
4. Explain why red-green colour blindness is more common in males than females. [2]
5. Two heterozygous tall pea plants (Tt × Tt; T = tall, t = dwarf) produce 320 offspring. Give the phenotypic ratio and expected number of dwarf plants. [3]
6. Explain how antibiotic-resistant bacteria such as MRSA evolve by natural selection. [5]

Answers
1. A gene is a length of DNA coding for a protein; an allele is an alternative form of a gene.
2. Any two from: mitosis gives 2 cells, meiosis gives 4; mitosis gives genetically identical diploid cells, meiosis gives genetically different haploid gametes.
3. Continuous shows a smooth range controlled by genes and environment (e.g. height); discontinuous has distinct categories controlled only by genes (e.g. ABO blood group).
4. Recessive allele lies on the X chromosome; males (XY) have only one X so one Xᵇ is expressed (XᵇY), whereas females need two (XᵇXᵇ).
5. Genotypes TT, Tt, Tt, tt give ratio 3 tall : 1 dwarf; expected dwarf = (1 ÷ 4) × 320 = 80 plants.
6. Random mutation creates a resistance allele; antibiotics act as selection pressure killing non-resistant bacteria; resistant bacteria survive and reproduce; pass resistance allele to offspring; allele frequency increases over many generations.`,
  },
]

/** Library notes for a subject, matched by its name; every note when the name matches none (e.g. "Science"). */
export function libraryFor(subjectName: string): LibraryNote[] {
  const n = subjectName.toLowerCase()
  const key = /math/.test(n) ? 'Mathematics' : /phys/.test(n) ? 'Physics' : /chem/.test(n) ? 'Chemistry' : /bio/.test(n) ? 'Biology' : ''
  const match = LIBRARY.filter((x) => x.subject === key)
  return match.length ? match : LIBRARY
}

/** The note's typeset PDF in public/library (made by scripts/library-pdfs.mjs). */
export const libraryPdf = (n: LibraryNote) => `/library/${n.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.pdf`

const titleKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')
/** A sample note always opens as its PDF: older copies saved as plain text boards, or with an old PDF path, are pointed at the current PDF. */
// Only copies made from the library (same text, nothing drawn): a board Blob named "Quadratic equations" stays a board.
export function asSample<T extends { title: string; kind: string; text: string; doc?: string; scene?: string }>(n: T): T {
  if (n.scene) return n
  const lib = LIBRARY.find((x) => titleKey(x.title) === titleKey(n.title) && x.text.slice(0, 120) === n.text.slice(0, 120))
  if (!lib) return n
  const doc = libraryPdf(lib)
  return n.doc === doc && n.kind === 'pdf' ? n : { ...n, kind: 'pdf', doc }
}
