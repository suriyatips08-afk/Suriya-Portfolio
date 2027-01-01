import { asset, media } from './profile'
export const filters = ['All', 'UI/UX', 'Branding', 'Game design', 'Motion'] as const
type Category = Exclude<(typeof filters)[number], 'All'>
export type Frame = { src: string; alt: string }
export interface Project {
  slug: string
  title: string
  category: Category
  type: string
  role: string
  year: string
  tools: string[]
  cover: Frame
  summary: string
  problem: string
  process: string
  result?: string
  resource?: { href: string; label: string }
  film?: { url: string; text: string }
  gallery?: Frame[]
}
const frame = (name: string, alt: string): Frame => ({ src: media(name + '.webp'), alt })
const uxTools = ['Figma', 'FigJam', 'Adobe Photoshop', 'Illustrator', 'After Effects']
const reel = '9643755a2beb0db4af2dc8855f72a30c188ee83b/requim%20for%20the%20endgame.mp4'
const originals: Project[] = [
  {
    slug: 'paypal-redesign',
    title: 'PayPal Redesign',
    category: 'UI/UX',
    type: 'Mobile UI/UX',
    year: '2025',
    role: 'UI/UX Designer',
    tools: uxTools,
    cover: frame('paypal-frame', 'PayPal wallet and everyday payment controls on a mobile screen'),
    summary:
      'An independent mobile app redesign. I brought Send onto the home screen and kept the recipient in view while entering an amount.',
    problem:
      'Pay and Get paid had equal weight on Home, while related actions lived in a separate menu. I wanted Send to be easy to find and the recipient to stay in view while entering an amount.',
    process:
      'I compared PayPal with Revolut and Cash App. Using SCAMPER, I combined the wallet and recent activity, moved four quick actions below the cards and separated code entry from the transfer screen.',
    result:
      'I built an interactive Figma prototype from wireframes and reusable components. The security panel hides the transfer amount, so I’d test whether people need a recap before they confirm.',
    resource: {
      href: asset('PayPal_Redesign_Case_Study.pdf'),
      label: 'Read the PayPal case study (PDF)',
    },
    film: {
      url: media('paypal-redesign.mp4'),
      text: 'The prototype moves from the wallet to Send. A recipient and amount appear above a keypad, followed by a security code prompt.',
    },
    gallery: [
      frame('paypal-916', 'Wallet and quick actions'),
      frame('paypal-919', 'Recipient and amount'),
      frame('paypal-925', 'Security code entry'),
      frame('paypal-913', 'Spending breakdown'),
      frame('paypal-311', 'Original PayPal home screen'),
      frame('paypal-317', 'Original menu of payment actions'),
      frame('paypal-308', 'Original customer search and contact list'),
    ],
  },
  {
    slug: 'zenon',
    title: 'Zenon',
    category: 'UI/UX',
    type: 'AI security UX',
    year: '2024',
    role: 'UI/UX Designer',
    tools: uxTools,
    cover: frame('zenon', 'A green shield at the centre of the Zenon circuit pattern'),
    summary:
      'A mobile concept for a personal AI cybersecurity assistant. I designed how people get started, recover access and ask for help when a security warning is hard to understand.',
    problem:
      'A phishing warning can leave someone with two questions. Am I at risk? Do I need to do something? I wanted Zenon to make those answers clear to people with different levels of technical experience.',
    process:
      'I compared existing tools, mapped interview insights and organised the app around a home dashboard. I moved from user flows and wireframes to a high-fidelity mobile prototype.',
    result:
      'The prototype covers the welcome sequence, sign-in, password recovery and help. The navigation map shows where threat alerts, privacy settings and automated action logs would fit in the wider product.',
    gallery: [
      frame('zen-splash', 'Zenon shield and wordmark on a black splash screen'),
      frame('zen-lock', 'Welcome screen with a green padlock and the first progress dot selected'),
      frame(
        'zen-shield',
        'Welcome screen with a network inside a shield and the second dot selected',
      ),
      frame('zen-globe', 'Welcome screen with a globe and the third dot selected'),
      frame('zen-welcome', 'Green account screen with Log In and Sign Up buttons'),
      frame('zen-signin', 'Sign In form with password recovery and social options'),
      frame('zen-waiting', 'Empty verification field and a dimmed Change password button'),
      frame('zen-entered', 'Filled verification field and an active green Change password button'),
      frame('zen-change', 'New password and confirmation fields above the on-screen keyboard'),
      frame('zen-done', 'Confirmation of a successful reset with a Done button'),
      frame('zen-language', 'Language search with English selected in a list of six languages'),
      frame('zen-support', 'Help Center showing search, FAQ topics and Contact Us'),
      frame(
        'zen-chat',
        'Zenon chat with alternating messages, a voice note and a typing indicator',
      ),
    ],
    resource: {
      href: 'https://www.behance.net/gallery/245192395/ZENON-Cybersecurity-Monitoring-App-UIUX-Case-Study',
      label: 'Read the case study on Behance',
    },
  },
  {
    slug: 'sanamahis-blade',
    title: 'Sanamahi’s Blade',
    category: 'Game design',
    type: 'World design',
    year: '2025',
    role: 'Environment Designer',
    tools: ['Blender', 'Unreal Engine', 'Adobe Photoshop', 'Figma'],
    cover: frame('world-01', 'A clearing in the woods with a windmill in the distance'),
    summary:
      'A fantasy game environment inspired by Huyen Langlon. I used changes in scale, light and distance to guide the player through the landscape.',
    problem:
      'How could the player recognise a route through dense vegetation and still feel the scale of the world around them?',
    process:
      'I blocked out terrain, placed architecture to draw the eye and built up the environment in Blender and Unreal Engine. The windmill gives the open clearing a landmark. In the darker woodland, light marks the path between structures.',
    resource: {
      href: 'https://www.figma.com/design/hHfKqUqVoBnFz1GjURHcHe/sanamahi-s-blade?node-id=0-1&t=AhUZQgv73tqYsaQJ-1',
      label: 'Explore the interface in Figma',
    },
    film: {
      url: media('sanamahis-blade.mp4'),
      text: 'A short title sequence introduces Sanamahi’s Blade against a dark, textured background.',
    },
    gallery: [
      'Windmill across a sunlit clearing',
      'Stone shelter behind a screen of leaves',
      'Looking up through the canopy',
      'Moss and timber on a steep roof',
      'Trees in a dark valley',
      'Mist between the trees',
      'A pale track through farmland',
      'Violet light in a forest clearing',
      'A path lit by a single flame',
      'Timber roofs against the purple sky',
    ].map((alt, i) => frame('world-' + String(i + 1).padStart(2, '0'), alt)),
  },
  {
    slug: 'colonial-parkway',
    title: 'Colonial Parkway',
    category: 'Motion',
    type: '2D image sequence',
    year: '2025',
    role: '2D Artist',
    tools: ['Krita', 'Adobe Photoshop'],
    cover: frame('colonial-frame', 'A small car follows a winding white line on a black field'),
    summary:
      'Nine black-and-white illustrations follow a car, a trail of papers and a message on the road. I used changes in scale to control when each clue comes into view.',
    problem:
      'Each drawing had to stand on its own while preserving the sense of direction and tension across the sequence.',
    process:
      'I planned the shots in thumbnails and checked the tones and framing side by side in Krita and Photoshop. The road reads as two thin lines against black. A white car or a lit desk can then pull the eye into a new scene.',
    resource: { href: media('Artboard_2_merged.pdf'), label: 'View all nine frames (PDF)' },
    gallery: [
      frame('road-1', 'A small car between the two words of the title'),
      frame('road-2', 'A car with its bonnet raised by the water'),
      frame('road-3', 'Two figures lying in the grass beside a forest road'),
      frame('road-4', 'A woman reads by a desk lamp'),
      frame('road-5', 'A close view of a small circular detail on a scrap among papers'),
      frame('road-6', 'A car on the forest road'),
      frame('road-7', 'A petrol station in the dark'),
      frame('road-8', 'A handwritten note that reads “There are more.”'),
      frame('road-9', 'A figure sits beside a car on the empty road'),
    ],
  },
  {
    slug: 'life-below-water',
    title: 'Life Below Water',
    category: 'Motion',
    type: '3D animation',
    year: '2025',
    role: 'Animator',
    tools: ['Blender', 'Unreal Engine', 'DaVinci Resolve', 'Audacity'],
    cover: frame('life-below-water', 'Blue light filters through the water above a rocky reef'),
    summary:
      'An underwater walkthrough that follows a reef from the first shafts of light to a cloud of discarded plastic.',
    problem:
      'I wanted the viewer to experience the scale of underwater waste through the same camera that introduces the beauty of the reef.',
    process:
      'I used light, camera movement and layered sound to guide attention. The camera glides close to the seabed, passes through gaps in the rocks and opens onto a wider view of the debris.',
    film: {
      url: media('life-below-water.mp4'),
      text: 'The camera travels over rocks and pink coral. Blue cups begin to fill the sand. Beyond the reef, discarded objects surround the camera and drift through the water.',
    },
  },
  {
    slug: 'requiem-for-the-endgame',
    title: 'Requiem for the Endgame',
    category: 'Motion',
    type: 'Cinematic film',
    year: '2025',
    role: 'Cinematic Designer',
    tools: ['Unreal Engine', 'DaVinci Resolve', 'Blender'],
    cover: frame(
      'requiem-endgame',
      'Gold title lettering between two seated figures in the original film artwork',
    ),
    summary:
      'Two people sit across a table. I explored how framing and the timing of a cut can turn a small move in a game into a change in the entire room.',
    problem:
      'How long can a shot hold the tension between two people before the audience needs to see what they’re playing?',
    process:
      'I worked on the framing of each scene and the rhythm of the lighting, then adjusted the timing of the edit to carry the mood between shots.',
    film: {
      url: 'https://media.githubusercontent.com/media/suriyatips08-afk/Suriya-Portfolio/' + reel,
      text: 'The original film is hosted on GitHub. Playback may use about 357 MB of data.',
    },
    resource: {
      href: 'https://github.com/suriyatips08-afk/Suriya-Portfolio/blob/' + reel,
      label: 'Open the original film on GitHub',
    },
  },
]
export const caseLink = (p: Project) => '#work/' + p.slug

