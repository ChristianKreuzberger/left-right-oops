import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { launchBrowser } from '../test/smoke-utils.mjs';

// Use the game's parser and menu order (there are two maps numbered 6).
const vite = await createServer({ server: { middlewareMode: true, hmr: false } });
const [{ LEVELS }, { levelToState }, { messages }, { levelText }] = await Promise.all([
  '/src/ui/screens.ts', '/src/game/mapLoader.ts', '/src/ui/messages.ts', '/src/ui/levelText.ts',
].map(path => vite.ssrLoadModule(path))).finally(() => vite.close());
const boards = await Promise.all(LEVELS.map(async level => {
  const def = JSON.parse(await readFile(`public/maps/${level.file}`, 'utf8'));
  return { ...level, ...levelToState(def), target: def.minMoves };
}));

const copy = {
  en: {
    start: 'Start', jewel: 'Gold', stone: 'Stone', ice: 'Ice', crate: 'Crate',
    spikes: 'Spikes', crash: 'Land on spikes and your program crashes. Restart the level!',
    goal: 'Guide the arrow to the gold. Place a card or write a code in each box.',
    deck: 'Program cards', cut: 'Cut along the dashed lines. Keep the cards for all levels.',
    extra: 'For longer programs, use this sheet instead of the boxes on the board.',
    program: 'My program', pieces: 'How to play & pieces',
    setup: 'Cut out the pieces. Match the arrow to the start and cover each crate and ice square with a matching piece. Use only the cards shown on your board.',
    play: 'Try one card at a time or lay out the whole program first. Read left to right, row by row. Stop at the gold. If blocked, fix your program and try again.',
    walls: 'Stone and ice block your way. Push a crate by walking into it if the next square is free (not gold).',
    laser: 'Remove the ice one square ahead. The square is now open.',
    frog: 'Put a sequence without G or U in the Frog row. Replay it for every G. Count the sequence once plus your main program. If this saves cards, subtract 1 for grading.',
    cover: 'Cover melted ice and old crate positions with blank tiles.',
  },
  de: {
    start: 'Start', jewel: 'Gold', stone: 'Stein', ice: 'Eis', crate: 'Kiste',
    spikes: 'Stacheln', crash: 'Auf Stacheln stürzt dein Programm ab. Starte das Level neu!',
    goal: 'Führe den Pfeil zum Gold. Lege pro Feld eine Karte oder notiere den Code.',
    deck: 'Programmkarten', cut: 'Schneide entlang der gestrichelten Linien. Nutze die Karten für alle Level.',
    extra: 'Für längere Programme nutze dieses Blatt statt der Felder auf dem Spielplan.',
    program: 'Mein Programm', pieces: 'Spielregeln und Figuren',
    setup: 'Schneide die Figuren aus. Richte den Pfeil wie am Start aus und lege auf jedes Kisten- und Eisfeld das passende Teil. Nutze nur die Karten auf deinem Blatt.',
    play: 'Spiele Karte für Karte oder lege zuerst das ganze Programm. Lies Zeile für Zeile von links nach rechts. Beim Gold bist du am Ziel. Stecken geblieben? Verbessere dein Programm und versuche es erneut.',
    walls: 'Stein und Eis blockieren den Weg. Laufe gegen eine Kiste, um sie auf ein freies Feld zu schieben (nicht auf Gold).',
    laser: 'Entferne das Eis direkt vor dir. Das Feld ist jetzt frei.',
    frog: 'Lege eine Folge ohne G oder U in die Froschzeile. Wiederhole sie bei jedem G. Zähle die Folge einmal zum Hauptprogramm dazu. Sparst du so Karten, ziehe für die Note 1 ab.',
    cover: 'Decke geschmolzenes Eis und alte Kistenplätze mit leeren Plättchen ab.',
  },
  it: {
    start: 'Via', jewel: 'Oro', stone: 'Pietra', ice: 'Ghiaccio', crate: 'Cassa',
    spikes: 'Punte', crash: 'Se tocchi le punte, il programma si blocca. Ricomincia il livello!',
    goal: 'Guida la freccia all’oro. Metti una carta o scrivi un codice in ogni casella.',
    deck: 'Carte per programmare', cut: 'Ritaglia lungo le linee tratteggiate. Usa le carte per tutti i livelli.',
    extra: 'Per programmi più lunghi usa questo foglio al posto delle caselle sul tabellone.',
    program: 'Il mio programma', pieces: 'Regole e pedine',
    setup: 'Ritaglia le pedine. Orienta la freccia come alla partenza e copri ogni cassa e ogni muro di ghiaccio con la pedina corrispondente. Usa solo le carte indicate sul foglio.',
    play: 'Prova una carta alla volta o disponi prima tutto il programma. Leggi da sinistra a destra, riga per riga. Fermati quando raggiungi l’oro. Se ti blocchi, correggi il programma e riprova.',
    walls: 'Pietra e ghiaccio bloccano il passo. Avanza contro una cassa per spingerla su una casella libera (non sull’oro).',
    laser: 'Togli il ghiaccio subito davanti a te. Ora la casella è libera.',
    frog: 'Disponi una sequenza senza G o U sulla riga della Rana. Ripetila per ogni G. Aggiungila una sola volta al programma. Se risparmi carte, sottrai 1 per il voto.',
    cover: 'Copri il ghiaccio sciolto e le vecchie posizioni delle casse con tessere bianche.',
  },
};

