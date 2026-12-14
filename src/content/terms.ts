// Cayuga terms whose spelling is still being checked. A term with verified: false shows a dotted underline
// and the tooltip "Spelling being verified." wherever it appears on the site. Set verified: true once it is
// confirmed; never change a spelling here without checking the site-copy file (keep ʔ and every diacritic).
// `npm run content` fails if a site-copy term marked "(verify)" is missing from this list.
export const TERMS: { term: string; meaning: string; verified: boolean }[] = [
  { term: 'oyęʔgwaʔ', meaning: 'tobacco', verified: false },
  { term: 'jihsǫ́:dak', meaning: 'wild strawberries', verified: false },
  { term: 'ohwáhdaʔ', meaning: 'maple', verified: false },
  { term: 'owahdagriʔ', meaning: 'maple sap', verified: false },
  { term: 'ekwaędahkwaʔ', meaning: 'food storage (dictionary: cupboard (food))', verified: false },
  { term: 'gęnhéhneh', meaning: 'warming season (dictionary: summer)', verified: false },
  { term: 'go̱hsréhneh', meaning: 'cold season (dictionary: wintertime)', verified: false },
]
