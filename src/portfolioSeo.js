import { portfolioDomain } from './editions.js'

const url = 'https://' + portfolioDomain + '/'
const description = 'Explore Ammar Al-sayari’s software development portfolio, including MalafaTech, Sawlah and Ballot, his IT experience and education at King Abdulaziz University.'
const person = {
  '@type': 'Person',
  '@id': url + '#person',
  name: 'Ammar Al-sayari',
  alternateName: ['amar9dev', 'عمار الصيعري'],
  jobTitle: 'Software Developer',
  url,
  sameAs: ['https://www.linkedin.com/in/amar9dev/'],
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'King Abdulaziz University' }
}

export function portfolioHead() {
  const graph = [
    { '@type': 'WebSite', '@id': url + '#website', url, name: 'Ammar Al-sayari', alternateName: 'amar9dev' },
    { '@type': 'ProfilePage', url, description, isPartOf: { '@id': url + '#website' }, mainEntity: person }
  ]
  return [
    {tag: 'link', attrs: {rel: 'canonical', href: url}},
    {tag: 'link', attrs: {rel: 'icon', href: '/favicon.png'}},
    {tag: 'meta', attrs: {name: 'description', content: description}},
    {tag: 'meta', attrs: {name: 'google-site-verification', content: 'Tm966HsGm9U-5lSM5eGSVIYfx0lRN9A1Dd6YDGxfN5o'}},
    {tag: 'meta', attrs: {property: 'og:url', content: url}},
    {tag: 'meta', attrs: {property: 'og:type', content: 'profile'}},
    {tag: 'meta', attrs: {property: 'og:title', content: 'Ammar Al-sayari | Software Developer · amar9dev'}},
    {tag: 'meta', attrs: {property: 'og:description', content: description}},
    {tag: 'script', attrs: {type: 'application/ld+json'}, children: JSON.stringify({
      '@context': 'https://schema.org', '@graph': graph,
    })},
  ].map(tag => ({ ...tag, injectTo: 'head' }))
}
