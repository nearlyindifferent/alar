import { INKS } from '../../lib/sketch'
import { accent, Arrow, Flow, ink, Label, paper, Part } from './parts'

export function Atom() {
  return <>
    <Part step={0}>
      {[[161,95],[190,79],[190,111],[180,95],[170,79],[199,95],[170,111]].map(([x,y], i) =>
        <circle key={i} cx={x} cy={y} r="10.5" fill={i < 4 ? ink : accent} />)}
      <path d="M166 79h8m-4 -4v8M195 95h8m-4 -4v8M166 111h8m-4 -4v8" stroke="white" strokeWidth="2.5" />
    </Part>
    {[49, 79].map((r, i) => <Part step={i+1} key={r}>
      <circle cx="180" cy="95" r={r} stroke={ink} strokeWidth="2" fill="none" />
      <g transform={`rotate(${i ? -32 : 56} 180 95)`}>
        <g className="ill-turn" style={{animationDuration: i ? '32s' : '21s'}}>
          <circle cx="180" cy="95" r={r + 10} fill="none" />
          {(i ? [1] : [-1, 1]).map(side =>
            <circle key={side} cx={180 + r * side} cy="95" r="9" fill={accent} stroke={paper} strokeWidth="2" />)}
        </g>
      </g>
    </Part>)}
    <Label step={0} x={81} y={28} to={[122,42]}>Shell</Label>
    <Label step={1} x={79} y={113} to={[157,96]}>Nucleus</Label>
    <Label step={2} x={276} y={118} to={[199,101]}>Proton</Label>
    <Label step={3} x={265} y={159} to={[190,112]}>Neutron</Label>
    <g className="ill-tag" style={{animationDelay:'1.65s'}} fill={ink}>
      <circle cx="275" cy="25" r="7" fill={accent} /><text x="288" y="30">Electron</text>
    </g>
  </>
}

export function Circuit() {
  return <>
    <Part step={0}>
      <path d="M89 86V54Q89 37 106 37H250Q268 37 268 55V134Q268 152 250 152H107Q89 152 89 135V104"
        stroke={ink} fill="none" strokeWidth="5" />
    </Part>
    <Part step={1}>
      <path d="M65 86H113M77 104H101" stroke={accent} strokeWidth="6" />
      <path d="M63 69h10m-5 -5v10M63 118h10" stroke={ink} strokeWidth="3" />
    </Part>
    <Part step={2}>
      <circle cx="268" cy="95" r="27" stroke={ink} strokeWidth="4" fill={INKS.orange} />
      <path d="M250 77L286 113M286 77L250 113" stroke={ink} strokeWidth="4" />
      <g className="ill-beat" stroke={INKS.orange} strokeWidth="5">
        {[-45, 0, 45, 135, 180, 225].map(a => <path key={a} transform={`rotate(${a} 268 95)`} d="M305 95h9" />)}
      </g>
    </Part>
    <Part step={3}>
      <path d="M154 37H206" stroke={accent} strokeWidth="8" />
      {[154,206].map(x => <circle key={x} cx={x} cy="37" r="7" fill={paper} stroke={accent} strokeWidth="5" />)}
    </Part>
    <Part step={4}>
      <Flow d="M89 78V54Q89 37 106 37H144M217 37H250Q268 37 268 55V62M268 127V134Q268 152 250 152H107Q89 152 89 135V111" color={paper} />
      <Arrow x={203} y={131} angle={180} length={46} />
    </Part>
    <Label step={0} x={40} y={94} to={[75,86]}>Cell</Label>
    <Label step={1} x={129} y={14} to={[173,37]}>Switch</Label>
    <Label step={2} x={312} y={36} to={[282,79]}>Bulb</Label>
    <Label step={3} x={191} y={177} to={[127,152]}>Wire</Label>
    <Part step={4}><text x="180" y="108" textAnchor="middle" fill={ink}>Current</text></Part>
  </>
}

export function Forces() {
  return <>
    <Part step={0}>
      <rect x="140" y="64" width="80" height="62" rx="16" fill={accent} />
      <path d="M71 126H289" stroke={ink} strokeWidth="4" />
      <path d="M90 127l-7 7M108 127l-7 7M126 127l-7 7M243 127l-7 7M261 127l-7 7M279 127l-7 7" stroke={ink} strokeWidth="2.5" />
      <circle cx="180" cy="95" r="5" fill="white" />
    </Part>
    <Part step={1}><Arrow x={180} y={134} angle={90} length={38} /></Part>
    <Part step={2}><Arrow x={180} y={55} angle={-90} length={38} /></Part>
    <Part step={3}><Arrow x={229} y={95} angle={0} length={83} /></Part>
    <Part step={4}><Arrow x={131} y={95} angle={180} length={55} /></Part>
    <Label step={0} x={232} y={167} to={[180,150]}>Weight</Label>
    <Label step={1} x={133} y={24} to={[180,42]}>Normal force</Label>
    <Label step={2} x={283} y={64} to={[261,95]}>Push</Label>
    <Label step={3} x={71} y={63} to={[106,95]}>Friction</Label>
  </>
}

const particles = [
  Array.from({length: 12}, (_, i) => [i % 4 * 18 + 20, 112 - Math.floor(i / 4) * 18]),
  [[18,110],[37,114],[55,106],[76,114],[26,93],[45,88],[65,88],[80,96],[14,78],[33,73],[57,71],[77,68]],
  [[18,28],[60,16],[77,44],[40,42],[20,61],[58,64],[79,80],[43,86],[15,97],[67,112],[35,117],[82,18]],
]

export function States() {
  return <>
    {particles.map((points, i) => <g key={i} transform={`translate(${14 + 119*i} 4)`}>
      <Part step={i}>
        <rect x="0" y="0" width="94" height="130" rx="23" fill="none" stroke={ink} strokeWidth="3" />
      </Part>
      <Part step={i+2}>
        {points.map(([x,y], j) => <circle key={j} cx={x} cy={y} r="7.5" fill={accent}
          className={i === 2 ? 'ill-drift' : 'ill-bob'}
          style={{ animationDelay: 2 + .23 * j + 's', animationDuration: [1.8, 4, 2.8][i] + 's' }} />)}
      </Part>
      <g className="ill-tag" style={{animationDelay: 1.3 + i*.16 + 's'}} fill={ink}>
        <path d="M47 130V146" stroke={ink} strokeWidth="2" />
        <text x="47" y="166" textAnchor="middle">{['Solid','Liquid','Gas'][i]}</text>
      </g>
    </g>)}
  </>
}