const codes = { forward: 'F', left: 'L', right: 'R', laser: 'Z', frog: 'G', pull: 'P', vault: 'V', loop: 'U' };
// Allow for 34 forward moves on the snake and 11 vaults on Ice Crossing.
const deck = { forward: 34, left: 10, right: 10, laser: 8, frog: 8, pull: 4, vault: 11, loop: 3 };
const actions = {
  forward: '<path d="M24 5 42 24H31V43H17V24H6Z"/>',
  left: '<path d="M21 4 4 19 21 34V25H26Q32 25 32 31V43H44V31Q44 13 26 13H21Z"/>',
  laser: '<path d="M26 3 8 28H22L17 45 41 18H27L34 3Z"/>',
  frog: '<circle cx="12" cy="14" r="9"/><circle cx="36" cy="14" r="9"/><ellipse cx="24" cy="28" rx="21" ry="15"/><path fill="none" d="M12 11v6M36 11v6M12 28Q24 41 36 28"/>',
  pull: '<rect x="13" y="2" width="22" height="19"/><path d="M13 2 35 21M35 2 13 21M19 21V31H9L24 46 39 31H29V21Z"/>',
  vault: '<path d="M3 35Q17 -5 39 18L44 12V31L25 27 32 23Q19 10 3 35Z"/><rect x="16" y="33" width="14" height="12"/>',
  loop: '<path d="M24 13 34 24H28V35H20V24H14Z"/><path fill="none" stroke-width="4" d="M42 24A18 18 0 0 0 9 14M9 4V14H19M6 24A18 18 0 0 0 39 34M39 44V34H29"/>',
};
actions.right = `<g transform="translate(48 0) scale(-1 1)">${actions.left}</g>`;
const symbols = {
  start: '<circle cx="24" cy="24" r="21" fill="#dcf6db"/><path fill="#136843" d="M24 8 39 26H30V38H18V26H9Z"/>',
  jewel: '<path fill="#ffcf45" d="M24 3 30 17 45 18 34 29 37 44 24 36 11 44 14 29 3 18 18 17Z"/>',
  stone: '<rect x="4" y="5" width="40" height="38" rx="4" fill="#c4cbd2"/><path d="M4 18H44M4 30H44M24 5V18M14 18V30M34 18V30M24 30V43"/>',
  ice: '<rect x="5" y="5" width="38" height="38" rx="8" fill="#caf2ff"/><path stroke="#15638e" d="M24 9V39M11 16L37 32M11 32L37 16M19 13L24 17 29 13M19 35L24 31 29 35"/>',
  crate: '<rect x="5" y="5" width="38" height="38" rx="2" fill="#ffd4a1"/><path stroke-width="4" d="M11 11L37 37M11 37L37 11"/>',
  spikes: '<path fill="#ffb7ab" d="M4 36 10 12 17 36 24 5 31 36 38 12 44 36Z"/><rect x="3" y="36" width="42" height="7" rx="2" fill="#d72c41"/>',
};
function icon(kind, dir = 0) {
  return `<svg viewBox="0 0 48 48" stroke="#20364a" stroke-width="2" fill="none" stroke-linejoin="round">
    <g transform="rotate(${dir * 90} 24 24)">${symbols[kind]}</g></svg>`;
}

