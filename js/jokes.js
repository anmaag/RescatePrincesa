// Chistes muy picantes y juguetones de Borja durante la aventura

const JOKES = {
  general: [
    'Un trago de Coca-Cola fresquita, un Marlboro entre los labios y Angelina esperándome… ¡si me dan a elegir postura, elijo todas! 🥤🚬😘',
    'Angelina me espera arriba en la torre… espero que tenga la cama bien hecha, porque hoy Borja viene con el turbo puesto. 😏🔥',
    'Dicen que fumar Marlboro acorta el aliento, pero para aguantar toda la noche con Angelina me sobra fuelle. 🚬😜',
    '¿Hace calor aquí o es que Angelina me está mandando indirectas subidas de tono desde el balcón? 😘🔥',
    'Mira que en el fondo soy del Barça, pero el fútbol de Hansi Flick me quita las ganas de vivir… ¡menos mal que Angelina me las devuelve! ⚽😏',
    'Con este meneo de caderas al saltar, si no acabo en la cama real con Angelina, me rifan en la barra del bar. 😜💃',
  ],
  cola: [
    '¡Mmm, Coca-Cola bien fría! Con estas burbujas y un Marlboro después, Angelina no me suelta hasta mañana. 🥤🚬😏',
    '¡Subidón de Coca-Cola! Ahora sí que estoy chispeante, duro y con ganas de fiesta. 🥤🔥😜',
    'Nada como una Coca-Cola para levantar el ánimo… ¡y alguna cosita más cuando vea a Angelina! 😘🥤',
  ],
  pepsi: [
    '¡Puaj, Pepsi! Me has quitado hasta las ganas de quitarme la camiseta delante de Angelina… 🤢💙',
    '¿Pepsi en vez de Coca-Cola? ¡Eso es delito penal y encima me quita sobres! 😤🥤',
    '¡Qué asco de Pepsi! Necesito dos caladas de Marlboro y un buen achuchón de Angelina para olvidar este trago. 🚬🤢',
  ],
  terrace: [
    '¡Por fin en mi salsa! Terraza, Coca-Cola, paquete de Marlboro y cero táctica aburrida de Hansi Flick. 🥤🚬😎',
    'Aquí entre cañas, Coca-Colas y Marlboro me siento el rey del mambo… ¡Angelina, ve quitándote la corona! 😏🔥',
  ],
  stadium: [
    'Soy del Barça hasta la médula, pero ver jugar al equipo de Hansi Flick con la defensa en el centro del campo me pone de los nervios… ⚽😤',
    '¡Hansi Flick, vaya muermo de partido! Ni con tres Coca-Colas y medio paquete de Marlboro aguanto tu fútbol. 🥤🚬⚽',
  ],
  envelope: [
    '¡Otro sobre bien gordo! Con este fajo, la suite nupcial con Angelina y el cartón de Marlboro están pagados. ✉️🚬😏',
    '¡Qué gustito da abrir un sobre calentito! Hoy Angelina cena marisco y desayuno en la cama. 💸😘',
    'A este paso compro el Camp Nou, echo a Hansi Flick y pongo barra libre de Coca-Cola. 🤑🥤',
    '¡Sobre al bolsillo! Angelina, ve poniéndote cómoda, que Borja invita a la ronda más picante de la noche. 🥂😜',
  ],
  stomp: [
    '¡Encima tuyo y sin pedir permiso! Si te gusta que te pisen, haberte quedado en el banquillo de Flick. 😉💥',
    'Mucho escudo del Barça, pero te acabo de dar un repaso que ni en el vestuario tras perder 4-0. 😜⚽',
    '¡Pisotón con cariño y un poco de ceniza de Marlboro! Que no se diga que Borja no reparte placer. 🚬😏',
    'En el fondo somos del mismo equipo, chaval, ¡pero hoy el delantero centro de Angelina soy yo! 🔥⚽',
  ],
  lluis: [
    '¡Lluis, suelta el palo de golf y deja ya BOX, que aquí el único que hace hoyo en uno con Angelina soy yo! ⛳😉',
    '¡Vaya swing, Lluis! Entre el golf y los de BOX no das ni una… ¡Borja se pasa al PESOE y te manda al búnker! ⛳🔴😏',
  ],
  andres: [
    '¡Andrés, qué calor hace en este cañón! ¿Es por la lava o porque te pongo cardiaco con mi Marlboro? 🔥🚬😜',
    '¡Adiós, Andrés! Dile a Hansi Flick que su táctica es un desastre y que voy a por él. 😏⚽',
  ],
  flick: [
    '¡Hansi Flick! Soy del Barça de corazón, pero odio cómo juega tu equipo… ¡toma doble salto picante en toda la pizarra! ⚽🔥😉',
    '¡Toma esa, Hansi Flick! Quédate con la posesión estéril, que Borja se lleva la Copa y a Angelina a la cama. 😘🏆',
  ],
  victory: [
    '¡Angelina, por fin juntos! Traigo Coca-Cola fría, un Marlboro para después y muchas ganas de celebrar a puerta cerrada… 😘🔥👑',
  ],
  politics: [
    '¿Pero quién ha ganado estas elecciones? ¡Ni con tres Coca-Colas y un Marlboro entiendo este pacto! 🤯🚬',
    '¡Qué lío de urnas! Borja solo quería una noche picante con Angelina y acaba en mitad de un escrutinio. 🗳️😏',
  ],
  toGreen: [
    'Bueno, me pongo de verde con BOX a ver si estos arreglan algo… aunque tienen pinta de ser tan aburridos como el fuera de juego de Flick. 🟢😅',
    'Me paso a BOX… ¡espero que no me salga tan rana como el último fichaje! 🟢😜',
  ],
  toRed: [
    '¡Menudo chasco con BOX! Borja rectifica, se enciende un Marlboro y se pasa al PESOE (ROJO) con estilo. 🔴🚬🔥',
    'Confirmado: los de BOX no valían un pimiento… ¡ahora todo al PESOE a por Angelina! 🔴😏',
  ],
};

const usedByCat = new Map();

export function getJoke(category = 'general') {
  const pool = JOKES[category] || JOKES.general;
  let used = usedByCat.get(category);
  if (!used || used.size >= pool.length) {
    used = new Set();
    usedByCat.set(category, used);
  }
  const available = pool.filter((_, idx) => !used.has(idx));
  const pick = available[Math.floor(Math.random() * available.length)];
  used.add(pool.indexOf(pick));
  return pick;
}
