/**
 * Brazilian Portuguese copy for the About page ("Como funciona", src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts
 * for where each line shows, and docs/i18n/pt-BR.md, the authority on every word here, which gives the title, the
 * section names, the verdict lines, the privacy rows and the credit prose word for word: §1.1, §2.4, §3.5, §4.2, §8).
 * Three lines leave its wording on purpose, for what is on screen: two section names are shorter (the index must not
 * wrap, see `sections`) and the footer note does not repeat the maker credit's *Feito* (see `footerNote`).
 *
 * Why it reads this way: the page talks to one reader as *você*, a little warmer than the results, in short sentences
 * with no em dashes; the product speaks as *nós* through its verb endings only (*Calculamos*, *Anotamos*, *buscamos*),
 * and the reader's gender is never guessed. Instructions are the imperative of *você* (*Escolha*). Generic pictures are
 * *imagens* (radar and mosaics are never photos); *foto* only where the sentence names Sentinel-2 and Landsat, or
 * daylight cameras (§4.1). A satellite or an object never gets *seu / sua* for its things, so the reader never reads
 * "your" (*a trajetória dele*, *as câmeras*); *o seu* is only for what is the reader's (*o seu ponto*, *o seu
 * navegador*). Object clitics, which split Brazil from Portugal, appear only where both place them the same way
 * (after *que*, *por isso*, *nunca*). Off-nadir in prose is *fora da vertical* (§3.4). The could verdict is quoted in
 * “ ”, lowercase, as the guide writes it. The privacy rows promise exactly what the English promises (§8). Numbers typed
 * into the text keep a no-break space before their unit (*10 m*); the loaded count arrives grouped by fmt('pt-BR') as a
 * mono part, and its participle agrees with it inside the plural, 0 taking the plural (pt-BR puts 0 in `one`). The
 * fetch stamp is ISO and stays as it is. The licence attribution lines stay English in the page itself.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('pt-BR')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Sobre',
  close: 'Fechar',
  sectionsLabel: 'Seções',
  /** "Como / *funciona*." (§4.2): the accent on the word that means "works", the full stop outside it */
  title: [['Como'], [accent('funciona'), '.']] as Rich[],
  /** §1.1's About example; *ele* is *ponto*, the fixed noun of the sentence before */
  lede: 'Escolha uma área de interesse em qualquer lugar da Terra por nome, coordenadas, caixa delimitadora ou GeoJSON. O Novus combina telemetria ambiental multirriscos em tempo real, geometria de passagens orbitais e imagens públicas de satélite, tudo com dados públicos.',

  /**
   * §4.2, but two are shorter. The index is three grid columns, 233 px at its narrowest (1101 px; it hides at 1100),
   * and a mono caps entry must neither wrap nor run under the current entry's 16 px rule (no English one does).
   * *Como encontramos as passagens* (252 px with its number) and *O que os rótulos significam* (236 px) did both; at 25
   * characters (221 px, as long as *O que não conseguimos ver*) they never wrap.
   */
  sections: {
    short: 'Em resumo',
    method: 'Como o Novus monitora uma área',
    words: 'O significado dos rótulos',
    accuracy: 'Limites e precisão',
    privacy: 'Privacidade',
    credits: 'Créditos',
    keys: 'Teclado',
  },

  short: {
    live: {
      term: 'É em tempo real?',
      text: 'A telemetria ambiental é atualizada continuamente: clima e qualidade do ar do Open-Meteo, vazão dos rios do GloFAS, focos de calor do NASA FIRMS, terremotos do USGS e eventos do NASA EONET. Cenas ópticas de satélite chegam aos arquivos públicos de algumas horas a alguns dias após a captura.',
    },
    seeMe: {
      term: 'O que as imagens conseguem mostrar?',
      text: 'As imagens ópticas públicas do Sentinel-2 têm 10 m por pixel, e as do Landsat e Sentinel-1, 15–20 m; portanto, não é possível distinguir pessoas ou veículos. O Novus verifica áreas de 10, 25 ou 50 km quanto às condições ambientais, não para vigilância.',
    },
    every: {
      term: 'Quais sensores e satélites são monitorados?',
      text: 'Cerca de 400 satélites públicos de imagens, radar, meteorologia e voos tripulados, da CelesTrak, além dos sensores térmicos VIIRS ativos do NOAA-20 e NOAA-21. As fontes aposentadas em 2026 (MODIS Terra e VIIRS S-NPP) foram excluídas; alvos de missões militares ou privadas não são públicos.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name (*o CelesTrak*, §8); US Space Force is *Força Espacial dos EUA* (§8) */
    orbits: [
      'Cada objeto em órbita tem um conjunto público de números que descreve a trajetória dele. O ',
      link('CelesTrak'),
      ' publica esses números a partir do rastreamento da Força Espacial dos EUA, e baixamos uma cópia nova a cada seis horas.',
    ] as AboutPart[],
    /** "Esta página carregou 16.912 objetos, obtidos em 2026-11-08 03:34Z." The participle agrees with the count */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'Esta página carregou ',
      num(f.int(count)),
      ` ${count === 0 ? 'objetos, obtidos' : f.plural(count, { one: 'objeto, obtido', many: 'objetos, obtidos', other: 'objetos, obtidos' })} em `,
      num(stamp),
      '.',
    ],
    sgp4: 'O Novus propaga a trajetória de cada satélite com o SGP4 ao longo dos últimos sete dias para encontrar passagens sobre sua área de interesse e, em paralelo, avalia o perigo de incêndio, anomalias de inundação do GloFAS, estresse térmico de Rothfusz, saturação do escoamento superficial e pressão sinótica de tempestades.',
    facts: {
      /** The term is §4.1's About term for "straight down" */
      straightDown: {
        term: 'Na vertical',
        text: 'O Sentinel-2 e o Landsat olham direto para baixo, para uma faixa do solo: cerca de 290 km de largura no Sentinel-2 e 185 km no Landsat. Você precisa estar dentro da faixa.',
      },
      /** "Tilting camera" is *câmera que se inclina* (§4.1); the could verdict quoted as §6 writes it */
      tilting: {
        term: 'Câmeras que se inclinam',
        text: 'Muitos satélites comerciais conseguem apontar de 30 a 45 graus fora da vertical. Se você estava ao alcance, chamamos de “pode ter apontado aqui”.',
      },
      /** *foto*: the sentence is about daylight cameras, whose pictures are photos; radar in the dark does count */
      daylight: { term: 'Luz do dia', text: 'Câmeras comuns precisam do sol. Uma passagem no escuro nunca conta como foto.' },
      /**
       * *capta o eco* (captar, §1.4); the brightness words are the radar note's under the picture (§3.7). One *por
       * isso* only (the guide's *por isso as mostramos*, §1.2): the first "so" is a new sentence with *Assim,*
       */
      radar: {
        term: 'Radar',
        text: 'O Sentinel-1 não precisa do sol. Emite micro-ondas e capta o eco. Assim, vê através das nuvens e de noite, olhando para um dos lados da trajetória. As imagens dele também são públicas, por isso as mostramos, em tons de cinza: terreno irregular e prédios aparecem claros, água calma aparece escura.',
      },
      /** "frame" is *imagem* here (a full-disc picture, not a time-lapse *quadro*) */
      weather: {
        term: 'Satélites meteorológicos',
        text: 'Alguns ficam sobre o equador e observam metade do planeta a cada 10 minutos. Se você está do lado da Terra voltado para eles, aparece em todas as imagens.',
      },
      observability: {
        term: 'Prioridade de SAR com nuvens',
        text: 'Quando a cobertura média de nuvens ópticas passa de 40% (ou não há cenas ópticas sem nuvens), o Novus não faz afirmações com base em imagens encobertas e dá prioridade ao radar SAR do Sentinel-1 no selo de observabilidade e no conjunto de evidências.',
      },
      hazards: {
        term: 'Informes verificados [E1..E7]',
        text: 'Cada informe situacional vincula as afirmações diretamente a selos de evidência verificados no servidor ([E1] a [E7]), que abrangem pontuações de risco, clima na superfície, qualidade do ar, cobertura orbital, focos de calor FIRMS, exposição IPCC Tier-1 e vazão dos rios do GloFAS.',
      },
    },
    archives:
      'As imagens vêm do Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS e EUMETSAT Meteosat; os endpoints de borda (/api/analyze, /api/firms, /api/planetary, /api/insights) combinam fluxos em tempo real de clima, qualidade do ar, inundações, calor e riscos globais.',
    photoFacts: {
      /** "for your screen": *para exibição* (§1.4: no *tela* / *ecrã*) */
      touchUps: {
        term: 'Retoques',
        text: 'As fotos do Sentinel-2 e do Landsat passam por equilíbrio de cores, suavização e um leve realce de nitidez para exibição. O ajuste é o mesmo em toda a imagem. Nada é acrescentado nem removido.',
      },
      /** The photo viewer's north arrow is labelled N, as in English */
      whichWayUp: {
        term: 'Onde fica o norte',
        text: 'As fotos do Sentinel-2 e do Landsat mantêm a grade cartográfica que o próprio arquivo usa para o seu lugar. Por isso, o norte pode não ficar bem para cima, e sim alguns graus para o lado. Quando você abre uma foto, a seta N mostra exatamente onde ele fica.',
      },
    },
  },

  /** After each verdict's definition, as the next sentence (§3.5, word for word) */
  verdictMore: {
    imaged: 'Se aparece aqui, é a imagem real.',
    likely: 'A imagem ainda não é pública, ou foi descartada por causa das nuvens.',
    could: 'Não temos como saber se realmente olhou.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Posições exatas',
      text: 'Os dados orbitais públicos têm precisão de cerca de um quilômetro, e o erro cresce um pouco a cada dia. Os horários podem errar por alguns segundos.',
    },
    secret: {
      term: 'Satélites secretos',
      text: 'Algumas das melhores câmeras em órbita pertencem a forças armadas. Não aparecem aqui.',
    },
    clouds: {
      term: 'Nuvens',
      text: 'Muitas passagens ópticas captam apenas nuvens. O Novus verifica máscaras SCL/QA_PIXEL de 64×64 sobre a área-alvo e interrompe a análise óptica quando a cobertura de nuvens passa de 40%.',
    },
    screening: {
      term: 'Escopo da triagem de riscos',
      text: 'Os índices de risco medem perigos ambientais no entorno, não defesas locais contra enchentes, causas de ignição ou inspeções de engenharia. As estimativas de exposição usam uma densidade uniforme de biomassa IPCC Tier-1 (150 tC/ha), e o VIIRS de 375 m detecta anomalias de calor ativas, não cicatrizes antigas.',
    },
    delays: { term: 'Atrasos', text: 'Os feeds de clima, GloFAS, FIRMS, USGS e EONET são atualizados continuamente, mas os blocos de arquivo óptico podem levar de algumas horas a dois dias para serem publicados.' },
  },

  /** Exactly as strong as the English, no more and no less; `kept`, `others` and `links` are §8's, word for word */
  privacy: {
    where: { term: 'Onde é calculado', text: 'Os cálculos orbitais e a renderização do globo acontecem no seu navegador; as rotas de borda do Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) agregam feeds ambientais e de risco abertos.' },
    kept: {
      term: 'O que guardamos',
      text: 'As áreas de interesse fixadas na lista de monitoramento guardam o rótulo do lugar escolhido, coordenadas arredondadas, raio e pontuações instantâneas em RPCs opcionais do Supabase ou no armazenamento do navegador. As métricas agregadas de uso contam apenas células de cerca de 10 km e visualizações compartilhadas, sem endereços IP nem cookies de rastreamento.',
    },
    others: {
      term: 'Quem mais tem acesso',
      text: 'Fragmentos integrados resolvem a maioria dos nomes de lugares offline; buscas online consultam Open-Meteo, Photon ou Nominatim. Imagens e feeds de risco acessam Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE e, quando configurados, Gemini ou Earth Engine.',
    },
    links: {
      term: 'Links de compartilhamento',
      text: 'Só são criados quando você compartilha algo. Quem tiver o link vê o nome do lugar, um ponto arredondado para cerca de 1 km e a passagem que você escolheu.',
    },
  },

  /** Product, agency, licence and people's names as they are; the prose is §8's, OpenStreetMap's own Portuguese wording */
  credits: {
    madeBy: { who: 'Feito por', text: (handle: string): AboutPart[] => ['', link(handle), ' no GitHub'] },
    support: { who: 'Apoie', text: [link('Ajude o Novus a continuar grátis :)')] as AboutPart[] },
    monitoring: {
      who: 'Riscos e clima',
      text: 'Clima e qualidade do ar Open-Meteo e inundações Copernicus GloFAS; NASA FIRMS VIIRS NOAA-20/21; riscos sísmicos USGS; NASA EONET.',
    },
    gibs: 'Imagens do GIBS da NASA, parte do EOSDIS. GOES via NOAA e CIRA, Himawari via JMA.',
    archives: {
      who: 'Arquivos',
      text: 'Microsoft Planetary Computer e Element 84 Earth Search; a banda de 15 m do Landsat vem do Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Órbitas', text: 'Conjuntos de elementos do CelesTrak. SGP4 por satellite.js.' },
    placeNames: { who: 'Nomes de lugares', text: 'Photon, da komoot. Dados do mapa © colaboradores do OpenStreetMap (ODbL).' },
    textures: { who: 'Texturas da Terra', text: 'Solar System Scope (CC BY 4.0), a partir do Blue Marble e do Black Marble da NASA.' },
    type: { who: 'Tipografia', text: 'Instrument Sans e Serif, da Instrument; Martian Mono, da Evil Martians (SIL OFL).' },
  },

  /** Infinitives, no pronoun (§1.1); *imagem*, *Ampliar* and *Buscar um lugar* as the viewer and search say them (§4.2) */
  keys: {
    search: 'Buscar um lugar',
    suggestions: 'Navegar pelas sugestões',
    choose: 'Escolher',
    passes: 'Percorrer as passagens',
    photos: 'Imagem anterior / próxima',
    expand: 'Ampliar a imagem',
    zoom: 'Zoom (com a imagem ampliada)',
    play: 'Reproduzir ou pausar a passagem',
    back: 'Voltar ou fechar',
    help: 'Esta página',
  },
  /** The names printed on Brazilian keyboards' caps (§4.2: *Enter*, *Espaço*, *Esc*) */
  keyNames: { enter: 'Enter', space: 'Espaço', esc: 'Esc' },

  /** As the landing's credit says it (§3.7: *Feito por @msrishav-28*) */
  builtBy: (handle: string): AboutPart[] => ['Feito por ', link(handle), ' no GitHub'],
  /**
   * §8's sentence with *Tudo vem de* for *Feito com*: the note sits on the same mono caps row as builtBy's *Feito
   * por* (and credits.madeBy says it too), where the English varies "Built by" and "Made from"
   */
  footerNote: 'Feito com dados orbitais, observação da Terra e telemetria de riscos públicos. Não operamos nenhum desses sensores.',
}

export default about
