// Chemical elements in atomic number order. Names follow Brazilian Portuguese usage; symbols were
// checked against Wikidata, and every Wikipedia title resolves to the element's article on
// pt.wikipedia.org (`wikipediaTitle` is only set where the name alone would land elsewhere).

export type ChemicalElement = Readonly<{
  number: number;
  symbol: string;
  name: string;
  wikipediaTitle?: string;
}>;

// [symbol, name, wikipediaTitle?], indexed by atomic number - 1.
const DATA: readonly (readonly [string, string, string?])[] = [
  ['H', 'Hidrogênio'], // 1
  ['He', 'Hélio'], // 2
  ['Li', 'Lítio'], // 3
  ['Be', 'Berílio'], // 4
  ['B', 'Boro'], // 5
  ['C', 'Carbono'], // 6
  ['N', 'Nitrogênio'], // 7
  ['O', 'Oxigênio'], // 8
  ['F', 'Flúor'], // 9
  ['Ne', 'Neônio'], // 10
  ['Na', 'Sódio'], // 11
  ['Mg', 'Magnésio'], // 12
  ['Al', 'Alumínio'], // 13
  ['Si', 'Silício'], // 14
  ['P', 'Fósforo'], // 15
  ['S', 'Enxofre'], // 16
  ['Cl', 'Cloro'], // 17
  ['Ar', 'Argônio'], // 18
  ['K', 'Potássio'], // 19
  ['Ca', 'Cálcio'], // 20
  ['Sc', 'Escândio'], // 21
  ['Ti', 'Titânio'], // 22
  ['V', 'Vanádio'], // 23
  ['Cr', 'Cromo'], // 24
  ['Mn', 'Manganês'], // 25
  ['Fe', 'Ferro'], // 26
  ['Co', 'Cobalto'], // 27
  ['Ni', 'Níquel'], // 28
  ['Cu', 'Cobre'], // 29
  ['Zn', 'Zinco'], // 30
  ['Ga', 'Gálio'], // 31
  ['Ge', 'Germânio'], // 32
  ['As', 'Arsênio'], // 33
  ['Se', 'Selênio'], // 34
  ['Br', 'Bromo'], // 35
  ['Kr', 'Criptônio'], // 36
  ['Rb', 'Rubídio'], // 37
  ['Sr', 'Estrôncio'], // 38
  ['Y', 'Ítrio'], // 39
  ['Zr', 'Zircônio'], // 40
  ['Nb', 'Nióbio'], // 41
  ['Mo', 'Molibdênio'], // 42
  ['Tc', 'Tecnécio'], // 43
  ['Ru', 'Rutênio'], // 44
  ['Rh', 'Ródio'], // 45
  ['Pd', 'Paládio'], // 46
  ['Ag', 'Prata'], // 47
  ['Cd', 'Cádmio'], // 48
  ['In', 'Índio', 'Índio (elemento químico)'], // 49
  ['Sn', 'Estanho'], // 50
  ['Sb', 'Antimônio'], // 51
  ['Te', 'Telúrio'], // 52
  ['I', 'Iodo'], // 53
  ['Xe', 'Xenônio'], // 54
  ['Cs', 'Césio'], // 55
  ['Ba', 'Bário'], // 56
  ['La', 'Lantânio'], // 57
  ['Ce', 'Cério'], // 58
  ['Pr', 'Praseodímio'], // 59
  ['Nd', 'Neodímio'], // 60
  ['Pm', 'Promécio'], // 61
  ['Sm', 'Samário'], // 62
  ['Eu', 'Európio'], // 63
  ['Gd', 'Gadolínio'], // 64
  ['Tb', 'Térbio'], // 65
  ['Dy', 'Disprósio'], // 66
  ['Ho', 'Hólmio'], // 67
  ['Er', 'Érbio'], // 68
  ['Tm', 'Túlio'], // 69
  ['Yb', 'Itérbio'], // 70
  ['Lu', 'Lutécio'], // 71
  ['Hf', 'Háfnio'], // 72
  ['Ta', 'Tântalo', 'Tântalo (elemento químico)'], // 73
  ['W', 'Tungstênio'], // 74
  ['Re', 'Rênio'], // 75
  ['Os', 'Ósmio'], // 76
  ['Ir', 'Irídio'], // 77
  ['Pt', 'Platina'], // 78
  ['Au', 'Ouro'], // 79
  ['Hg', 'Mercúrio', 'Mercúrio (elemento químico)'], // 80
  ['Tl', 'Tálio'], // 81
  ['Pb', 'Chumbo'], // 82
  ['Bi', 'Bismuto'], // 83
  ['Po', 'Polônio'], // 84
  ['At', 'Astato'], // 85
  ['Rn', 'Radônio'], // 86
  ['Fr', 'Frâncio'], // 87
  ['Ra', 'Rádio', 'Rádio (elemento químico)'], // 88
  ['Ac', 'Actínio'], // 89
  ['Th', 'Tório'], // 90
  ['Pa', 'Protactínio'], // 91
  ['U', 'Urânio'], // 92
  ['Np', 'Netúnio'], // 93
  ['Pu', 'Plutônio'], // 94
  ['Am', 'Amerício'], // 95
  ['Cm', 'Cúrio'], // 96
  ['Bk', 'Berquélio'], // 97
  ['Cf', 'Califórnio'], // 98
  ['Es', 'Einstênio'], // 99
  ['Fm', 'Férmio'], // 100
  ['Md', 'Mendelévio'], // 101
  ['No', 'Nobélio'], // 102
  ['Lr', 'Laurêncio'], // 103
  ['Rf', 'Rutherfórdio'], // 104
  ['Db', 'Dúbnio'], // 105
  ['Sg', 'Seabórgio'], // 106
  ['Bh', 'Bóhrio'], // 107
  ['Hs', 'Hássio'], // 108
  ['Mt', 'Meitnério'], // 109
  ['Ds', 'Darmstádio', 'Darmstádtio'], // 110
  ['Rg', 'Roentgênio'], // 111
  ['Cn', 'Copernício'], // 112
  ['Nh', 'Nihônio'], // 113
  ['Fl', 'Fleróvio'], // 114
  ['Mc', 'Moscóvio'], // 115
  ['Lv', 'Livermório'], // 116
  ['Ts', 'Tenessino', 'Tenesso'], // 117
  ['Og', 'Oganessônio'], // 118
];

export const ELEMENTS: readonly ChemicalElement[] = DATA.map(
  ([symbol, name, wikipediaTitle], i) => ({
    number: i + 1,
    symbol,
    name,
    wikipediaTitle,
  }),
);

export const MAX_ATOMIC_NUMBER = ELEMENTS.length;

export function getElement(atomicNumber: number): ChemicalElement {
  return ELEMENTS[atomicNumber - 1];
}

// Last atomic number of each period of the periodic table.
const PERIOD_ENDS = [2, 10, 18, 36, 54, 86, 118] as const;

export type Period = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function getPeriod(atomicNumber: number): Period {
  return (PERIOD_ENDS.findIndex((end) => atomicNumber <= end) + 1) as Period;
}

export function getWikipediaUrl(element: ChemicalElement): string {
  const title = (element.wikipediaTitle ?? element.name).replaceAll(' ', '_');
  return `https://pt.wikipedia.org/wiki/${encodeURIComponent(title)}`;
}
