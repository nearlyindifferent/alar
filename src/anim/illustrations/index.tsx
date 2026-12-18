import { AnimalCell, PlantCell } from './Cells'
import { Digestion, Eye, Heart } from './Anatomy'
import { Photosynthesis, WaterCycle } from './Nature'
import { Atom, Circuit, Forces, States } from './Physics'
import { Fraction, NumberLine, Pythagoras } from './Maths'
import { illustrationFor, titles, type Topic } from './matcher'
import './illustrations.css'

export { illustrationFor, type Topic } from './matcher'

const drawings = {
  plantCell: PlantCell, animalCell: AnimalCell, heart: Heart, waterCycle: WaterCycle,
  photosynthesis: Photosynthesis, atom: Atom, circuit: Circuit, forces: Forces, states: States,
  pythagoras: Pythagoras, fraction: Fraction, numberLine: NumberLine, digestion: Digestion, eye: Eye,
}

export function Illustration({ topic }: { topic: Topic }) {
  const Drawing = drawings[topic]
  return <svg className="alar-illustration" viewBox="0 0 360 190" role="img"
    aria-label={titles[topic]} data-topic={topic}>
    <Drawing />
  </svg>
}

export function ReadingIllustration({ text }: { text: string }) {
  const topic = illustrationFor(text)
  return topic ? <Illustration topic={topic} /> : null
}
