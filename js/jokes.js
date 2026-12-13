// Chistes muy picantes, variados y sin repetición para Borja

const JOKES = {
  general: [
    'Un trago de Coca-Cola fresquita, un Marlboro entre los labios y Angelina esperándome… ¡si me dan a elegir postura, elijo todas! 🥤🚬😘',
    'Angelina me espera arriba en la torre… espero que tenga la cama bien hecha, porque hoy Borja viene con el turbo puesto. 😏🔥',
    'Dicen que fumar Marlboro acorta el aliento, pero para aguantar toda la noche con Angelina me sobra fuelle. 🚬😜',
    '¿Hace calor aquí o es que Angelina me está mandando indirectas subidas de tono desde el balcón? 😘🔥',
    'Mira que en el fondo soy del Barça, pero el fútbol de Hansi Flick me quita las ganas de vivir… ¡menos mal que Angelina me las devuelve! ⚽😏',
    'Con este meneo de caderas al saltar, si no acabo en la cama real con Angelina, me rifan en la barra del bar. 😜💃',
    'Me dicen que voy muy rápido… normal, ¡si Angelina me ha escrito "mis padres no están en el castillo"! 📱🔥',
    'Entre tanto sobre y tanta Coca-Cola, esta noche en la alcoba real vamos a gastar más muelles que un colchón de motel. 🛏️😏',
    '¿Doble salto? Espera a ver el triple mortal que me marco cuando Angelina se quite la corona. 👑🔥',
    'El que diga que el dinero no da la felicidad es porque no ha visto la cara de Angelina cuando saco un fajo de sobres. ✉️😘',
    'Tengo la Coca-Cola fría, el Marlboro encendido y cero ganas de dormir solo… ¡Angelina, ve enfriando el champán! 🥂🚬',
    'Si Hansi Flick pusiera la misma intensidad que pongo yo con Angelina, ganábamos el triplete en febrero. ⚽😜',
    'A mí no me asustan las alturas ni la lava: me asusta llegar arriba y que Angelina se haya puesto el pijama de abuela. 🔥😉',
    '¿Sabes qué tienen en común un buen Marlboro y Angelina? Que empiezo con uno y no paro hasta la madrugada. 🚬💋',
    'Voy tan lanzado que ni el VAR me anula la noche de pasión que me espera en la torre. 📺😏',
    'Si me caigo al vacío no pasa nada, pero si llego tarde a la cita con Angelina me corto la coleta. 😘⚡',
    'La gente busca el tesoro al final del arcoíris; yo lo busco debajo de las sábanas de la princesa. 🌈🛏️',
    'Con esta capa roja parezco un torero… ¡y en la torre me espera la faena de mi vida! 💃🔥',
    'Dicen que el amor es ciego, pero con las curvas de Angelina hasta un árbitro de Primera pita penalti a favor. 😉⚽',
    'Ni gimnasio ni dieta: mi cardio favorito empieza cuando cierro el pestillo de la alcoba real. 💪😘',
    'Me sobra pólvora para toda la noche… y eso que solo llevo tres caladas de Marlboro y media Coca-Cola. 🚬🥤',
    '¿Un consejo de campeón? Nunca rechaces un sobre calentito ni una invitación de Angelina a medianoche. ✉️🌙',
    'Si el castillo tiene paredes gordas, mejor… porque esta noche los vecinos de la torre no pegan ojo. 🏰😏',
    'A falta de balón de oro, me conformo con dos buenas razones para subir a ver a Angelina. 🏆🔥',
    'En política cambio de chaqueta si hace falta, pero en la cama con Angelina soy fiel al juego ofensivo. 🔴🟢😜',
    'Que alguien avise a los bomberos, porque cuando junte la brasa del Marlboro con Angelina va a arder el reino. 🚒🔥',
    'Angelina es mi reina en la torre, pero si llama Zendaya al móvil… ¡aquí hace falta una cama de cuatro plazas! 👑📱🔥',
    'Me dicen que elija entre Angelina y Zendaya… y yo contesto que con dos Coca-Colas frías tengo para las dos. 🥤😏',
    'Hoy rescatamos a Angelina; si mañana me secuestran a Zendaya, me paso el juego en tiempo récord y sin ropa de armadura. 🏃🔥',
    'Entre el póster de Zendaya en mi cuarto y Angelina esperándome arriba, tengo más inspiración que un poeta en primavera. 💋✨',
    'Si Hollywood me llama para hacer de doble con Zendaya, pido que me paguen en sobres y en escenas de cama. 🎬✉️😏',
    'Como buen estanquero, tengo Marlboro de sobra, lotería, Coca-Cola… ¡y todas las consolas del mercado en la trastienda! 🚬🎮',
    'Tengo la PS5, la Switch, la Xbox y hasta una Super Nintendo… ¡pero el único mando que quiero tocar esta noche es a Angelina! 🎮😘',
    'A mí me gustan los juegos de mesa largos: un buen Catan de tarde y una partida sin reglas con Angelina de noche. 🎲🔥',
    'En mi estanco despacho rápido para cerrar pronto y echarme un vicio en la Play antes de subir a la torre. 🚬🕹️',
  ],
  cola: [
    '¡Mmm, Coca-Cola bien fría! Con estas burbujas y un Marlboro después, Angelina no me suelta hasta mañana. 🥤🚬😏',
    '¡Subidón de Coca-Cola! Ahora sí que estoy chispeante, duro y con ganas de fiesta. 🥤🔥😜',
    'Nada como una Coca-Cola para levantar el ánimo… ¡y alguna cosita más cuando vea a Angelina! 😘🥤',
    'Con este chute de cafeína y azúcar no necesito ni viagra: ¡tiembla, colchón real! ⚡🛏️',
    'Coca-Cola en vena y sonrisa de sinvergüenza: así es como se conquista a una princesa. 😎🥤',
    '¿Sabes por qué brilla tanto la lata roja? Porque lleva la misma chispa que me enciende Angelina. ✨❤️',
    'Un trago largo y a volar: si Angelina me ve llegar así de acelerado, me abre hasta el balcón. 🚀😘',
    'El secreto de mi resistencia nocturna: 50% Coca-Cola fría, 50% mala intención. 🥤😏',
    '¡Con este chute de burbujas aguanto una maratón con Angelina y hasta una segunda vuelta si se apunta Zendaya! 🥤🔥😜',
  ],
  pepsi: [
    '¡Puaj, Pepsi! Me has quitado hasta las ganas de quitarme la camiseta delante de Angelina… 🤢💙',
    '¿Pepsi en vez de Coca-Cola? ¡Eso es delito penal y encima me quita sobres! 😤🥤',
    '¡Qué asco de Pepsi! Necesito dos caladas de Marlboro y un buen achuchón de Angelina para olvidar este trago. 🚬🤢',
    'Me ha dado un bajón que ni con tres chistes picantes remonto… ¡maldita lata azul! 💙💀',
    '¿Quién ha dejado esto aquí? Seguro que fue Hansi Flick para cortarme el rollo antes de llegar a la cama. ⚽😤',
    'Pepsi caliente y sin sobres: la definición exacta de un lunes por la mañana. 🤢💸',
    'Prefiero tragar humo sin filtro que volver a darle un sorbo a esa cosa azulada. 🚬😒',
  ],
  metalslug: [
    '¡Hansi Flick ha mandado a sus matones a mi estanco! Coge el Marlboro, dispara la Coca-Cola y que empiece el Metal Slug. 🔥🚬',
    '¡Nadie se mete con mi estanco, mis consolas ni con Angelina! ¡Toma ráfaga de burbujas picantes! 🥤💥',
    '¡A cubierto tras los barriles! Esto es mejor que un tiroteo de película… ¡aunque prefiero rodar escenas de cama con Zendaya o Angelina! 🎬😘',
    'Heavy Machine Gun no tengo, pero con una Coca-Cola agitada y este Marlboro encendido limpio la calle en dos minutos. 🚬🚀',
    '¡Menuda banda de culés! Venís a saquear el estanco y os vais a llevar más plomo que un dado de metal. 🎲💥',
    '¡Salta encima de las cajas y dispara sin piedad, que Angelina está en la furgoneta del fondo! 📦🔥',
    'Entre tiros y barriles me siento en pleno arcade… ¡solo falta meter cinco duros y ganar una noche con Zendaya! 🕹️💋',
    '¡Abran paso al estanquero más chulo del reino! Ni los sacos de arena frenan mis ganas de fiesta. 💥😏',
  ],
  estanco: [
    '¡Bienvenidos al Estanco de Borja! Aquí hay Marlboro, Coca-Cola fría, sobres… ¡y detrás del mostrador tengo todas las consolas! 🚬🎮',
    'Hoy abro el estanco solo para recoger los 10 sobres de la caja y salir disparado a por Angelina. ✉️🔥',
    '¿Un cartón de Marlboro, un rasca o una partida a la Switch? Borja te atiende con sonrisa pícara. 😏🕹️',
    'En mi estanco no entra ni un culé despistado sin llevarse un repaso… ¡menos si vienen con camiseta del Barça a molestar! ⚽😜',
    'Entre el mostrador del estanco, mis juegos de mesa y la colección de consolas, solo me falta Angelina en la trastienda. 🎲💋',
    'Cierro la persiana del estanco en cuanto llene la saca: ¡que Angelina y Zendaya no esperan! 🚬👑',
    'Los clientes piden tabaco y yo pienso en tirar los dados en la cama real esta noche. 🎲🔥',
  ],
  friki: [
    '¡Mi hábitat natural! Tablero gigante, dados de 20 caras y todas mis consolas enchufadas… ¡solo falta Angelina en modo cooperativo! 🎲🎮',
    'Tengo todas las consolas del mundo, pero la partida más picante se juega en persona y sin mando inalámbrico. 🕹️😘',
    'Tiro el dado y saco un 20 crítico en seducción: ¡tiembla, Angelina, que voy directo a la torre! 🎲🔥',
    'Entre el Catan, el Monopoly y la colección entera de consolas, este salón friki es el paraíso… ¡y con Zendaya de jugadora 2 ni te cuento! 🎮💋',
    'Aquí no se salta, aquí se mueve ficha por el tablero con estilo de gran maestro estanquero. ♟️😎',
    '¡Cuidado con los peones del Barça! En mi tablero mando yo y mis dados están cargados de suerte. 🎲💥',
    'Si me das a elegir entre completar la colección de consolas o una noche con Angelina… me quedo con las dos cosas. 🕹️🔥',
    'Modo multijugador local en la cama real: ¡cero lag y 100% diversión! 🎮😘',
  ],
  plaza: [
    '¡Esto sí es vida! Una plaza entera llena de sobres, cero precipicios y bares cerca para el after con Angelina. ✉️🍻',
    'Recogiendo sobres a dos manos: como siga así, le compro a Angelina un yate y dos cartones de Marlboro. 💸🚬',
    'Aquí no hay que saltar ni un bordillo, solo esquivar culés pesados y llenar la cartera para la noche. 💼😏',
    'Mira cuánto sobre suelto… ¡hoy Angelina no cena menú del día, hoy toca suite con jacuzzi! 🛁😘',
    'Qué gustazo correr en plano: así guardo las rodillas frescas para la prórroga en la alcoba. 😜🔥',
    'Diez sobres y nos vamos: más rápido que un político cuando huele presupuesto nuevo. ✉️💨',
    'Con los sobres de esta plaza le mando un ramo de rosas a Angelina… y una invitación VIP a Zendaya por si se anima. ✉️🌹😏',
  ],
  race: [
    '¡Pisa a fondo, Borja! Que si no llegas en 45 segundos, Angelina se duerme… ¡y hoy no se duerme! 🏎️🔥',
    'Autopista libre, Coca-Cola en mano y el cronómetro echando humo: ¡esto es más rápido que un polvo de emergencia! ⏱️😜',
    'Sin saltos ni rodeos: recto como una bala hacia la torre, que Angelina ya está en picardías. 💨😘',
    'Esquivando defensas a toda pastilla… ¡ni Mbappé en contragolpe corre tanto cuando hay premio en la cama! ⚡⚽',
    '¡Dale gas! Cada segundo que pierdo aquí es un minuto menos de fiesta privada con la princesa. 🏁🔥',
    'Marlboro entre los dientes y pie en la tabla: a esta velocidad llego caliente hasta el portal. 🚬🚀',
    'Corro más rápido que cuando Zendaya me da "me gusta" a una foto… ¡y Angelina me espera con la bata desatada! 🏁💋',
  ],
  terrace: [
    '¡Por fin en mi salsa! Terraza, Coca-Cola, paquete de Marlboro y cero táctica aburrida de Hansi Flick. 🥤🚬😎',
    'Aquí entre cañas, Coca-Colas y Marlboro me siento el rey del mambo… ¡Angelina, ve quitándote la corona! 😏🔥',
    'Mesa de terraza, mantel puesto y buen ambiente: solo falta Angelina sentada encima pidiéndome fuego. 🍷🚬',
    'En esta terraza se liga más con un cigarro y una lata fría que con cien discursos de Lluis. 😎🥤',
    'Que no me quiten la tumbona ni el estanco: así da gusto rescatar princesas. 🚬✨',
    'Si alguien pregunta por mí, estoy en la terraza entrenando el levantamiento de vidrio… y lo que surja. 🍻😜',
    'En esta terraza solo faltan dos cosas: Angelina sentada a mi derecha y Zendaya pidiéndome fuego a mi izquierda. 🚬😘',
  ],
  stadium: [
    'Soy del Barça hasta la médula, pero ver jugar al equipo de Hansi Flick con la defensa en el centro del campo me pone de los nervios… ⚽😤',
    '¡Hansi Flick, vaya muermo de partido! Ni con tres Coca-Colas y medio paquete de Marlboro aguanto tu fútbol. 🥤🚬⚽',
    'Tanto toque horizontal me duerme… ¡con Angelina al menos vamos siempre al ataque directo! 😏🔥',
    'Qué estadio tan grande y qué pocas ganas de marcar gol tienen hoy… menos mal que el mío lo meto en la torre. 🥅😜',
    'Si me pitas fuera de juego aquí, te enseño lo que es jugar sin reglas cuando apaguemos los focos. 🚩😘',
    'Ni en el Camp Nou hay tanta gente mirando como los focos de este campo… ¡a correr que me esperan! 💡⚽',
    'El único partido que no me pierdo hoy es la triple alineación soñada: Borja, Angelina y Zendaya sin árbitro. ⚽🔥😏',
    '¡Tres golazos al Barça de Hansi Flick y me llevo a Angelina del brazo mientras el estanco hace caja! ⚽🥅🚬',
    'Chuto más fuerte que cuando abro una Coca-Cola agitada: ¡prepárate, portería! 🥤⚽🔥',
  ],
  envelope: [
    '¡Otro sobre bien gordo! Con este fajo, la suite nupcial con Angelina y el cartón de Marlboro están pagados. ✉️🚬😏',
    '¡Qué gustito da abrir un sobre calentito! Hoy Angelina cena marisco y desayuno en la cama. 💸😘',
    'A este paso compro el Camp Nou, echo a Hansi Flick y pongo barra libre de Coca-Cola. 🤑🥤',
    '¡Sobre al bolsillo! Angelina, ve poniéndote cómoda, que Borja invita a la ronda más picante de la noche. 🥂😜',
    'Dinero negro no, dinero "para lencería de princesa"… ¡que nadie mire el recibo! ✉️🔥',
    'Otro billete crujiente: suena casi tan bien como Angelina susurrando mi nombre. 💵😘',
    'Con este sobre me pago hasta el hotel con espejo en el techo. 🪞😏',
    '¿A quién le amarga un sobre? A mí desde luego no, y a Angelina menos cuando vea el regalo. 🎁🔥',
    'Sube el saldo y sube la temperatura… ¡esta noche no miramos la factura! 💸🥂',
    'Directo al bolsillo interior, pegadito al paquete de Marlboro. ✉️🚬',
    'Otro sobre al saco: ya me da para la suite con Angelina y para un billete en primera a ver a Zendaya. ✉️✈️💋',
    'Si sigo así monto un club privado con Coca-Cola gratis y pósters tamaño real de Zendaya en el techo. 🤑🥤😏',
  ],
  stomp: [
    '¡Encima tuyo y sin pedir permiso! Si te gusta que te pisen, haberte quedado en el banquillo de Flick. 😉💥',
    'Mucho escudo del Barça, pero te acabo de dar un repaso que ni en el vestuario tras perder 4-0. 😜⚽',
    '¡Pisotón con cariño y un poco de ceniza de Marlboro! Que no se diga que Borja no reparte placer. 🚬😏',
    'En el fondo somos del mismo equipo, chaval, ¡pero hoy el delantero centro de Angelina soy yo! 🔥⚽',
    '¡Al suelo! Que no estás ni para jugar la Copa del Rey con esa cintura de madera. 💥😜',
    'Te acabo de dejar más plano que la defensa del Barça en un contragolpe. ⚽💥',
    '¡Pum! Otro que se queda mirando el techo mientras Borja sigue a lo suyo. 😎✨',
    'Si querías contacto físico, haberte buscado otro deporte… ¡el mío es solo con Angelina! 😘🔥',
    '¡Tarjeta roja directa y a la ducha fría! 🟥🚿',
    'Ni con doble pivote me paras hoy, campeón. 💥🏃',
  ],
  lluis: [
    '¡Lluis, suelta el palo de golf y deja ya BOX, que aquí el único que hace hoyo en uno con Angelina soy yo! ⛳😉',
    '¡Vaya swing, Lluis! Entre el golf y los de BOX no das ni una… ¡Borja se pasa al PESOE y te manda al búnker! ⛳🔴😏',
    'Lluis, recoge tus pelotas de golf y tu gorra verde, que esta partida la gana Borja por goleada. 🏌️💥',
    'Mucho discurso patriótico y mucho green, pero en el cuerpo a cuerpo no aguantas ni medio asalto. 😜⛳',
    '¡Hoyo en uno en tu cabeza, Lluis! Ahora vete a dar mítines al vestuario. 🔴🔥',
  ],
  andres: [
    '¡Andrés, qué calor hace en este cañón! ¿Es por la lava o porque te pongo cardiaco con mi Marlboro? 🔥🚬😜',
    '¡Adiós, Andrés! Dile a Hansi Flick que su táctica es un desastre y que voy a por él. 😏⚽',
    'Andrés, quítate de en medio que la lava quema menos que las ganas que le tengo a Angelina. 🌋😘',
    '¡Al magma de cabeza! A ver si ahí abajo aprendes a defender mejor la banda. 🔥💥',
    'Buen intento, Andrés, pero nadie frena a un hombre con Coca-Cola fría y cita romántica. 🥤🔥',
  ],
  flick: [
    '¡Hansi Flick! Soy del Barça de corazón, pero odio cómo juega tu equipo… ¡toma doble salto picante en toda la pizarra! ⚽🔥😉',
    '¡Toma esa, Hansi Flick! Quédate con la posesión estéril, que Borja se lleva la Copa y a Angelina a la cama. 😘🏆',
    '¡Se acabó tu línea adelantada, Hansi! Esta noche el único que tira desmarques soy yo en la alcoba real. 🛏️⚽',
    'Vuelve a Alemania con tu libreta táctica, que aquí manda el juego alegre y picante de Borja. 📋💥',
    '¡Tres cabezazos y a la lona, míster! Angelina es mía y la fiesta empieza ya. 👑🔥',
    '¡Game over, Hansi Flick! Borja se lleva la copa, a Angelina a la cama y encima le manda un guiño a Zendaya. 🏆😉',
  ],
  victory: [
    '¡Angelina, por fin juntos! Traigo Coca-Cola fría, un Marlboro para después y muchas ganas de celebrar a puerta cerrada… 😘🔥👑',
    '¡Campeones de la alcoba! Que apagen las cámaras del reino que aquí empieza el verdadero partido sin árbitro. 🛏️💋',
    'Misión cumplida, princesa: el resto de la noche no apto para menores ni para el VAR. 🔥🥂',
    '¡Apaguen las velas que Borja viene on fire! Y que nadie mencione a Zendaya hasta que salga el sol… o mejor sí. 😏🔥👑',
    'Colchón real estrenado, Coca-Cola en la mesita y Angelina rendida: solo falta que Zendaya nos aplauda desde el palco. 🛏️💋',
    'Ni todas mis consolas ni mil juegos de mesa superan esta partida privada en la cama con Angelina. 🎮🛏️🔥',
  ],
  politics: [
    '¿Pero quién ha ganado estas elecciones? ¡Ni con tres Coca-Colas y un Marlboro entiendo este pacto! 🤯🚬',
    '¡Qué lío de urnas! Borja solo quería una noche picante con Angelina y acaba en mitad de un escrutinio. 🗳️😏',
    'Prometen bajadas de impuestos y subidas de pasión… ¡yo solo voto por llegar a la cama real! 🗳️🔥',
    'Tanta papeleta y tanto mitin, y al final los únicos sobres que importan son los que llevo en el bolsillo. ✉️😜',
    'Si me votan a mí, prometo Coca-Cola gratis en cada terraza y cama doble en cada torre. 🥤🛏️',
    'Esto de las elecciones es como ligar de madrugada: todos prometen mucho y luego nadie cumple. 😏🗳️',
  ],
  toGreen: [
    'Bueno, me pongo de verde con BOX a ver si estos arreglan algo… aunque tienen pinta de ser tan aburridos como el fuera de juego de Flick. 🟢😅',
    'Me paso a BOX… ¡espero que no me salga tan rana como el último fichaje! 🟢😜',
    'Verde que te quiero verde… pero con este traje parezco un lechuga con Marlboro. 🟢🚬',
    'A ver qué tal sienta el verde de BOX… aunque me da que me va a durar menos que un cubata en feria. 🟢🍹',
    'Cambio de look a verde BOX: si Angelina me ve así, espero que no me cierre la puerta. 🟢😬',
  ],
  toRed: [
    '¡Menudo chasco con BOX! Borja rectifica, se enciende un Marlboro y se pasa al PESOE (ROJO) con estilo. 🔴🚬🔥',
    'Confirmado: los de BOX no valían un pimiento… ¡ahora todo al PESOE a por Angelina! 🔴😏',
    '¡Fuera el verde! El rojo pasión pega mucho más con mi capa, mi Coca-Cola y la noche que nos espera. 🔴🥤😘',
    'Rectificar es de sabios y cambiar de color a rojo pasión es de campeones de alcoba. 🔴🔥',
    'Vuelvo al rojo PESOE con más sobres, más chulería y ganas de comerse a la princesa. 🔴✉️💋',
  ],
};

// Mazo barajado por categoría (Fisher-Yates) + historial global para evitar repeticiones seguidas
const deckByCategory = new Map();
const recentJokes = [];
const RECENT_LIMIT = 18;

function shuffleIndices(len) {
  const arr = Array.from({ length: len }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getJoke(category = 'general') {
  const pool = JOKES[category] || JOKES.general;
  let deck = deckByCategory.get(category);
  if (!deck || deck.length === 0) {
    deck = shuffleIndices(pool.length);
    deckByCategory.set(category, deck);
  }

  // Preferir un chiste que no haya salido en los últimos RECENT_LIMIT avisos
  let pickPos = deck.findIndex((idx) => !recentJokes.includes(pool[idx]));
  if (pickPos === -1) pickPos = 0;

  const [chosenIdx] = deck.splice(pickPos, 1);
  const text = pool[chosenIdx];

  recentJokes.push(text);
  if (recentJokes.length > RECENT_LIMIT) {
    recentJokes.shift();
  }
  return text;
}
