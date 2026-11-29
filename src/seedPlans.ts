import type { Plan } from './types'

// Training days from the user's plans (GK, Push/Pull/Legs, Push/Pull), seeded once per device.
// Exercise ids refer to SEED_EXERCISES; set ranges like 2-3 use the upper bound.
const AT = '2026-11-29T00:00:00.000Z'

const SEED: [name: string, exercises: [id: string, sets: number][]][] = [
  ['GK A', [['xl-hackenschmidt', 3], ['xl-beinbeuger-liegend', 3], ['xl-brustpresse-flach', 3], ['xl-t-bar-rudern', 2], ['xl-seitheben-maschine', 3], ['xl-latzug-eng', 2], ['xl-trizeps-oberarm-oben', 2], ['xl-preacher-curls-weggedreht', 2], ['xl-bauchpresse', 2], ['xl-wadenheben-stehend', 2]]],
  ['GK B', [['xl-rdls-knie-leicht-gebeugt', 3], ['xl-beinstrecker-nach-hinten-gelehnt', 3], ['xl-trapez-rudern-breit', 2], ['xl-latzug-breit', 2], ['xl-flys-maschine', 3], ['xl-seitheben-kurzhanteln', 3], ['xl-trizeps-oberarm-unten', 3], ['xl-curls-hinter-dem-koerper', 2], ['xl-bauchpresse', 2], ['xl-wadenheben-stehend', 2]]],
  ['GK C', [['xl-brustpresse-schraeg', 3], ['xl-lat-rudern-maschine', 2], ['xl-trapez-rudern', 2], ['xl-beinpresse', 3], ['xl-beinbeuger-sitzend', 3], ['xl-seitheben-kabelturm', 3], ['xl-butterfly-reverse', 2], ['xl-trizeps-oberarm-oben', 2], ['xl-curls-beliebig', 2], ['xl-bauchpresse', 2], ['xl-wadenheben-stehend', 2]]],
  ['Push A', [['xl-brustpresse-flach', 2], ['xl-brustpresse-schraeg', 2], ['xl-flys-maschine', 2], ['xl-brosep-flys-kurzhantel', 2], ['xl-seitheben-maschine', 5], ['xl-trizeps-oberarm-oben', 4]]],
  ['Pull A', [['xl-latzug-eng', 2], ['xl-lat-pull-around', 3], ['xl-trapez-rudern-breit', 4], ['xl-preacher-curls-weggedreht', 4], ['xl-butterfly-reverse', 3], ['xl-shruggs-leicht-vorgelehnt', 2]]],
  ['Legs A', [['xl-wadenheben-stehend', 4], ['xl-hackenschmidt', 2], ['xl-beinstrecker-nach-hinten-gelehnt', 3], ['xl-adduktoren', 1], ['xl-rdls-knie-leicht-gebeugt', 2], ['xl-beinbeuger-sitzend', 2], ['xl-beinbeuger-liegend', 1], ['xl-bauchpresse', 4]]],
  ['Push B', [['xl-super-incline-multipresse', 2], ['xl-brustpresse-flach', 2], ['xl-brosep-flys-kurzhantel', 2], ['xl-flys-maschine', 2], ['xl-seitheben-kabelturm', 5], ['xl-trizeps-oberarm-unten', 4]]],
  ['Pull B', [['xl-t-bar-rudern', 2], ['xl-latzug-breit', 3], ['xl-ueberzuege', 3], ['xl-curls-hinter-dem-koerper', 4], ['xl-butterfly-reverse', 2], ['xl-shruggs-stark-vorgelehnt', 2]]],
  ['Legs B', [['xl-rdls-knie-leicht-gebeugt', 2], ['xl-beinpresse-einbeinig', 3], ['xl-adduktoren', 1], ['xl-beinstrecker-nach-hinten-gelehnt', 3], ['xl-beinbeuger-sitzend', 2], ['xl-beinbeuger-liegend', 1], ['xl-wadenheben-stehend', 4], ['xl-bauchpresse', 4]]],
  ['PP Push A', [['xl-beinstrecker-nach-hinten-gelehnt', 3], ['xl-wadenheben-stehend', 4], ['xl-hackenschmidt', 2], ['xl-adduktoren', 3], ['xl-brustpresse-flach', 2], ['xl-brustpresse-schraeg', 2], ['xl-brosep-flys-kurzhantel', 2], ['xl-flys-maschine', 2], ['xl-seitheben-stehend', 5], ['xl-trizeps-oberarm-oben', 4]]],
  ['PP Pull A', [['xl-rdls-knie-leicht-gebeugt', 2], ['xl-beinbeuger-sitzend', 2], ['xl-beinbeuger-liegend', 2], ['xl-latzug-eng', 3], ['xl-lat-rudern-eng', 3], ['xl-trapez-rudern-breit', 3], ['xl-preacher-curls-weggedreht', 4], ['xl-butterfly-reverse', 2], ['xl-bauchpresse', 4]]],
  ['PP Push B', [['xl-super-incline-multipresse', 2], ['xl-flys-maschine', 4], ['xl-brosep-flys-kurzhantel', 2], ['xl-beinstrecker-nach-hinten-gelehnt', 3], ['xl-beinpresse-einbeinig', 2], ['xl-adduktoren', 3], ['xl-seitheben-kabelturm', 5], ['xl-trizeps-oberarm-unten', 4], ['xl-wadenheben-stehend', 4]]],
  ['PP Pull B', [['xl-t-bar-rudern', 2], ['xl-latzug-breit', 3], ['xl-ueberzuege', 3], ['xl-rdls-knie-leicht-gebeugt', 2], ['xl-beinbeuger-sitzend', 2], ['xl-beinbeuger-liegend', 2], ['xl-curls-hinter-dem-koerper', 4], ['xl-butterfly-reverse', 2], ['xl-bauchpresse', 4]]],
]

export const SEED_PLANS: Plan[] = SEED.map(([name, items]) => ({
  id: 'xlp-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  name,
  exerciseIds: items.map(([id]) => id),
  sets: Object.fromEntries(items),
  updatedAt: AT,
}))
