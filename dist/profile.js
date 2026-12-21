// Replace the samples below. Use local asset paths or full https URLs.
// Empty links stay hidden. Add your email to enable email drafts.
const profile = {
  firstName: 'Alex',
  lastName: 'Rivera',
  role: 'Web Developer',
  field: 'BS Information Systems',
  email: '',
  links: { GitHub: '', LinkedIn: '', Instagram: '' },
  resume: '', // Optional PDF path. Otherwise the site offers a printable profile.
  intro: 'I build websites and the systems behind them. My background in Information Systems shapes how I work, from mapping the steps in a booking to designing the screen where it all happens.',
  interests: 'I draw inspiration from photography. The way a frame guides your eye is the same way I think about type, space and movement on the web.',
  frames: [
    ['assets/portrait.webp', 'Portrait in the mountains'],
    ['assets/ridge.webp', 'A hiker beneath a mountain ridge'],
    ['assets/coast.webp', 'Waves breaking on the rocks']
  ],
  // The diary uses generated photography studies. Select the center image to enlarge it.
  diary: [
    {title: 'In transit', theme: 'Motion blur', image: 'assets/transit.webp', alt: 'A still figure beside a passing red train'},
    {title: 'After the crest', theme: 'Frozen motion', image: 'assets/coast.webp', alt: 'White spray above a black volcanic shore'},
    {title: 'Bioluminescence', theme: 'Light and form', image: 'assets/tide.webp', alt: 'A luminous blue jellyfish in dark water'},
    {title: 'Thin air', theme: 'Scale', image: 'assets/ridge.webp', alt: 'A solitary figure against a mountain range'},
    {title: 'Alluvial', theme: 'Natural patterns', image: 'assets/delta.webp', alt: 'Braided glacial rivers flowing over volcanic sand'}
  ],
  skills: [
    ['Frontend', 'HTML, CSS, JavaScript, React'],
    ['Backend & data', 'PHP, Node.js, MySQL'],
    ['Systems analysis', 'Process mapping, Data modeling, Requirements analysis'],
    ['Design & tools', 'Figma, Git, GitHub']
  ],
  journey: [
    ['Education', 'BS Information Systems', 'My focus is on how teams use software, from the structure of a database to the experience of the person entering data.'],
    ['Academic work', 'Systems development', 'A sample capstone for equipment reservations. The workflow covers availability, approvals and returns, with a shared record for staff and students.'],
    ['Independent work', 'Creative web development', 'Personal studies in responsive typography, accessible interactions and 3D web animation.']
  ],
  projects: [
    {
      id: 'forma', name: 'Forma', type: 'Architecture portfolio', image: 'assets/forma.webp',
      role: 'Design & development', tools: 'React, CSS Grid, GSAP',
      brief: 'An architecture archive for a small studio. Visitors need to browse by building type while seeing each space at a scale that makes the materials visible.',
      solution: 'A compact project index opens into full-width photography. A shared image transition keeps the selected building in view while its floor plan and materials appear.',
      result: 'The concept pairs a fast overview with a slower room-by-room walkthrough.',
      demo: '', github: ''
    },
    {
      id: 'tempo', name: 'Tempo', type: 'Audio storefront', image: 'assets/tempo.webp',
      role: 'Frontend development', tools: 'TypeScript, React, CSS',
      brief: 'A headphone storefront where a buyer can compare finishes and check the details of a model on a phone.',
      solution: 'A single product view connects the selected finish, photo and basket entry. Keyboard controls support the same choices as touch gestures.',
      result: 'The concept keeps the selected configuration visible through checkout.',
      demo: '', github: ''
    },
    {
      id: 'field', name: 'Field Notes', type: 'Travel journal', image: 'assets/ridge.webp',
      role: 'Systems design & development', tools: 'PHP, MySQL, JavaScript',
      brief: 'A journal for photographers who return to the same location across seasons and want to compare shoots.',
      solution: 'Each entry connects a place, date and sequence of photographs. Filtering by location collects the visits in chronological order.',
      result: 'A place becomes a visual history that can be read as a story or browsed as a contact sheet.',
      demo: '', github: ''
    }
  ]
}
