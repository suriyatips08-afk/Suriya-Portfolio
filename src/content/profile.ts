export const base = import.meta.env.BASE_URL
export const asset = (file: string) => base + file
export const media = (file: string) => asset('assets/media/' + file)
export const profile = {
  name: 'Suriya Nateshkhanna',
  role: 'UI/UX & Game Designer',
  email: 'suriyanatesh0406@gmail.com',
  linkedin: 'https://www.linkedin.com/in/suriya-natesh',
  behance: 'https://www.behance.net/suriyanatesh0406',
  resume: media('Suriya_N%20-%20UIUX%20Design%20Resume.pdf'),
  about:
    'My background in visual communication and game design shapes how I think about interaction, information, and the systems behind an experience.',
  philosophy:
    'I’m interested in how small design decisions shape the way people move through a product, a game, or a story.',
}
export const experience = [
  {
    title: 'UI/UX Designer Intern',
    place: 'EXL Services, Chennai',
    when: 'Jun – Aug 2026',
    body: 'I mapped user journeys and turned project requirements into wireframes, high-fidelity interfaces and interactive Figma prototypes. I refined the flows using usability feedback and built reusable components for web and mobile.',
  },
  {
    title: 'UI/UX Designer',
    place: 'Freelance, Pune',
    when: 'Mar 2024 – Sep 2025',
    body: 'I researched users and competing products, then designed responsive web and mobile interfaces. I worked with clients and developers to turn wireframes into prototypes and revise the details after feedback.',
  },
]
export const education = [
  {
    title: 'B.Des in Visual Communication',
    place: 'MIT World Peace University, Pune',
    when: 'Jun 2023 – Present',
    body: 'CGPA 8.58',
  },
  {
    title: 'Visual Communication Pavilion Representative',
    place: 'MIT World Peace University, Pune',
    when: 'Nov 2025 – Apr 2026',
    body: 'I curated student displays for the annual design expo, presented work to visitors and industry professionals, and answered questions about the programme and student portfolios.',
  },
  {
    title: 'Design Immersion Programme',
    place: 'IIT Hyderabad',
    when: 'Two weeks',
    body: 'An immersion in design practices, ideas and academic perspectives.',
  },
]
export const skills = [
  {
    id: 'game',
    label: 'Game design',
    description: 'Designing rules, worlds, and player-facing systems that reward curiosity.',
    skills: [
      'Game mechanics',
      'Level design',
      'Narrative design',
      'Systems thinking',
      'Gameplay prototyping',
      'Player experience',
      'Game balancing',
      'Core loops',
      'UX for games',
      'Game Design Documents',
    ],
  },
  {
    id: 'ux',
    label: 'UI/UX design',
    description: 'Making complex flows feel considered, legible, and human-centered.',
    skills: [
      'Wireframing',
      'Prototyping',
      'User flows',
      'Interaction design',
      'Usability testing',
      'User research',
      'Information architecture',
      'Responsive and accessible design',
      'Design systems',
      'Microinteractions',
    ],
  },
  {
    id: 'brand',
    label: 'Brand & visual communication',
    description: 'Building a visual language that gives a story coherence and a point of view.',
    skills: [
      'Logo design',
      'Visual identity systems',
      'Brand guidelines',
      'Typography and color theory',
      'Brand strategy',
      'Brand positioning',
      'Brand storytelling',
      'Creative direction',
    ],
  },
  {
    id: 'tools',
    label: 'Tools & making',
    description: 'A working set of tools for shaping, testing, and communicating ideas.',
    skills: [
      'Figma',
      'Blender',
      'Unreal Engine',
      'Unity',
      'Krita',
      'Adobe Creative Suite',
      'DaVinci Resolve',
    ],
  },
]
