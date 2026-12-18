import { expect, test } from 'vitest'
import { settingsCommand } from './settingsCommand'
import { getState } from './store'

const settings = () => getState().settings

test('text size steps up and down through small, normal and large', () => {
  expect(settingsCommand('make the text bigger')?.zoom).toBeGreaterThan(1)
  expect(settings().a11y?.large).toBe(true)
  settingsCommand('make the text smaller')
  expect(settings().a11y?.large).toBe(false)
  settingsCommand('smaller text please')
  expect(settings().a11y?.small).toBe(true)
  settingsCommand('normal text size')
  expect(settings().a11y?.small).toBe(false)
})

test('dark mode, sound, motion, colour, answer style and name', () => {
  settingsCommand('turn on dark mode'); expect(settings().dark).toBe(true)
  settingsCommand('light mode'); expect(settings().dark).toBe(false)
  settingsCommand('turn off sound'); expect(settings().voice).toBe(false)
  settingsCommand('unmute'); expect(settings().voice).toBe(true)
  settingsCommand('reduce motion'); expect(settings().a11y?.calm).toBe(true)
  settingsCommand('turn animations back on'); expect(settings().a11y?.calm).toBe(false)
  settingsCommand('make yourself green'); expect(settings().theme).toBe('green')
  settingsCommand('be more concise'); expect(settings().answerStyle).toBe('concise')
  settingsCommand('call yourself Pip'); expect(settings().blobName).toBe('Pip')
})

test('real questions are left for Blob', () => {
  for (const q of ['why is the sky blue?', 'what is dark matter', 'explain the text in short answers', 'make x bigger than 5 in this inequality',
    'draw a red blood cell', 'how do I make the graph steeper?', 'summarise chapter 2'])
    expect(settingsCommand(q), q).toBeNull()
})

test('board style: clean or sketch', () => {
  settingsCommand('use the sketch style'); expect(settings().boardStyle).toBe('sketch')
  settingsCommand('switch to a clean board'); expect(settings().boardStyle).toBe('clean')
  settingsCommand('use handwriting'); expect(settings().boardStyle).toBe('sketch')
  settingsCommand('make the board look like paper'); expect(settings().boardStyle).toBe('paper')
  settingsCommand('switch to pencil'); expect(settings().boardStyle).toBe('paper')
  settingsCommand('use clean lines'); expect(settings().boardStyle).toBe('clean')
  expect(settingsCommand('draw a clean diagram of the heart')).toBeNull()
})
