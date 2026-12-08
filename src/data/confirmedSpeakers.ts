export interface ConfirmedSpeaker2026 {
  id: string;
  name: string;
  role: string;
  organization: string;
  talkTitle: string;
  badge: string;
  track: 'Keynote' | 'AI & Agents' | 'Interfaces & UX' | 'Applied AI' | 'Quantum & Security';
  cardImage: string;
  accentColor: string;
}

export const CONFIRMED_SPEAKERS_2026: ConfirmedSpeaker2026[] = [
  {
    id: 'naveen-nigam',
    name: 'Naveen Nigam',
    role: 'Head of Developer Relations - Americas',
    organization: 'Google',
    talkTitle: 'The Human Edge: Leveraging AI and Leading Your Career Forward',
    badge: 'Opening Keynote',
    track: 'Keynote',
    cardImage: '/images/confirmed-speakers/naveen-nigam.jpg',
    accentColor: '#4285F4',
  },
  {
    id: 'agustin-barrientos',
    name: 'Agustin Barrientos',
    role: 'Google Developer Expert (GDE)',
    organization: 'Google Developer Experts',
    talkTitle: 'Building Interfaces That Understand What We Want To Do',
    badge: 'GDE Session',
    track: 'Interfaces & UX',
    cardImage: '/images/confirmed-speakers/agustin-barrientos.jpg',
    accentColor: '#EA4335',
  },
  {
    id: 'brett-gillett',
    name: 'Brett Gillett',
    role: 'Founder',
    organization: 'Curious Orbit',
    talkTitle: 'Self-Curating Agent Memory System',
    badge: 'Confirmed Speaker',
    track: 'AI & Agents',
    cardImage: '/images/confirmed-speakers/brett-gillett.jpg',
    accentColor: '#34A853',
  },
  {
    id: 'vinod-chugh',
    name: 'Vinod K. Chugh',
    role: 'Founder and President',
    organization: 'Power Generation Integrated (PGI)',
    talkTitle: 'AI in the Nuclear Ecosystem: Opportunities, Challenges and Responsible Adoption',
    badge: 'Confirmed Speaker',
    track: 'Applied AI',
    cardImage: '/images/confirmed-speakers/vinod-chugh.jpg',
    accentColor: '#FBBC04',
  },
  {
    id: 'mohammad-al-ansari',
    name: 'Mohammad Al-Ansari',
    role: 'Developer Advocate',
    organization: 'Google',
    talkTitle: 'Collaborate with your agents: Connect Antigravity to Gmail and Google Drive with MCP',
    badge: 'Google Speaker',
    track: 'AI & Agents',
    cardImage: '/images/confirmed-speakers/mohammad-al-ansari.jpg',
    accentColor: '#4285F4',
  },
  {
    id: 'gleb-otochkin',
    name: 'Gleb Otochkin',
    role: 'Cloud Advocate',
    organization: 'Google',
    talkTitle: 'Building AI Agents with Google ADK',
    badge: 'Google Cloud',
    track: 'AI & Agents',
    cardImage: '/images/confirmed-speakers/gleb-otochkin.jpg',
    accentColor: '#34A853',
  },
  {
    id: 'anuj-jaitly',
    name: 'Anuj Jaitly',
    role: 'Partner and Google & Gemini Practice Leader',
    organization: 'IBM Consulting Canada',
    talkTitle: 'The Future of Digital Trust AI: AI, Quantum Computing and the Next Frontier of Cryptography',
    badge: 'Confirmed Speaker - IBM AI Leader Canada',
    track: 'Quantum & Security',
    cardImage: '/images/confirmed-speakers/anuj-jaitly.jpg',
    accentColor: '#4285F4',
  },
  {
    id: 'punit-solanki',
    name: 'Punit Solanki',
    role: 'Lead AI Solutions Engineer & GDE',
    organization: 'OMERS',
    talkTitle: 'Agents, Assemble! A live demo built using Google ADK',
    badge: 'GDE Session',
    track: 'AI & Agents',
    cardImage: '/images/confirmed-speakers/punit-solanki.jpg',
    accentColor: '#EA4335',
  },
];