function program(rows, frog) {
  return `<article>${frog ? `<strong>${frog} =</strong>${'<div></div>'.repeat(7)}` : ''}
    ${'<div></div>'.repeat(rows * 8)}</article>`;
}

function cardSheets(lang) {
  const t = copy[lang], m = messages[lang];
  const cards = Object.entries(deck).map(([key, count]) =>
    `<div class="${key}"><small>${codes[key]}</small>
      <svg viewBox="0 0 48 48">${actions[key]}</svg>${m[key]}</div>`.repeat(count));
  return `<section><header>Left, Right, Oops</header><h1>${t.program}</h1>
    <p>${t.extra}</p><p>${t.play}</p>${program(6)}
    <p>${t.frog}</p>${program(0, m.frog)}</section>
    <section><header>Left, Right, Oops</header><h1>${t.deck}</h1>${t.cut}
    <article class="deck">${cards.join('')}</article></section>`;
}

function sheet(board, i, lang) {
  const { grid, turtle, cards, target } = board;
  const t = copy[lang], m = messages[lang];
  const title = levelText[lang]?.[board.file].label ?? board.label;
  const hasSpikes = grid.some(row => row.some(cell => cell.kind === 'spikes'));
  const legend = Object.keys(symbols).filter(k => k !== 'spikes' || hasSpikes);
  const cells = grid.flatMap((row, r) => row.map(({ kind }, c) => {
    const start = r === turtle.row && c === turtle.col;
    return `<div>${start ? icon('start', turtle.dir) : symbols[kind] ? icon(kind) : ''}</div>`;
  }));
  return `<section>
    <header>Left, Right, Oops <span>${i + 1} / ${boards.length}</span></header>
    <h1>${title}</h1>${hasSpikes ? t.crash : cards.includes('loop') ? m.loopHint : t.goal}
    <aside>${legend.map(k => `<span>${icon(k)}${t[k]}</span>`).join('')}</aside>
    <main>${cells.join('')}</main>
    <aside>${cards.map(k => `<span><b>${codes[k]}</b>${m[k]}</span>`).join('')}</aside>
    <header>${t.program}<span>${cards.includes('frog') ? m.known : m.best}: ${target}</span></header>
    ${cards.includes('frog') ? program(1, m.frog) : program(2)}
  </section>`;
}

function guide(lang) {
  const t = copy[lang], m = messages[lang];
  const pieces = ['start'];
  for (const key of ['crate', 'ice']) {
    const count = Math.max(...boards.map(b => b.grid.flat().filter(cell => cell.kind === key).length));
    pieces.push(...Array(count).fill(key));
  }
  return `<section class="guide"><header>Left, Right, Oops</header><h1>${t.pieces}</h1>
    <p>${t.setup}</p><p>${t.play}</p>
    <p><b>F</b> <b>L</b> <b>R</b> ${m.movesTip}</p>
    <p>${icon('stone')} ${icon('crate')} ${t.walls}</p>
    <p>${icon('spikes')} ${t.crash}</p>
    ${['laser', 'frog', 'pull', 'vault', 'loop'].map(k =>
      `<p><b>${codes[k]}</b> <strong>${m[k]}</strong> &ndash; ${t[k] ?? m[k + 'Hint']}</p>`).join('')}
    <p>${t.cover}</p>
    <div class="pieces">${pieces.map(k => `<div>${icon(k)}</div>`).join('')}
      ${'<div></div>'.repeat(pieces.length - 1)}</div></section>`;
}

const css = await readFile('tools/boards.css', 'utf8');
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  for (const lang of Object.keys(messages)) {
    await page.setContent(`<html lang="${lang}"><title>Left, Right, Oops</title><style>${css}</style>
      ${boards.map((board, i) => sheet(board, i, lang)).join('')}${guide(lang)}${cardSheets(lang)}</html>`);
    await page.pdf({ path: `public/left-right-oops-${lang}.pdf`, format: 'A4', printBackground: true });
  }
} finally {
  await browser.close();
}
