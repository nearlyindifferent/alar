import { INKS } from '../../lib/sketch'
import { accent, black, Flow, ink, Label, paper, Part } from './parts'

export function Heart() {
  const red = INKS.red
  return <>
    <Part step={0}>
      <g stroke={red} fill="none" strokeWidth="19">
        <path d="M187 122C186 74 152 24 192 24Q223 23 222 59M202 74L258 57" />
        <path d="M182 26L178 13M198 23L201 10M212 30L220 19" strokeWidth="9" />
      </g>
    </Part>
    <Part step={1}>
      <g className="ill-beat">
        <path fill={red} d="M188 70C197 40 238 48 244 87C251 123 226 182 205 181Q184 180 151 149Z" />
        <path fill={accent} d="M185 73C177 56 146 39 121 60C76 98 138 150 198 178Q200 116 185 73Z" />
        <path d="M190 70Q208 123 201 174" fill="none" stroke={paper} strokeWidth="5" />
      </g>
    </Part>
    <Part step={2}>
      <path stroke={accent} strokeWidth="21" fill="none" d="M125 29V80M156 126Q179 77 161 62Q150 49 120 50H99" />
      <path d="M124 92Q117 58 137 64T149 93ZM138 103L168 102Q186 109 185 154Q144 139 138 103Z
        M201 84Q192 61 215 63Q233 65 230 84ZM204 94L232 92Q229 131 211 152Z" fill="white" />
    </Part>
    <Part step={3}>
      <path d="M125 44C125 84 154 96 161 118Q163 132 168 125Q186 80 168 61Q156 48 127 49" fill="none" stroke={accent} strokeWidth="10" />
      <path d="M241 63Q216 69 217 97L215 114Q212 130 207 112L182 47" fill="none" stroke={red} strokeWidth="10" />
    </Part>
    <Part step={4}>
      <Flow d="M125 29C125 84 154 96 161 118Q163 132 168 125Q186 80 168 61Q156 48 127 49H99" />
      <Flow d="M255 58Q216 69 217 97L215 114Q212 130 207 112L182 47" />
      <Flow d="M176 43Q171 22 195 24Q218 25 221 45" />
    </Part>
    <Label step={0} x={88} y={19} to={[125,32]}>Vena cava</Label>
    <Label step={1} x={88} y={77} to={[133,79]}>Right atrium</Label>
    <Label step={2} x={116} y={157} to={[156,122]}>Right ventricle</Label>
    <Label step={3} x={266} y={21} to={[219,39]}>Aorta</Label>
    <Label step={4} x={272} y={79} to={[225,76]}>Left atrium</Label>
    <Label step={5} x={259} y={151} to={[218,122]}>Left ventricle</Label>
  </>
}

export function Digestion() {
  return <>
    <Part step={0}>
      <path fill={accent} d="M154 11Q161 4 177 10Q188 11 186 21L179 33V61H161V32Q138 25 154 11Z" />
      <path d="M153 20Q161 25 170 20" fill="none" stroke="white" strokeWidth="4" />
    </Part>
    <Part step={1}>
      <path className="ill-drift" fill={accent} d="M161 56L179 51Q182 63 192 52C215 31 242 64 224 87C205 113 175 78 167 98L151 95Q152 73 182 79Q167 76 161 56Z" />
      <path d="M131 54C140 46 171 50 182 65C168 66 147 88 131 86Q116 83 131 54Z" fill={ink} stroke={paper} strokeWidth="4" />
    </Part>
    <Part step={2}>
      <path d="M157 91Q138 107 165 108H196Q217 108 206 119Q204 122 169 122Q148 122 155 133Q159 136 195 136Q217 136 204 147H148"
        stroke={accent} fill="none" strokeWidth="10" />
    </Part>
    <Part step={3}>
      <path d="M134 151V113Q134 95 149 100Q175 105 210 101Q227 99 227 116V144Q227 162 207 162H191Q178 162 178 178"
        fill="none" stroke={paper} strokeWidth="21" />
      <path d="M134 151V113Q134 95 149 100Q175 105 210 101Q227 99 227 116V144Q227 162 207 162H191Q178 162 178 178"
        fill="none" stroke={ink} strokeWidth="15" />
    </Part>
    <Part step={4}>
      <Flow d="M170 30V48Q170 68 193 66Q215 55 213 72Q211 84 193 80" />
      <Flow d="M169 108H196Q217 108 206 119Q204 122 169 122Q148 122 155 133Q159 136 195 136Q217 136 204 147H148" />
    </Part>
    <Label step={0} x={109} y={15} to={[155,16]}>Mouth</Label>
    <Label step={1} x={255} y={22} to={[170,41]}>Oesophagus</Label>
    <Label step={2} x={80} y={67} to={[145,65]}>Liver</Label>
    <Label step={3} x={272} y={72} to={[209,71]}>Stomach</Label>
    <Label step={4} x={111} y={134} to={[134,123]}>Large intestine</Label>
    <Label step={5} x={249} y={151} to={[198,135]}>Small intestine</Label>
  </>
}

export function Eye() {
  return <>
    <Part step={0}>
      <path d="M235 113Q251 115 272 140" fill="none" stroke={accent} strokeWidth="24" />
      <path d="M112 52C145 -10 255 1 255 95S145 202 112 138Q71 97 112 52Z" stroke={accent} strokeWidth="9" fill="white" />
    </Part>
    <Part step={1}>
      <path d="M181 27C257 36 255 152 180 163" fill="none" stroke={black} strokeWidth="6" />
      <path d="M119 49L123 79M119 141L123 111" stroke={black} strokeWidth="10" />
      <ellipse className="ill-beat" cx="146" cy="95" rx="16" ry="38" fill={accent} />
    </Part>
    <Part step={2}>
      <path d="M38 76L138 88L237 95L138 102L38 114" fill="none" stroke={accent} strokeWidth="2.5" />
      <path d="M131 87L160 90M131 103L160 100" stroke="white" strokeWidth="2.5" />
    </Part>
    <Part step={3}>
      <Flow d="M38 76L138 88L237 95M38 114L138 102L237 95" color={ink} />
    </Part>
    <Label step={0} x={68} y={25} to={[97,75]}>Cornea</Label>
    <Label step={1} x={71} y={150} to={[122,126]}>Iris</Label>
    <Label step={2} x={113} y={176} to={[147,119]}>Lens</Label>
    <Label step={3} x={283} y={46} to={[229,58]}>Retina</Label>
    <Label step={4} x={268} y={170} to={[258,127]}>Optic nerve</Label>
  </>
}
