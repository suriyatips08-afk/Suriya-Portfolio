import { media } from '../content/profile'

export type Shot = { time: number; name: string; alt: string; note: string; src: string }
const shot =
  (base: string) =>
  (time: number, name: string, alt: string, note: string): Shot => ({
    time,
    name,
    alt,
    note,
    src: media(base + '-' + time + '.webp'),
  })

const frame = shot('cut')
export const table = [
  frame(
    5,
    'The first profile',
    'A man in profile raises his hand against the green wallpaper.',
    'The hand occupies the space between his face and the edge of the picture. That gesture gives the eye somewhere to go before the cut.',
  ),
  frame(
    15,
    'The reverse',
    'A woman in a wide white hat looks left across the table.',
    'The second profile faces the other way. The band of pale wallpaper and the flowers carry across the cut, so the two shots feel like opposite sides of one table.',
  ),
  frame(
    26,
    'A tighter angle',
    'A frontal view of the man against a dark chair and pale curtains.',
    'The camera moves onto his eyeline. The chair and the tall folds of the curtain close in around his face. The room has almost disappeared.',
  ),
  frame(
    35,
    'A pause',
    'The brim of a white hat casts a shadow across the woman’s face.',
    'Her hat catches the light while her eyes fall into shadow. With less background detail, the smallest change in her expression is easier to see.',
  ),
  frame(
    43,
    'The two-shot',
    'Both players in profile, framed by a painting above a small table.',
    'Now the profiles share the frame. The tabletop joins them, and the portrait above marks the centre. There is time to watch a hand cross that line.',
  ),
  frame(
    55,
    'From overhead',
    'An overhead view reveals the noughts and crosses on the table.',
    'From above, plates, glasses and arms surround a small square grid. The change of angle gives the game a scale that the close-ups withheld.',
  ),
  frame(
    59,
    'The impact',
    'A large blue cross above the game as pieces come apart.',
    'A blue cross suddenly fills the centre of the image. The pieces break out of the tidy grid, interrupting the measured rhythm of the earlier shots.',
  ),
  frame(
    63,
    'Off balance',
    'A tilted view of the table with pieces suspended in the air.',
    'The tabletop tips into a diagonal. After so many level compositions, the tilt makes the impact legible even in a still frame.',
  ),
  frame(
    75,
    'An empty seat',
    'The woman stays at the table after the other player leaves.',
    'The woman remains on the right. Where the other player used to be, there is a stretch of green wall. The empty space carries the last beat.',
  ),
]
const reef = shot('reef')
export const dive = [
  reef(
    4,
    'The reef',
    'Daylight filters through the water onto coral and dark rocks.',
    'The lightest blue sits high in the frame. Below it the rock on the right and coral on the left open a route into the reef.',
  ),
  reef(
    22,
    'The passage',
    'A small opening in a dark rock reveals coral.',
    'The rock cuts out most of the light. For a moment the camera has only a small illuminated opening to follow.',
  ),
  reef(
    33,
    'The first cluster',
    'Blue cups scattered on a pale patch of sand.',
    'The floor opens up. Repeated blue rims stand out against the pale sand, and the cups start to read as a group.',
  ),
  reef(
    79,
    'A change of scale',
    'The camera passes close to a large rock above scattered waste.',
    'The camera runs close to the objects on the sand. The rock takes up most of the frame, giving those small objects a point of comparison.',
  ),
  reef(
    102,
    'A stretch of open water',
    'A channel opens between the rocks, with red coral and pale sand below.',
    'The view clears enough to see through the rocks again. I wanted the viewer to remember this depth when the water filled up.',
  ),
  reef(
    133,
    'Inside the debris',
    'Discarded containers and fragments suspended through the water.',
    'Objects now pass in front of the lens, at mid-distance and far beyond it. Waste that first occupied a patch of seabed now obscures the route itself.',
  ),
]
export const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
