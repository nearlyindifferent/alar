// Alar's sample library: ready O Level notes with practice questions, which a student can add to a subject.
// Written for Cambridge O Level (Maths 4024, Physics 5054, Chemistry 5070, Biology 5090). Checked by the team.

export interface LibraryNote { subject: 'Mathematics' | 'Physics' | 'Chemistry' | 'Biology'; title: string; text: string }

export const LIBRARY: LibraryNote[] = [
  {
    subject: 'Mathematics', title: 'Quadratic equations',
    text: `A quadratic equation has the form ax² + bx + c = 0, where a is not 0. It usually has two solutions (roots).

Method 1: Factorising
Find two numbers that multiply to c and add to b.
x² − 5x + 6 = 0 → (x − 2)(x − 3) = 0 → x = 2 or x = 3.
If a product is zero, one of the brackets must be zero.

Method 2: The quadratic formula
x = (−b ± √(b² − 4ac)) / 2a
Use it when the equation does not factorise. Give answers to the accuracy asked (often 2 decimal places).

Method 3: Completing the square
x² + 6x + 2 = 0 → (x + 3)² − 9 + 2 = 0 → (x + 3)² = 7 → x = −3 ± √7.

The discriminant b² − 4ac tells you how many roots there are:
positive: two roots; zero: one repeated root; negative: no real roots.

Common mistakes
- Forgetting the ± in the formula, so only one root is given.
- Not rearranging to "= 0" first.
- Sign errors with −b when b is negative.

Practice questions
1. Solve x² + 4x − 21 = 0.
2. Solve 2x² − 7x + 3 = 0.
3. Solve x² + 2x − 5 = 0, giving your answers to 2 decimal places.
4. How many real roots does x² + 2x + 5 = 0 have?

Answers
1. (x + 7)(x − 3) = 0, so x = −7 or x = 3.
2. (2x − 1)(x − 3) = 0, so x = 1/2 or x = 3.
3. x = −1 ± √6, so x = 1.45 or x = −3.45.
4. b² − 4ac = 4 − 20 = −16, which is negative, so none.`,
  },
  {
    subject: 'Mathematics', title: 'Simultaneous equations',
    text: `Simultaneous equations are two equations with two unknowns that are true at the same time. The solution is the point where their graphs cross.

Elimination
Make the number in front of one letter the same in both equations, then add or subtract to remove it.
2x + y = 11 and x − y = 1. Add them: 3x = 12, so x = 4. Then y = 11 − 8 = 3.
Same signs: subtract. Different signs: add.

Substitution
Rearrange one equation to make one letter the subject, then put it into the other.
y = 2x and x + y = 9 → x + 2x = 9 → x = 3, y = 6.

One linear and one quadratic
Substitute the linear one into the quadratic, then solve the quadratic. There are usually two pairs of answers.
y = 2x + 1 and y = x² − 2 → x² − 2 = 2x + 1 → x² − 2x − 3 = 0 → (x − 3)(x + 1) = 0.
x = 3, y = 7 or x = −1, y = −1.

Always check by putting your answers back into the other equation.

Practice questions
1. Solve 3x + 2y = 16 and x + 2y = 8.
2. Solve 5x + 2y = 20 and 3x − 4y = 25.
3. Two pens and a ruler cost $5. One pen and two rulers cost $4. Find the cost of a pen.
4. Solve y = x + 2 and y = x² − 4.

Answers
1. Subtract: 2x = 8, so x = 4 and y = 2.
2. Double the first: 10x + 4y = 40. Add: 13x = 65, so x = 5 and y = −2.5.
3. 2p + r = 5 and p + 2r = 4. p = $2, r = $1.
4. x² − x − 6 = 0, so x = 3, y = 5 or x = −2, y = 0.`,
  },
  {
    subject: 'Mathematics', title: 'Trigonometry and Pythagoras',
    text: `These work in right-angled triangles. The hypotenuse is the longest side, opposite the right angle.

Pythagoras' theorem
a² + b² = c², where c is the hypotenuse.
Finding the hypotenuse: add the squares. Finding a shorter side: subtract.

SOH CAH TOA
sin θ = opposite / hypotenuse
cos θ = adjacent / hypotenuse
tan θ = opposite / adjacent
Label the sides from the angle you are using, then pick the ratio that uses the two sides you know.
To find an angle, use the inverse: θ = sin⁻¹(opp / hyp), and so on.

Worked example
A ladder 5 m long leans against a wall with its foot 1.4 m from the wall.
Height = √(5² − 1.4²) = √23.04 = 4.8 m.
Angle with the ground = cos⁻¹(1.4 / 5) = 73.7°.

Exam tips
- Make sure the calculator is in degrees.
- Keep full calculator values until the end, then round (3 significant figures, angles to 1 decimal place).

Practice questions
1. A right-angled triangle has hypotenuse 10 cm and an angle of 30°. Find the side opposite the angle.
2. The two shorter sides are 6 cm and 8 cm. Find the hypotenuse and the angle opposite the 6 cm side.
3. A ramp rises 1.2 m over a horizontal distance of 5 m. Find its angle with the ground.

Answers
1. 10 × sin 30° = 5 cm.
2. √(36 + 64) = 10 cm; tan⁻¹(6 / 8) = 36.9°.
3. tan⁻¹(1.2 / 5) = 13.5°.`,
  },
  {
    subject: 'Physics', title: 'Forces and motion',
    text: `Speed = distance / time (m/s).
Acceleration = change in velocity / time taken (m/s²).
Velocity is speed in a given direction, so it is a vector.

Graphs
Distance-time graph: the gradient is the speed. A flat line means the object is still.
Speed-time graph: the gradient is the acceleration; the area under the line is the distance travelled.

Newton's laws in O Level form
- If the resultant force is zero, an object stays still or keeps moving at constant velocity.
- Resultant force = mass × acceleration: F = ma (N = kg × m/s²).
Weight = mass × gravitational field strength: W = mg, with g = 10 N/kg on Earth.
Mass (kg) is the amount of matter and does not change; weight (N) is a force and depends on g.

Terminal velocity
A falling object speeds up until air resistance equals its weight. The resultant force is then zero, so it falls at a constant speed.

Practice questions
1. A car goes from 0 to 20 m/s in 5 s. Find its acceleration.
2. The car's mass is 1200 kg. Find the resultant force needed.
3. Using a speed-time graph of the same car, how far did it travel in those 5 s?
4. What is the weight of a 60 kg student on Earth?

Answers
1. a = 20 / 5 = 4 m/s².
2. F = 1200 × 4 = 4800 N.
3. Area of the triangle = 1/2 × 5 × 20 = 50 m.
4. W = 60 × 10 = 600 N.`,
  },
  {
    subject: 'Physics', title: 'Electricity: current, voltage and resistance',
    text: `Current (I, amperes A) is the rate of flow of charge: Q = It, charge in coulombs C.
Voltage (potential difference V, volts) is the energy given to each coulomb of charge.
Resistance (R, ohms) opposes the current: V = IR.
Power: P = IV, also P = I²R. Energy = Pt.

Series circuits
- The same current everywhere.
- The voltages across the parts add up to the supply voltage.
- Total resistance R = R1 + R2.

Parallel circuits
- The voltage across each branch equals the supply.
- The branch currents add up to the total current.
- Total resistance is less than the smallest branch: 1/R = 1/R1 + 1/R2.

Meters
An ammeter goes in series. A voltmeter goes in parallel across the part.

Practice questions
1. A 12 V supply drives a current through a 4 Ω resistor. Find the current and the power.
2. Find the total resistance of 2 Ω and 4 Ω in series.
3. Find the total resistance of 6 Ω and 3 Ω in parallel.
4. A current of 2 A flows for 30 s. How much charge passes?

Answers
1. I = 12 / 4 = 3 A; P = 12 × 3 = 36 W.
2. 2 + 4 = 6 Ω.
3. 1/R = 1/6 + 1/3 = 1/2, so R = 2 Ω.
4. Q = 2 × 30 = 60 C.`,
  },
  {
    subject: 'Physics', title: 'Energy, work and power',
    text: `Energy is never made or destroyed, only transferred from one store to another (conservation of energy).

Stores and formulas
Kinetic energy: KE = 1/2 mv².
Gravitational potential energy: GPE = mgh.
Work done = force × distance moved in the direction of the force: W = Fd (joules).
Power = work done / time taken: P = W / t (watts, J/s).
Efficiency = useful energy output / total energy input × 100%.

Falling objects
As an object falls, GPE turns into KE. Ignoring air resistance, mgh = 1/2 mv², so v = √(2gh).

Energy resources
Renewable: solar, wind, hydroelectric, geothermal, tidal, waves. Non-renewable: coal, oil, gas, nuclear.
Most power stations turn a turbine that drives a generator.

Practice questions
1. Find the kinetic energy of a 2 kg ball moving at 3 m/s.
2. A 50 kg student climbs stairs 4 m high. Find the gain in GPE.
3. The climb takes 10 s. Find the useful power.
4. A motor takes in 400 J and does 300 J of useful work. Find its efficiency.

Answers
1. 1/2 × 2 × 3² = 9 J.
2. 50 × 10 × 4 = 2000 J.
3. 2000 / 10 = 200 W.
4. 300 / 400 × 100% = 75%.`,
  },
  {
    subject: 'Chemistry', title: 'The mole and calculations',
    text: `One mole is the amount of a substance containing 6.02 × 10²³ particles (the Avogadro constant).

Key formulas
moles = mass / Mr (Ar for elements).
Mr = sum of the relative atomic masses in the formula: CO₂ = 12 + 2 × 16 = 44.
concentration (mol/dm³) = moles / volume (dm³). 1 dm³ = 1000 cm³.
gas volume at room temperature and pressure = moles × 24 dm³.

Reacting masses in 3 steps
1. Moles of what you know.
2. Use the balanced equation's ratio.
3. Turn moles back into mass or volume.
Example: CaCO₃ → CaO + CO₂. 10 g CaCO₃ (Mr 100) = 0.1 mol, which gives 0.1 mol CO₂ = 0.1 × 44 = 4.4 g.

Percentage yield = actual yield / theoretical yield × 100%.

Practice questions
1. How many moles are in 36 g of water (Mr 18)?
2. 4 g of NaOH (Mr 40) is dissolved to make 250 cm³ of solution. Find the concentration.
3. What volume does 0.5 mol of CO₂ take up at room temperature and pressure?
4. Mg + 2HCl → MgCl₂ + H₂. What mass of hydrogen comes from 0.2 mol of Mg?

Answers
1. 36 / 18 = 2 mol.
2. 0.1 mol in 0.25 dm³ = 0.4 mol/dm³.
3. 0.5 × 24 = 12 dm³.
4. 0.2 mol of H₂ × 2 = 0.4 g.`,
  },
  {
    subject: 'Chemistry', title: 'Acids, bases and salts',
    text: `Acids have a pH below 7 and give H⁺ ions in water. Alkalis have a pH above 7 and give OH⁻ ions. Pure water is neutral, pH 7.
Strong acids (hydrochloric, sulfuric, nitric) ionise completely; weak acids (ethanoic) only partly.

Reactions of acids
acid + metal → salt + hydrogen
acid + base (metal oxide or hydroxide) → salt + water
acid + carbonate → salt + water + carbon dioxide
Neutralisation: H⁺ + OH⁻ → H₂O.

Naming salts
Hydrochloric acid makes chlorides, sulfuric acid makes sulfates, nitric acid makes nitrates.

Gas tests
Hydrogen: a lit splint gives a squeaky pop.
Carbon dioxide: turns limewater milky.
Oxygen: relights a glowing splint.

Making a soluble salt from an insoluble base
Add excess base to the acid, filter off what is left, warm the filtrate to crystallise, then dry the crystals.

Practice questions
1. Name the salt made from zinc and sulfuric acid, and the gas given off.
2. What is the pH of a neutral solution?
3. Write the word equation for calcium carbonate and hydrochloric acid.
4. Why is excess base used when making a salt?

Answers
1. Zinc sulfate; hydrogen.
2. 7.
3. calcium carbonate + hydrochloric acid → calcium chloride + water + carbon dioxide.
4. So that all the acid is used up; the extra solid is easy to filter off.`,
  },
  {
    subject: 'Chemistry', title: 'Atomic structure and bonding',
    text: `Atoms contain protons (charge +1, mass 1) and neutrons (charge 0, mass 1) in the nucleus, with electrons (charge −1, almost no mass) in shells.
Proton number = number of protons. Nucleon number = protons + neutrons.
Isotopes are atoms of the same element with different numbers of neutrons.

Electron shells
They fill 2, then 8, then 8. Sodium (11) is 2,8,1. Chlorine (17) is 2,8,7.
The group number is the number of outer electrons; the period is the number of shells.

Ionic bonding (metal and non-metal)
Metals lose electrons to make positive ions; non-metals gain electrons to make negative ions. The ions attract strongly.
Ionic compounds have high melting points and conduct electricity when molten or dissolved.

Covalent bonding (non-metals)
Atoms share pairs of electrons. Simple molecules (H₂O, CO₂) have low melting points and do not conduct.
Giant covalent structures (diamond, graphite) have very high melting points. Graphite conducts because it has free electrons.

Practice questions
1. How many neutrons are in carbon-14 (proton number 6)?
2. Write the electron arrangement of magnesium (12).
3. How many electrons does a Mg²⁺ ion have?
4. Why does molten sodium chloride conduct electricity?

Answers
1. 14 − 6 = 8.
2. 2,8,2.
3. 12 − 2 = 10.
4. Its ions are free to move.`,
  },
  {
    subject: 'Biology', title: 'Cells and movement in and out of cells',
    text: `All living things are made of cells.

Parts of a cell
Animal and plant cells: nucleus (controls the cell, holds DNA), cytoplasm (where reactions happen), cell membrane (controls what enters and leaves), mitochondria (aerobic respiration), ribosomes (make proteins).
Plant cells also have: a cell wall (cellulose, gives shape), chloroplasts (photosynthesis), a large permanent vacuole (cell sap).

Magnification = image size / actual size. Change both to the same unit first (1 mm = 1000 µm).

Movement in and out of cells
Diffusion: net movement of particles from a higher to a lower concentration, down a gradient. No energy needed.
Osmosis: net movement of water through a partially permeable membrane, from a dilute solution to a concentrated one.
Active transport: movement against a concentration gradient, using energy from respiration.

Plant cells in water become turgid; in strong sugar solution they lose water and become plasmolysed.

Practice questions
1. Name two structures found in plant cells but not animal cells.
2. A drawing of a cell is 50 mm long. The real cell is 0.1 mm long. Find the magnification.
3. Which process moves mineral ions into root hair cells against a gradient?
4. What happens to a red blood cell placed in pure water, and why?

Answers
1. Any two of: cell wall, chloroplasts, large permanent vacuole.
2. 50 / 0.1 = ×500.
3. Active transport.
4. It takes in water by osmosis, swells and bursts, because it has no cell wall.`,
  },
  {
    subject: 'Biology', title: 'Photosynthesis',
    text: `Photosynthesis is how plants make carbohydrates from raw materials using energy from light.

Equations
carbon dioxide + water → glucose + oxygen (light energy, chlorophyll)
6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂

Where it happens
In chloroplasts, mostly in the palisade mesophyll cells near the top of the leaf. Chlorophyll absorbs light energy.
Carbon dioxide enters through stomata and diffuses through air spaces. Water arrives through the xylem.

What the glucose is used for
Respiration, making starch (storage), cellulose (cell walls), sucrose (transported in the phloem) and, with nitrates, proteins.

Limiting factors
Light intensity, carbon dioxide concentration and temperature. The one in shortest supply limits the rate.

Testing a leaf for starch
Boil it in water (kills it), boil in ethanol in a water bath (removes chlorophyll), rinse in water (softens it), add iodine. Blue-black means starch is present.

Practice questions
1. Write the balanced symbol equation for photosynthesis.
2. Why is the leaf boiled in ethanol before the iodine test?
3. Name three factors that can limit the rate of photosynthesis.
4. In which tissue does most photosynthesis take place?

Answers
1. 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂.
2. To remove the chlorophyll so the colour change is easy to see.
3. Light intensity, carbon dioxide concentration, temperature.
4. The palisade mesophyll.`,
  },
  {
    subject: 'Biology', title: 'Enzymes and digestion',
    text: `Enzymes are proteins that act as biological catalysts: they speed up reactions without being used up.

How enzymes work
The substrate fits into the enzyme's active site, which has a matching shape (lock and key). The products then leave.
Each enzyme works best at an optimum temperature (about 37 °C in humans) and an optimum pH.
Above the optimum, the active site changes shape and the enzyme is denatured; the substrate no longer fits.
At low temperatures enzymes work slowly but are not denatured.

Digestive enzymes
Amylase: starch → maltose (mouth and small intestine).
Protease (for example pepsin in the stomach): proteins → amino acids.
Lipase: fats → fatty acids and glycerol (small intestine).
Bile, made in the liver, emulsifies fats into small droplets, giving lipase a bigger surface area. It also neutralises stomach acid.

Absorption
Small food molecules are absorbed in the small intestine. Villi give it a huge surface area, with thin walls and a good blood supply.

Practice questions
1. What is an enzyme?
2. Why does an enzyme stop working at 60 °C?
3. Which enzyme breaks down starch, and what does it make?
4. How does bile help fat digestion?

Answers
1. A protein that speeds up a reaction without being used up (a biological catalyst).
2. It is denatured: the active site changes shape, so the substrate no longer fits.
3. Amylase; maltose.
4. It emulsifies fats into small droplets, so lipase has more surface area to work on.`,
  },
]

/** Library notes for a subject, matched by its name; every note when the name matches none (e.g. "Science"). */
export function libraryFor(subjectName: string): LibraryNote[] {
  const n = subjectName.toLowerCase()
  const key = /math/.test(n) ? 'Mathematics' : /phys/.test(n) ? 'Physics' : /chem/.test(n) ? 'Chemistry' : /bio/.test(n) ? 'Biology' : ''
  const match = LIBRARY.filter((x) => x.subject === key)
  return match.length ? match : LIBRARY
}
