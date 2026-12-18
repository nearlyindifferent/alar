import { INKS } from '../../lib/sketch'
import { accent, black, Label, Part } from './parts'

function Nucleus({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <g className="ill-drift">
      <path fill={black} d="M-18 -2C-18 -14 -8 -20 3 -18S20 -8 18 3S6 21 -5 17S-19 9 -18 -2Z" />
      <circle cx="3" cy="-2" r="6" fill="white" />
      <circle cx="-6" cy="6" r="2" fill="white" />
    </g>
  </g>
}

function Organelle({ x, y, angle, green }: { x: number; y: number; angle: number; green?: boolean }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <g className="ill-drift" fill={green ? INKS.green : accent}>
      {green ? <ellipse rx="16" ry="9" /> :
        <path d="M-18 1C-17 -10 0 -14 13 -8C25 -2 16 12 6 8C0 5 -2 5 -8 9Q-20 12 -18 1Z" />}
      <path d={green ? 'M-7 -3V3M-2 -4V4M3 -4V4M8 -2V2' : 'M-12 2Q-8 -7 -5 -2T1 -3T7 -2L12 1'}
        stroke="white" strokeWidth="2.3" fill="none" />
    </g>
  </g>
}

function Specks({ points }: { points: number[][] }) {
  return <g fill={black} className="ill-drift" style={{ animationDirection: 'reverse' }}>
    {points.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 3 ? 1.7 : 2.5} />)}
  </g>
}

export function PlantCell() {
  return <>
    <Part step={0}>
      <path fill={accent} d="M96 54Q94 18 131 16L223 10Q262 8 263 44L266 132Q268 171 233 174L141 181Q98 183 98 148Z" />
      <path stroke="white" strokeWidth="6" fill="white" d="M107 55Q106 29 133 27L222 21Q252 19 252 47L255 132Q256 162 230 163L141 170Q110 171 109 145Z" />
      <path stroke={black} strokeWidth="2.5" fill="none" d="M109 56Q108 31 134 29L222 23Q250 21 250 47L253 132Q254 160 230 161L141 168Q112 169 111 145Z" />
    </Part>
    <Part step={1}>
      <path className="ill-drift" fill={accent} d="M163 56C184 37 220 46 224 71C228 93 214 91 213 113C212 141 174 153 151 130C128 108 159 99 158 83Q154 64 163 56Z" />
    </Part>
    <Part step={2}><Nucleus x={133} y={82} /></Part>
    <Part step={3}>
      <Organelle x={137} y={45} angle={-18} green />
      <Organelle x={235} y={88} angle={102} green />
      <Organelle x={226} y={142} angle={-28} green />
      <Organelle x={133} y={145} angle={35} green />
    </Part>
    <Part step={4}>
      <Specks points={[[174,40],[184,36],[236,47],[229,58],[123,114],[131,109],[125,124],[194,150],[156,151],[239,115]]} />
    </Part>
    <Label step={0} x={74} y={27} to={[101,44]}>Cell wall</Label>
    <Label step={1} x={84} y={84} to={[128,82]}>Nucleus</Label>
    <Label step={2} x={91} y={157} to={[130,145]}>Chloroplast</Label>
    <Label step={3} x={278} y={25} to={[250,50]}>Membrane</Label>
    <Label step={4} x={290} y={78} to={[199,85]}>Vacuole</Label>
    <Label step={5} x={275} y={146} to={[232,121]}>Cytoplasm</Label>
  </>
}

export function AnimalCell() {
  return <>
    <Part step={0}>
      <path stroke={accent} strokeWidth="8" fill="white" d="M109 59C119 23 151 7 192 16C223 23 223 39 245 58C278 88 255 145 229 162C202 179 181 164 155 173C126 182 90 152 95 119C98 97 103 83 109 59Z" />
    </Part>
    <Part step={1}><g transform="translate(162 90) scale(1.55)"><Nucleus x={0} y={0} /></g></Part>
    <Part step={2}>
      <Organelle x={167} y={41} angle={-10} />
      <Organelle x={126} y={132} angle={48} />
      <Organelle x={220} y={133} angle={-33} />
    </Part>
    <Part step={3}>
      <g className="ill-drift" fill="none" stroke={accent} strokeWidth="5">
        <path d="M199 67Q211 85 199 101M207 61Q223 82 207 108M222 68Q231 85 220 100" />
        <circle cx="210" cy="50" r="1.5" /><circle cx="231" cy="110" r="1" />
      </g>
    </Part>
    <Part step={4}>
      <Specks points={[[118,83],[122,92],[113,100],[137,55],[193,44],[180,132],[172,143],[164,134],[239,79],[243,89],[187,153],[154,154]]} />
    </Part>
    <Label step={0} x={90} y={37} to={[110,55]}>Membrane</Label>
    <Label step={1} x={81} y={92} to={[151,89]}>Nucleus</Label>
    <Label step={2} x={94} y={158} to={[166,135]}>Ribosomes</Label>
    <Label step={3} x={275} y={56} to={[235,69]}>Cytoplasm</Label>
    <Label step={4} x={251} y={162} to={[223,132]}>Mitochondrion</Label>
  </>
}
