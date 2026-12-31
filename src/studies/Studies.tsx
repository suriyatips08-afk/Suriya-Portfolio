import { Rose, Cleanie, Juniors } from './Branding'
import { useState } from 'react'
import { Part, Reader, Notes, Gallery, Film } from './Elements'
import { table, dive } from './footage'
import type { Project } from '../content/projects'

function PayPal({ p }: { p: Project }) {
  const screens = p.gallery!
  return (
    <>
      <Part label="Audit" title="Where does a payment start?" body={p.problem}>
        <Gallery
          frames={screens.slice(4)}
          labels={[
            'Home gives equal space to Pay and Get paid.',
            'Send and request sit in a longer menu.',
            'Finding a person happens in a separate list.',
          ]}
          kind="audit-phones"
        />
      </Part>
      <Part
        label="Redesign"
        title="A shorter route from the wallet"
        body="I compared the starting points in PayPal, Revolut and Cash App. I used three prompts from SCAMPER to decide what to keep together and what to move out of the way."
      >
        <Notes
          rows={[
            [
              'Combine',
              'I put the wallet and recent activity in the same view. A person checking their balance can also see the transactions behind it.',
            ],
            [
              'Rearrange',
              'Add, Send, Receive and Swap sit in a single row underneath the cards. The bottom bar stays available for moving between sections.',
            ],
            [
              'Eliminate',
              'Starting a payment no longer requires opening the longer list of actions. The trade-off is a denser first screen.',
            ],
          ]}
        />
        <Reader
          frames={[screens[0], screens[4]]}
          kind="compare-phone"
          notes={[
            [
              'Redesign',
              'Four actions under the cards',
              'Send sits in the same place each time the wallet opens. Labels beneath the icons distinguish two similar actions, sending and receiving.',
              'On a small phone, I’d check whether people can pick out Send on their first try.',
            ],
            [
              'Original',
              'Two choices at the bottom',
              'Pay and Get paid anchor the original layout. The gap above them leaves the activity feed room to grow.',
              'Moving the actions higher makes room for more choices, but puts less of the feed in view.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Prototype"
        title="Who gets how much?"
        body="I built the payment flow in Figma, moving from wireframes to reusable components and a working prototype. The transfer and confirmation screens ask for different kinds of attention."
      >
        <Reader
          frames={[screens[1], screens[2], screens[3]]}
          kind="payment"
          notes={[
            [
              'Transfer',
              'Keep the recipient in sight',
              'The selected person sits above the amount. As the number changes, the face and name stay in the same place.',
              'The blue Send Money button sits apart from the number keys at the bottom of the keypad.',
            ],
            [
              'Confirm',
              'Give code entry its own space',
              'The panel dims the transfer behind it. It makes the next task obvious, but it also hides the amount.',
              'I’d test whether the panel needs a short recap of the person and amount before confirmation.',
            ],
            [
              'Spending',
              'Read the total first',
              'The spending view puts the total above a chart. Category labels and individual entries follow beneath it.',
              'A useful next check is whether someone can read the breakdown without relying on the colours of the segments.',
            ],
          ]}
        />
        <div className="palette-row">
          <div>
            <h3>Type and colour</h3>
            <p>
              I used Poppins Bold for the hierarchy, regular text for supporting details and rounded
              icons with a two-pixel stroke. Blue carries across actions and spending categories.
            </p>
          </div>
          <ul aria-label="PayPal prototype colours">
            {['#003087', '#0070E0', '#101010', '#2A2A2B', '#FFFFFF'].map((c) => (
              <li className="mono" key={c}>
                <i style={{ background: c }} />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </Part>
      <Part
        label="Walkthrough"
        title="From Home to confirmation"
        body="The 22-second walkthrough follows the mobile prototype through a payment. The original case study is also available as a seven-page PDF."
      >
        <Film project={p} />
      </Part>
    </>
  )
}
const hierarchy = [
  [
    'First visit',
    'How do I get in?',
    'Three welcome screens introduce the assistant. A returning user can sign in. A new user follows registration, profile setup and a permissions request before reaching the dashboard.',
    'Account access',
    'Splash → Welcome → Sign up or log in',
  ],
  [
    'Monitoring',
    'What needs attention?',
    'The home dashboard groups security status with monitoring and notifications. An alert about phishing, a malware scan and a security audit each have their own detail view.',
    'Home dashboard',
    'Security status · Alerts · Scan results',
  ],
  [
    'Privacy',
    'What has the assistant done?',
    'The privacy branch includes network monitoring, a device overview and an activity log. A dedicated log of automated actions gives someone a place to review what happened on their behalf.',
    'Privacy protection',
    'Activity log · Reports · Automated actions',
  ],
  [
    'Support',
    'Where can I ask for help?',
    'The profile links to support, tutorials and feedback. Settings holds the FAQ, language and region, notifications and privacy preferences.',
    'Profile and settings',
    'Help Center · Tutorials · Feedback',
  ],
]
function Zenon({ p }: { p: Project }) {
  const [selected, set] = useState(0)
  const item = hierarchy[selected]
  const screens = p.gallery!
  return (
    <>
      <Part label="Brief" title="How much should an assistant handle?" body={p.problem}>
        <Notes
          rows={[
            [
              'The concept',
              'Zenon would watch for unusual activity, recommend a response and automate some protective steps. The design challenge was explaining what the assistant had done and what still needed a decision.',
            ],
            [
              'My role',
              'I worked on UX research, user flows, wireframes and visual design. I mapped how someone would get into the app, check their security status and find help, then built the mobile prototype in Figma.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Research"
        title="Two different reasons to want simplicity"
        body="I reviewed Darktrace, Vectra AI and CylancePROTECT. The comparison raised questions about setup, unfamiliar terminology and the number of layers between a warning and a response. Two interview profiles helped me decide where to focus."
      >
        <Notes
          rows={[
            [
              'Alex · IT professional',
              'Alex wanted an overview he could scan quickly, with details available when he needed them. Even with his technical background, he wanted to avoid extensive configuration.',
            ],
            [
              'Gayathri · Business analyst',
              'Gayathri was concerned about her personal information. She wanted recommendations she could understand without looking up security terms, and a short introduction to the app.',
            ],
          ]}
        />
        <div className="reflection zen-take">
          <h3>From notes to structure</h3>
          <p>
            The empathy map connected confusing alerts with a fear of making mistakes. The affinity
            map grouped needs such as alerts, personalised recommendations and automation. That led
            me to separate the warning, the available responses and the record of past actions.
          </p>
        </div>
      </Part>
      <Part
        label="Structure"
        title="A way into the details"
        body="I kept an overview on the home dashboard and mapped separate paths for account access, monitoring, privacy and support. Choose a branch to explore the information architecture."
      >
        <div className="signal">
          <div className="signal-map" role="group" aria-label="Information architecture">
            <span className="mono">Navigation map</span>
            {hierarchy.map(([name], i) => (
              <button key={name} onClick={() => set(i)} aria-pressed={i === selected}>
                <i />
                {name}
              </button>
            ))}
          </div>
          <div className="signal-text" aria-live="polite" aria-atomic="true">
            <p className="mono">{item[3]}</p>
            <h3>{item[1]}</h3>
            <p>{item[2]}</p>
            <strong>{item[4]}</strong>
          </div>
        </div>
      </Part>
      <Part
        label="Onboarding"
        title="A lock, a shield and a globe"
        body="The welcome sequence starts with a familiar lock, moves to a network of points inside a shield and ends with everyday activities around a globe. The same arrows and progress dots stay in place. These prototype screens use placeholder copy."
      >
        <Gallery
          frames={screens.slice(1, 4)}
          labels={[
            '01 · A lock introduces the security theme.',
            '02 · A keyhole sits inside a connected shield.',
            '03 · The globe links protection to shopping, media and browsing.',
          ]}
          kind="audit-phones zen-phones"
        />
        <div className="palette-row">
          <div>
            <h3>A green signal on black</h3>
            <p>
              The mood board pairs lime with deep greens. I used Poppins for the app and a shield
              for the identity. The bright green moves from the opening illustration to the controls
              for the next step.
            </p>
          </div>
          <ul aria-label="Zenon mood board colours">
            {['#9DFF00', '#538D3F', '#325A2B', '#172715', '#0D140E'].map((c) => (
              <li className="mono" key={c}>
                <i style={{ background: c }} />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </Part>
      <Part
        label="Access"
        title="From identity to a choice"
        body="On launch, the mark is the brightest thing on screen. The colour scheme flips at the account choice. On the sign-in screen, the green moves back to the primary button and the links for recovery and registration."
      >
        <Gallery
          frames={[screens[0], screens[4], screens[5]]}
          labels={[
            'Splash · The shield and wordmark stand alone.',
            'Account · Two dark buttons separate Log In and Sign Up.',
            'Sign in · Forgot password sits alongside the password field.',
          ]}
          kind="audit-phones zen-phones"
        />
      </Part>
      <Part
        label="Recovery"
        title="What changes when the code arrives?"
        body="Compare the empty and filled states. The keyboard stays open and the primary action changes in place. The phone number and sample code are masked here."
      >
        <Reader
          kind="payment zen-reader"
          frames={screens.slice(6, 10)}
          notes={[
            [
              'Empty',
              'Waiting for the message',
              'The phone number sits below the code field. Resend stays beside the field and the Change password button is dimmed.',
              'A link above the keyboard gives someone with the wrong number a way back.',
            ],
            [
              'Filled',
              'The next step lights up',
              'With the code entered, the Change password button turns green. The layout holds still so the next action is where the person last saw it.',
              'I’d also give the button a clearer text cue for anyone who finds the colour change hard to see.',
            ],
            [
              'New password',
              'Room for a second look',
              'Two fields ask for the new password and its confirmation. Each field has a visibility control. The action stays above the open keyboard.',
            ],
            [
              'Success',
              'An explicit end to recovery',
              'The form gives way to a reset confirmation and one Done button. The message states what changed before asking the person to move on.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Support"
        title="When a warning needs an explanation"
        body="The language picker and Help Center offer two starting points. Someone can change the language, search a topic or switch to a conversation. The FAQ and chat use placeholder text in the prototype."
      >
        <Gallery
          frames={screens.slice(10)}
          labels={[
            'Language · Search and a check mark identify the selected language.',
            'Help Center · FAQ topics expand in place, with Contact Us alongside.',
            'Chat · The conversation includes attachments and a voice message.',
          ]}
          kind="audit-phones zen-phones"
        />
      </Part>
      <Part label="Outcome" title="A prototype for account access and support" body={p.result}>
        <div className="reflection">
          <h3>What I’d test next</h3>
          <p>
            I’d ask someone to find a warning and explain whether Zenon had already acted. Then I’d
            check whether they could recover access without assistance. The research plan also
            proposed surveys and A/B tests to assess interest and satisfaction.
          </p>
        </div>
      </Part>
    </>
  )
}
function Blade({ p }: { p: Project }) {
  const art = p.gallery!
  return (
    <>
      <Part label="World design" title="A landmark beyond the trees" body={p.problem}>
        <div className="wide-shot">
          <img src={art[6].src} loading="lazy" alt={art[6].alt} />
        </div>
        <Notes
          rows={[
            [
              'Terrain first',
              'I blocked out the terrain before building up the foliage. A pale strip of ground and a fence carry the eye towards the settlement, even where the mist hides the buildings.',
            ],
            [
              'A break in the skyline',
              'The blades of the windmill interrupt a line of trees. In the wide clearing, that silhouette gives the player a destination before the smaller structures come into focus.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Lighting"
        title="Changing the cue after dark"
        body="In Blender and Unreal Engine, I worked between the scale of the landscape and the smaller details a player would encounter on foot. The strongest cue changes as the forest closes in."
      >
        <Reader
          kind="forest"
          frames={[art[1], art[8], art[7]]}
          notes={[
            [
              'Shelter',
              'Look through the foreground',
              'Branches at the edge of the view partially hide a stone shelter. The opening between them makes a small patch of architecture stand out.',
              'The layers give a sense of how far there is to travel.',
            ],
            [
              'Firelight',
              'A single point on the path',
              'At night the track and the trees are nearly the same value. The small orange flame becomes the most legible point in the frame.',
              'A nearby timber post catches enough light to show where the passage begins.',
            ],
            [
              'Clearing',
              'Let the light spread',
              'The violet glow reaches past the roofs and into the trees. It marks a whole clearing, a larger destination than the small flame on the path.',
              'Against that light, the edges of the buildings are readable as silhouettes.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Gallery"
        title="From canopy to roofline"
        body="These ten views move between the landscape, the structures inside it and the details that become visible up close. Open any image to compare adjacent views."
      >
        <Gallery frames={art} kind="world-proof" />
      </Part>
      <Part
        label="Title sequence"
        title="Introducing Sanamahi’s Blade"
        body="The short title sequence brings the same dark, textured palette into the lettering. The interface work is available separately in Figma."
      >
        <Film project={p} />
      </Part>
    </>
  )
}
const roadNotes = [
  [
    'Title',
    'A thin road divides the words of the title. The car is barely wider than the white line beside it.',
  ],
  [
    'Breakdown',
    'The car now fills the foreground. Its raised bonnet interrupts the long horizontal lines of the water.',
  ],
  [
    'Roadside',
    'Two faces occupy the bottom edge. The road curves away behind them, connecting this close view to the opening.',
  ],
  [
    'Desk',
    'A desk lamp picks out a face and a stack of papers. Everything beyond that pool of light drops back into black.',
  ],
  [
    'Detail',
    'A small circular mark sits on the scrap. Cropping out the reader gives the object the whole frame.',
  ],
  [
    'Forest',
    'The car returns, now seen from behind. Tall trunks on either side close the space around it.',
  ],
  [
    'Station',
    'The long white canopy cuts across the dark sky. The change from vertical trees to a low roof makes the stop feel exposed.',
  ],
  [
    'Message',
    'The page fills the image. Three handwritten words replace the detail of the station.',
  ],
  [
    'Last frame',
    'The car slips off the left edge. A seated figure and a stretch of unoccupied road leave the message unresolved.',
  ],
]
function Parkway({ p }: { p: Project }) {
  const frames = p.gallery!
  return (
    <>
      <Part label="Approach" title="Cutting between black and white" body={p.problem}>
        <Notes
          rows={[
            [
              'Planning the shots',
              'I laid out the sequence in thumbnails before refining the drawings in Krita and Photoshop. The thumbnails made it easier to compare the size of the car against the surrounding landscape.',
            ],
            [
              'Checking the values',
              'I checked the light and dark areas side by side. A white bonnet, a desk lamp and a sheet of paper each carry the eye into a new setting. The shared contrast holds the sequence together.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Storyboard"
        title="Nine frames on the road"
        body="Read left to right, or open a frame and step through the sequence. The road disappears for two drawings in the middle, then reappears behind the car."
      >
        <Gallery
          frames={frames}
          labels={roadNotes.map(([name, body]) => name + ' · ' + body)}
          kind="road-proof"
        />
      </Part>
      <Part
        label="Continuity"
        title="What stays in the frame?"
        body="I kept returning to the direction of the road. Its lines narrow into the distance on the title page. By the final drawing, the road is a broad white shape that leads out of the image."
      >
        <Reader
          kind="road-reader"
          frames={[frames[0], frames[5], frames[8]]}
          notes={[
            [
              'Opening',
              'A line to follow',
              'A tiny car is the only interruption in a thin ribbon of white. The landscape is almost entirely absent.',
            ],
            [
              'Return',
              'A corridor of trees',
              'The rear of the car is close to the viewer. The lane markings and tree trunks point further into the forest.',
            ],
            [
              'Ending',
              'Room for the question',
              'The figure sits almost outside the image. The road takes up the space where another person or car might appear.',
            ],
          ]}
        />
      </Part>
    </>
  )
}
function Water({ p }: { p: Project }) {
  return (
    <>
      <Part label="Direction" title="Stay with the camera" body={p.problem}>
        <Gallery
          frames={[dive[0], dive[5]]}
          labels={[
            'The reef creates a channel through the rocks.',
            'The same depth fills with floating debris.',
          ]}
          kind="duo"
        />
      </Part>
      <Part
        label="Camera"
        title="A route through the reef"
        body="I built the walkthrough around the movement of the camera. The rocks alternately block and reveal the view, changing how much of the ocean floor the viewer can read at once."
      >
        <Notes
          rows={[
            [
              'Light',
              'I used shafts of blue light to draw attention to the surface. Lower in the frame, patches of pink coral break up the dark rock.',
            ],
            [
              'Distance',
              'A close pass over the sand gives the cups a familiar scale. Later, objects drift at different depths, making the volume of water between them visible.',
            ],
            [
              'Sound',
              'I layered the sound alongside the camera movement. The audio carries through changes in light and space as the route moves between the rocks and open water.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Film"
        title="The view from the seabed"
        body="Browse six moments from the animation. Select a still for a closer reading, then play from that point or watch the full film."
      >
        <Film project={p} shots={dive} />
      </Part>
      <Part
        label="Last shot"
        title="When the path disappears"
        body="At first the viewer can look past a few cups to the rocks beyond. In the closing sequence, the debris hangs between the camera and almost everything else. The change in visibility is how I chose to show the scale of the waste."
      >
        <div className="wide-shot">
          <img src={dive[5].src} alt={dive[5].alt} loading="lazy" />
        </div>
      </Part>
    </>
  )
}
function Requiem({ p }: { p: Project }) {
  return (
    <>
      <Part label="Framing" title="Two sides of one table" body={p.problem}>
        <Gallery
          frames={table.slice(0, 2)}
          labels={[
            'He looks right. His hand breaks the space in front of him.',
            'She looks left. The same flowers sit between the players.',
          ]}
          kind="duo"
        />
        <Notes
          rows={[
            [
              'A shared eyeline',
              'The first two profiles give the audience opposite sides of the conversation. Each person looks into the empty part of their own frame. The next cut puts someone there.',
            ],
            [
              'A change of light',
              'In the frontal views, the face of one player falls against a dark chair. The brim of the other player’s hat catches the brightest light. I used that shift in contrast to slow the exchange.',
            ],
          ]}
        />
      </Part>
      <Part
        label="Rhythm"
        title="Breaking the symmetry"
        body="The measured opening gives the table a stable shape. Once the game comes into view, the cut to an overhead shot changes what the viewer knows. The next change of angle disturbs that stability."
      >
        <Gallery
          frames={table.slice(5, 8)}
          labels={[
            'The small grid comes into view.',
            'A blue cross fills the frame.',
            'The tabletop drops into a diagonal.',
          ]}
          kind="triptych"
        />
      </Part>
      <Part
        label="Film"
        title="Anatomy of the cut"
        body="Move through nine stills to see how the camera changes position. The original film loads only when you choose to play it."
      >
        <Film project={p} shots={table} />
      </Part>
      <Part
        label="Closing frame"
        title="The space left behind"
        body="The framing returns to the table after the impact. With one player gone, the eye keeps returning to the empty side of the image. That absence gives the last shot its weight."
      >
        <Gallery
          frames={[table[4], table[8]]}
          labels={['Both players share the frame.', 'Only one side of the table is occupied.']}
          kind="duo"
        />
      </Part>
    </>
  )
}
export const studies: Record<string, React.ComponentType<{ p: Project }>> = {
  'rooh-afza': Rose,
  cleanie: Cleanie,
  'nykaa-juniors': Juniors,
  'paypal-redesign': PayPal,
  zenon: Zenon,
  'sanamahis-blade': Blade,
  'colonial-parkway': Parkway,
  'life-below-water': Water,
  'requiem-for-the-endgame': Requiem,
}
