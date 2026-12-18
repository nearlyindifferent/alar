import { liquidArm } from '../Gooey'
import { INKS } from '../../lib/sketch'
import { accent, Arrow, Flow, ink, Label, paper, Part } from './parts'

function Sun({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} fill={INKS.orange}>
    <g className="ill-turn">
      <circle r="18" />
      {Array.from({ length: 8 }, (_, i) =>
        <path key={i} transform={`rotate(${i * 45})`} d={liquidArm(18, 29, 3.4, .25, .8, 4)} />)}
    </g>
  </g>
}

export function WaterCycle() {
  return <>
    <Part step={0}>
      <path d="M42 145Q95 140 143 125C172 116 171 68 199 90C222 108 225 66 248 78Q262 83 276 112Q284 132 319 142Q337 151 308 155H49Z" fill={ink} />
      <path d="M222 96L236 83Q243 76 250 85L260 98L245 93L239 98L232 94Z" fill={paper} />
      <path d="M31 139Q47 130 65 136T99 135Q110 131 127 138T164 141Q210 141 192 151Q154 168 62 162Q13 158 31 139Z" fill={accent} />
      <path stroke="white" strokeWidth="3" fill="none" d="M56 147Q65 151 74 147T93 147M125 151Q131 154 140 151" />
    </Part>
    <Part step={1}>
      <Sun x={67} y={39} />
      <path d="M113 119Q104 73 151 47" fill="none" stroke={accent} strokeWidth="12" />
      <path d="M158 37L132 47L152 62Z" fill={accent} stroke={accent} strokeWidth="4" />
    </Part>
    <Part step={2}>
      <g className="ill-bob" fill={accent}>
        <path d="M170 58C149 57 152 32 171 34C176 4 211 5 217 26Q238 20 241 39C258 40 256 59 238 59Z" />
        <circle cx="259" cy="49" r="4" />
      </g>
    </Part>
    <Part step={3}>
      <g stroke={accent} strokeWidth="5">
        <path d="M176 66L172 76M192 66L190 73M208 66L203 85M224 66L220 77M240 66L239 69" />
      </g>
      <path d="M237 110C214 109 244 127 211 129Q177 129 158 147" stroke={paper} strokeWidth="17" fill="none" />
      <path d="M237 110C214 109 244 127 211 129Q177 129 158 147" stroke={accent} strokeWidth="11" fill="none" />
    </Part>
    <Part step={4}>
      <Flow d="M113 119Q104 73 151 47" />
      <Flow d="M237 110C214 109 244 127 211 129Q177 129 158 147" />
      <Flow d="M176 66L172 76M192 66L190 73M208 66L203 85M224 66L220 77" color={paper} />
    </Part>
    <Label step={0} x={91} y={101} to={[112,97]}>Evaporation</Label>
    <Label step={1} x={248} y={16} to={[212,36]}>Condensation</Label>
    <Label step={2} x={277} y={68} to={[222,73]}>Rainfall</Label>
    <Label step={3} x={282} y={114} to={[227,119]}>Runoff</Label>
    <Label step={4} x={148} y={179} to={[102,155]}>Collection</Label>
  </>
}

export function Photosynthesis() {
  return <>
    <Part step={0}>
      <g className="ill-drift">
        <path d="M140 140C95 70 188 42 227 25C248 16 246 31 244 55C241 100 218 168 140 140Z" fill={INKS.green} />
        <g fill="none" strokeWidth="4">
          <path d="M122 171Q135 141 155 124" stroke={INKS.green} strokeWidth="8" />
          <path d="M139 141L222 50M165 112Q151 100 154 84M165 112Q190 115 205 106M194 79L193 60M194 79Q208 81 221 74" stroke="white" />
        </g>
      </g>
    </Part>
    <Part step={1}><Sun x={75} y={47} /><Arrow x={104} y={60} angle={29} length={39} /></Part>
    <Part step={2}>
      <Arrow x={59} y={115} angle={0} length={54} />
      <text x="27" y="120" fill={ink}>CO₂</text>
    </Part>
    <Part step={3}>
      <Arrow x={244} y={96} angle={0} length={53} />
      <text x="311" y="101" fill={ink}>O₂</text>
    </Part>
    <Part step={4}><Arrow x={79} y={173} angle={-25} length={40} /></Part>
    <Label step={0} x={136} y={18} to={[91,38]}>Sunlight</Label>
    <Label step={1} x={285} y={36} to={[223,64]}>Leaf</Label>
    <Label step={2} x={68} y={171} to={[91,167]}>Water</Label>
    <Label step={3} x={259} y={162} to={[192,127]}>Chlorophyll</Label>
  </>
}
