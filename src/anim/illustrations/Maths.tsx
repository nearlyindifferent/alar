import { accent, Arrow, black, Flow, ink, Label, paper, Part } from './parts'

export function Pythagoras() {
  return <>
    <Part step={0}>
      <path d="M95 32Q95 21 104 28L247 135Q257 143 244 143H105Q95 143 95 133Z" fill={accent} />
    </Part>
    <Part step={1}>
      <path d="M96 122H116V142" stroke="white" strokeWidth="4" fill="none" />
    </Part>
    <Part step={2}>
      <text x="68" y="94" fill={ink}>3</text>
      <text x="168" y="165" fill={ink}>4</text>
    </Part>
    <Part step={3}>
      <text x="181" y="72" fill={ink}>5</text>
      <Flow d="M110 42L229 132" />
    </Part>
    <Part step={4}>
      <text x="296" y="166" fontSize="17" textAnchor="middle" fill={ink}>3² + 4² = 5²</text>
    </Part>
    <Label step={0} x={67} y={143} to={[106,132]}>90°</Label>
    <Label step={1} x={244} y={52} to={[205,104]}>Hypotenuse</Label>
  </>
}

export function Fraction() {
  return <>
    <Part step={0}><circle cx="174" cy="95" r="78" fill="white" stroke={black} strokeWidth="5" /></Part>
    {Array.from({ length: 8 }, (_, i) =>
      <g key={i} transform={`translate(174 95) rotate(${45 * i})`}>
        <Part step={i < 3 ? i + 2 : 1}>
          <g className={i === 1 ? 'ill-bob' : undefined}>
            <path d="M0 0V-77A77 77 0 0 1 54.45 -54.45Z" stroke={i < 3 ? 'white' : black}
              strokeWidth="2.5" fill={i < 3 ? accent : 'white'} />
            <g fill={i < 3 ? 'white' : black}>
              <circle cx="11" cy="-35" r="5" /><circle cx="29" cy="-50" r="6" />
              <circle cx="10" cy="-54" r="3" />
            </g>
            <path d="M6 -66Q26 -65 42 -52" stroke={i < 3 ? 'white' : black} fill="none" strokeWidth="4" />
          </g>
        </Part>
      </g>)}
    <Label step={0} x={83} y={55} to={[130,73]}>One slice</Label>
    <Label step={1} x={277} y={48} to={[217,68]}>3 shaded</Label>
    <Label step={2} x={99} y={167} to={[148,146]}>8 equal slices</Label>
    <Part step={4}>
      <g textAnchor="middle" fill={ink} fontSize="24">
        <text x="300" y="112">3</text>
        <path d="M286 120H314" stroke={ink} strokeWidth="3" />
        <text x="300" y="145">8</text>
      </g>
    </Part>
  </>
}

export function NumberLine() {
  return <>
    <Part step={0}>
      <path d="M17 100H343M26 92L16 100L26 108M334 92L344 100L334 108" stroke={ink} strokeWidth="4" fill="none" />
    </Part>
    <Part step={1}>
      {[-3,-2,-1,0,1,2,3].map(n => <g key={n} transform={`translate(${180 + n * 44} 100)`}>
        <path d="M0 -8V8" stroke={ink} strokeWidth="3" />
        <text y="31" textAnchor="middle" fill={ink}>{n < 0 ? '−' + -n : n}</text>
      </g>)}
    </Part>
    <Part step={2}><circle cx="136" cy="100" r="9" fill={accent} /></Part>
    <Part step={3}>
      <path d="M136 84C149 24 244 24 262 77" stroke={accent} strokeWidth="8" fill="none" />
      <Flow d="M136 84C149 24 244 24 262 77" color="white" />
      <Arrow x={259} y={68} angle={70} length={15} />
      <text x="199" y="27" fill={ink} fontSize="20" textAnchor="middle">+3</text>
    </Part>
    <Part step={4}><circle cx="268" cy="100" r="10" fill={accent} stroke={paper} strokeWidth="2" /></Part>
    <Label step={0} x={88} y={56} to={[136,100]}>Start</Label>
    <Label step={1} x={316} y={55} to={[268,100]}>End</Label>
    <Label step={2} x={143} y={163} to={[180,139]}>Zero</Label>
  </>
}