// The six playable projects keep their stable indices and saved fragment IDs.
export const brands: Project[] = [
  {
    slug: 'rooh-afza',
    title: 'Rooh Afza',
    category: 'Branding',
    type: 'Identity & packaging',
    year: '',
    role: 'Suriya N & Niranjan K',
    tools: ['Rose mark', 'trilingual wordmark', 'bottle label'],
    cover: frame(
      'brand-rose',
      'Rooh Afza in a clear glass bottle beside roses and a glass of pink sharbat',
    ),
    summary:
      'A familiar bottle has to work across three scripts. We built the identity around a single rose and gave the syrup itself a place in the colour palette.',
    problem:
      'Rooh Afza turns up in summer drinks, at Iftar and in falooda. Our research across India, Pakistan and Bangladesh raised a question. What would people recognise first if the lettering changed?',
    process:
      'The rose stays in the same position above the name on a narrow bottle. On a wide surface it moves to the left, giving the English, Urdu and Hindi lettering room to sit together.',
    gallery: [
      frame('brand-word', 'Horizontal rose mark with the name in English, Urdu and Hindi'),
      frame('brand-gold', 'Gold lettering and a white rose against deep red'),
      frame('brand-stack', 'Stacked rose and three scripts on cream'),
    ],
  },
  {
    slug: 'cleanie',
    title: 'Cleanie',
    category: 'Branding',
    type: 'Product & packaging',
    year: '',
    role: 'Spray bottle design',
    tools: ['Form studies', 'visual identity', 'label design'],
    cover: frame(
      'brand-spray',
      'Clear Cleanie spray bottle with a curved teal and white front label',
    ),
    summary:
      'A refillable cleaner spends most of its time in two places, on a shelf and in a hand. The bottle needs a steady base and a neck that leaves room for a grip.',
    problem:
      'A broad bottle gives the label space, but a hand has to reach around the neck to operate the trigger. The first sketches separate the silhouette into a generous base and a narrower grip.',
    process:
      'One profile curves in sharply under the trigger to support the thumb. The other stretches the grip vertically and brings the bottle closer to a straight line. The two studies compare where the fingers would sit relative to the lever.',
    gallery: [
      frame('brand-sketch', 'Pencil studies of trigger angles and curved spray bottle bodies'),
      frame('brand-sketch2', 'Alternative bottle silhouettes with tapered necks and wide bases'),
      frame('brand-grip', 'First concept with a deeply curved thumb rest'),
      frame('brand-slim', 'Second concept with an elongated grip'),
      frame('brand-back', 'Back of the bottle showing the separate directions and caution panel'),
    ],
  },
  {
    slug: 'nykaa-juniors',
    title: 'Nykaa Juniors',
    category: 'Branding',
    type: 'Packaging design',
    year: '',
    role: 'Mango shampoo',
    tools: ['Illustration', 'typography', 'front and back labels'],
    cover: frame(
      'brand-mango',
      'Nykaa Juniors mango shampoo bottle in a beam of light on a golden background',
    ),
    summary:
      'A child can pick out the mango before reading a word. A parent can turn the bottle over to find the ingredients and directions. The two sides of this shampoo pack speak to different readers.',
    problem:
      'The adult Nykaa identity still needs to be recognisable on a children’s range. A small black oval holds the parent brand above the colourful Juniors lettering, leaving the centre for the fruit.',
    process:
      'Small mangoes repeat around the edge. The white panel interrupts the pattern so the larger fruit and the words Mango Shampoo have a clear outline. On the reverse, the illustration shrinks to a single mango above the text.',
    gallery: [
      frame(
        'brand-front',
        'Front label with multicoloured Juniors lettering and a large mango illustration',
      ),
      frame(
        'brand-panels',
        'Flat artwork showing the illustrated front beside the back label and barcode',
      ),
    ],
  },
]
export const projects = [...originals, ...brands]
export const portfolio = [...originals.slice(0, 2), ...brands, ...originals.slice(2)]
