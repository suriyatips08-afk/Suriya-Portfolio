import { copyFileSync } from 'node:fs'

// Links shared from the previous portfolio should open the corrected résumé too.
const media = 'pages/assets/media/'
copyFileSync(media + 'Suriya_N - UIUX Design Resume.pdf', media + 'SuriyaNateshkhanna_Resume.pdf')
