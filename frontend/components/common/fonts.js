import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' })

/** Put on a `.cb-ui` root to load the three typefaces. */
export const fontVars = `${inter.variable} ${jakarta.variable} ${mono.variable}`
