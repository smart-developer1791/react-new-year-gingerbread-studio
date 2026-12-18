import { starBorder, starPoints } from './geometry.ts'
import { defaults, normalize, point, swatches, type Mark, type Project, type Shape } from './model.ts'

const [sugar, rose, mint, lilac, apricot] = swatches.map(choice => choice.color)
const line = (coords: [number, number][], color: string, width: number): Mark =>
  ({ kind: 'icing', width, color, points: coords.map(([x, y]) => point(x, y)) })
const pearl = (x: number, y: number, color: string, size = 12): Mark =>
  ({ kind: 'pearl', color, size, point: point(x, y) })

function snowflake(x: number, y: number, radius: number, width: number, color = sugar): Mark[] {
  const marks: Mark[] = []
  for (let arm = 0; arm < 6; arm++) {
    const angle = arm * Math.PI / 3 - Math.PI / 2
    const at = (out: number, side = 0): [number, number] => [
      x + Math.cos(angle) * out - Math.sin(angle) * side,
      y + Math.sin(angle) * out + Math.cos(angle) * side,
    ]
    marks.push(line([at(radius * .15), at(radius)], color, width))
    for (const base of [.52, .73]) {
      marks.push(line([at(radius * (base + .17), radius * .18), at(radius * base), at(radius * (base + .17), radius * -.18)], color, width * .8))
    }
  }
  marks.push(pearl(x, y, color, width * 1.95))
  return marks
}

const star: Mark[] = [
  { kind: 'icing', color: sugar, width: 7, points: starBorder() },
  ...snowflake(320, 326, 90, 8),
  ...starPoints(.65).filter((_, index) => index % 2 === 0).flatMap((tip, index) => [
    pearl(tip.x, tip.y, index % 2 ? mint : rose, 15),
    pearl(320 + (tip.x - 320) * .82, 328 + (tip.y - 328) * .82, sugar, 6),
  ]),
]

const tree: Mark[] = [
  pearl(320, 152, apricot, 19), pearl(302, 182, sugar, 9), pearl(338, 182, sugar, 9),
  line([[268,225],[289,236],[320,246],[353,238],[374,225]], sugar, 8),
  line([[224,320],[246,328],[274,332],[313,322],[347,298],[371,291],[403,293]], mint, 10),
  line([[185,424],[226,431],[271,424],[321,400],[372,381],[411,384],[455,415]], sugar, 10),
  ...[[277,279],[364,268],[245,380],[328,364],[402,341],[427,436],[311,439]].map(([x, y], index) =>
    pearl(x, y, [rose, lilac, apricot][index % 3], index % 2 ? 13 : 17)),
  line([[291,484], [347,484]], sugar, 7), line([[291,509], [347,509]], sugar, 7),
]

const mitten: Mark[] = [
  line([[251,404],[294,411],[345,411],[394,402],[438,377]], sugar, 8),
  line([[247,437],[296,443],[347,440],[404,433]], rose, 12),
  line([[256,481],[301,486],[353,487],[396,478]], sugar, 9),
  ...snowflake(341, 261, 70, 7),
  ...[[154,284],[171,302],[194,325],[220,349],[258,363],[374,148],[401,173],[422,211]].map(([x, y], index) =>
    pearl(x, y, index % 2 ? lilac : rose, 12)),
]

const person: Mark[] = [
  pearl(290,169,sugar,17), pearl(348,169,sugar,17),
  pearl(266,194,rose,15), pearl(372,194,rose,15),
  line([[293,200],[304,210],[318,214],[332,209],[344,199]], sugar, 7),
  line([[289,250],[313,262],[331,262],[354,249]], mint, 11),
  line([[356,242],[370,259],[359,271],[335,266]], mint, 9),
  pearl(320,304,rose,21), pearl(320,344,lilac,20), pearl(320,385,apricot,20),
  line([[148,245],[149,263],[159,282]], sugar, 8), line([[489,245],[488,263],[478,280]], sugar, 8),
  line([[221,477],[241,482],[267,483]], sugar, 8), line([[373,485],[399,485],[423,471]], sugar, 8),
]

type Recipe = { name: string; shape: Shape; dough: Project['dough']; mat: Project['mat']; marks: Mark[] }

export const recipes: Recipe[] = [
  { name: 'Snow Star', shape: 'star', dough: 'spiced', mat: 'night', marks: star },
  { name: 'Evergreen', shape: 'tree', dough: 'golden', mat: 'sage', marks: tree },
  { name: 'Rosy Mitten', shape: 'mitten', dough: 'spiced', mat: 'porcelain', marks: mitten },
  { name: 'Sugar Friend', shape: 'person', dough: 'cocoa', mat: 'night', marks: person },
]

export function recipeProject(recipe = recipes[0]) {
  const { name, ...design } = recipe
  return normalize({ ...defaults, ...design, title: name })
}
