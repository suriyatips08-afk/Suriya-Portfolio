import type { Project } from '../content/projects'
import { Gallery, Part, Notes } from './Elements'

export function Rose({ p }: { p: Project }) {
  const [word, gold, stacked] = p.gallery!
  return (
    <>
      <Part label="Research" title="What travels across borders?" body={p.problem}>
        <Notes
          rows={[
            [
              'The ritual',
              'A splash of concentrate colours an entire glass. Clear glass lets that same red identify the bottle from a distance.',
            ],
            [
              'The name',
              'English, Urdu and Hindi share a single label. A stacked arrangement keeps the name together on a narrow front panel.',
            ],
            [
              'The rose',
              'The flower connects the flavour to the mark. Gold lines trace the folds of the petals, echoing the fine border of the label.',
            ],
          ]}
        />
      </Part>
      <Part label="Identity" title="One rose, three scripts" body={p.process}>
        <Gallery
          kind="rose-marks"
          frames={[word, gold]}
          labels={['Red lettering on cream', 'The same arrangement reversed for a dark background']}
        />
      </Part>
      <Part
        label="Packaging"
        title="Around the bottle"
        body="An arch frames the rose on the front. Turn the bottle one way for the brand story and five serving ideas, or the other way for product information."
      >
        <Gallery
          kind="rose-pack"
          frames={[stacked, p.cover]}
          labels={[
            'The narrow version of the mark',
            'Bottle concept with a cream label and gold cap',
          ]}
        />
      </Part>
    </>
  )
}

export function Cleanie({ p }: { p: Project }) {
  const [a, b, curved, slim, back] = p.gallery!
  return (
    <>
      <Part label="Sketches" title="Where does the hand go?" body={p.problem}>
        <Gallery
          kind="brand-pair"
          frames={[a, b]}
          labels={[
            'Exploring the angle of the trigger',
            'Balancing the grip against the footprint',
          ]}
        />
      </Part>
      <Part label="Form" title="Two ways to hold the bottle" body={p.process}>
        <Gallery
          kind="brand-pair"
          frames={[curved, slim]}
          labels={['01 / Curved thumb rest', '02 / Extended grip']}
        />
      </Part>
      <Part
        label="Identity"
        title="A label that follows the curve"
        body="The teal spark at the start of the lowercase wordmark returns as a sweep of colour at the base. The white label curves around the recess for the hand, leaving the clear neck exposed."
      >
        <Gallery
          kind="brand-pair"
          frames={[p.cover, back]}
          labels={['Front / Wordmark and product name', 'Back / Directions and cautions']}
        />
      </Part>
    </>
  )
}

export function Juniors({ p }: { p: Project }) {
  const [front, panels] = p.gallery!
  return (
    <>
      <Part label="Identity" title="A familiar name for a younger reader" body={p.problem}>
        <div className="mango-palette">
          {['#F48B1E', '#F8B816', '#FEFEFB', '#1A2324', '#19B471'].map((hex) => (
            <div className="mono" key={hex}>
              <span style={{ backgroundColor: hex }} />
              {hex}
            </div>
          ))}
        </div>
      </Part>
      <Part label="Artwork" title="From a pattern to a focal point" body={p.process}>
        <Gallery
          kind="mango-panels"
          frames={[front, panels]}
          labels={[
            'The fruit sits directly above the product name.',
            'The two panels share a border and rounded corners.',
          ]}
        />
      </Part>
      <Part
        label="Hierarchy"
        title="What a parent needs to find"
        body="The back panel starts with a short description. Bold headings break out ingredients and directions, with the barcode and manufacturing details grouped at the foot of the label."
      >
        <Gallery
          kind="mango-pack"
          frames={[p.cover]}
          labels={['Mango shampoo packaging concept. The product copy is illustrative.']}
        />
      </Part>
    </>
  )
}
