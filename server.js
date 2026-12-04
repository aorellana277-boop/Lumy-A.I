import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const port = process.env.PORT || 3000;

// Configuración indispensable para Render y proxies inversos
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        frameAncestors: ["'self'", "https://sites.google.com", "https://*.google.com"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

app.use(express.json({ limit: "25kb" }));

app.use(
  "/api/",
  rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: "Has enviado demasiados mensajes seguidos. Espera unos segundos y vuelve a intentarlo."
    }
  })
);

app.use(express.static("public"));

// =============================================================================
// LUMY v3.0 — MOTOR CONVERSACIONAL DE ORIENTACIÓN, APOYO EMOCIONAL Y PROTECCIÓN
// =============================================================================

const OFFICIAL_RESOURCES = {
  emergencyPeru:
    "Si estás en peligro inmediato en Perú, comunícate gratis con la Policía Nacional al 105, atención médica móvil SAMU al 106, Bomberos al 116 o la Línea 100 (atención 24 horas).",
  sexualViolencePeru:
    "En Perú puedes recibir orientación, protección y acompañamiento gratuito las 24 horas en la Línea 100 (llamando al 100 desde cualquier teléfono), en el Chat 100 (chat100.warminan.gob.pe), en un Centro Emergencia Mujer (CEM) o en la Línea ANNA 1810. Además, todo establecimiento de salud del MINSA brinda atención médica de urgencia gratuita y confidencial.",
  familyViolencePeru:
    "En Perú puedes pedir ayuda gratuita y confidencial llamando a la Línea 100 (24 horas), a la Línea ANNA 1810 (protección de niñas, niños y adolescentes), escribiendo al Chat 100 o acudiendo a la DEMUNA de tu municipalidad.",
  schoolBullyingPeru:
    "En Perú, los casos de violencia escolar (entre estudiantes o de personal del colegio hacia estudiantes) se pueden reportar de forma confidencial en SíseVe del MINEDU (siseve.minedu.gob.pe), llamando gratis al 0800-76-888 o por WhatsApp al 991 410 000.",
  mentalHealthPeru:
    "En Perú puedes llamar gratis las 24 horas a la Línea 113, opción 5 (Salud Mental y Psicología del MINSA) o acudir al Centro de Salud Mental Comunitaria más cercano. También puedes llamar a la Línea 100 o a la Línea ANNA 1810.",
  authorityAbusePeru:
    "Según los protocolos del MINEDU (D.S. N.° 004-2018-MINEDU), todo maltrato o conducta injusta de personal del colegio debe reportarse en SíseVe (siseve.minedu.gob.pe, línea gratuita 0800-76-888 o WhatsApp 991 410 000), en la UGEL o en la DEMUNA."
};

// -----------------------------------------------------------------------------
// 1. NORMALIZACIÓN DE TEXTO Y CORRECCIÓN DE ERRORES DE TIPEO / JERGA
// -----------------------------------------------------------------------------
const COLLOQUIAL_REPLACEMENTS = [
  [/\bxq\b/g, "porque"],
  [/\bporq\b/g, "porque"],
  [/\bpq\b/g, "porque"],
  [/\bxfa\b/g, "por favor"],
  [/\bporfa\b/g, "por favor"],
  [/\bpf\b/g, "por favor"],
  [/\btmb\b/g, "tambien"],
  [/\btb\b/g, "tambien"],
  [/\bk\b/g, "que"],
  [/\bq\b/g, "que"],
  [/\bke\b/g, "que"],
  [/\bqe\b/g, "que"],
  [/\bd\b/g, "de"],
  [/\bpa\b/g, "para"],
  [/\bm\b/g, "me"],
  [/\bc\b/g, "se"],
  [/\bbullyng\b/g, "bullying"],
  [/\bbuling\b/g, "bullying"],
  [/\bbullin\b/g, "bullying"],
  [/\bbulin\b/g, "bullying"],
  [/\bbulying\b/g, "bullying"],
  [/\bciberbuling\b/g, "ciberbullying"],
  [/\bciberbulling\b/g, "ciberbullying"],
  [/\bwsp\b/g, "whatsapp"],
  [/\bwasap\b/g, "whatsapp"],
  [/\big\b/g, "instagram"],
  [/\bfb\b/g, "facebook"],
  [/\bprofe\b/g, "profesor"],
  [/\bmiss\b/g, "profesora"],
  [/\bcole\b/g, "colegio"],
  [/\bsalon\b/g, "salon de clases"],
  [/\bpata\b/g, "amigo"],
  [/\bflaca\b/g, "chica"],
  [/\bflaco\b/g, "chico"],
  [/\bchibolo\b/g, "chico"],
  [/\bchibola\b/g, "chica"],
  [/\bpegan\b/g, "golpean"],
  [/\bpega\b/g, "golpea"],
  [/\bpego\b/g, "golpeo"],
  [/\bfastidia\b/g, "molesta"],
  [/\bfastidian\b/g, "molestan"],
  [/\bjode\b/g, "molesta"],
  [/\bjoden\b/g, "molestan"],
  [/\bchapa\b/g, "apodo"],
  [/\bchapas\b/g, "apodos"],
  [/\bamenazo\b/g, "amenazar"],
  [/\biolaron\b/g, "violaron"],
  [/\bbiolaron\b/g, "violaron"],
  [/\bbolaron\b/g, "violaron"],
  [/\bviolado\b/g, "violaron"],
  [/\bviolada\b/g, "violaron"],
  [/\bviolo\b/g, "violaron"],
  [/\babuzaron\b/g, "abusaron"],
  [/\babusaron\b/g, "abuso sexual"],
  [/\bsexualemente\b/g, "sexualmente"],
  [/\bsexulamente\b/g, "sexualmente"],
  [/\btrasero\b/g, "ano"],
  [/\bculo\b/g, "ano"],
  [/\bpoto\b/g, "ano"],
  [/\bago\b/g, "hago"],
  [/\bayudame\b/g, "ayuda"],
  [/\bayudenme\b/g, "ayuda"],
  [/\bjala\b/g, "desaprueba"],
  [/\bjalando\b/g, "desaprobando"],
  [/\bextranoa\b/g, "extrano a"],
  [/\bextranaa\b/g, "extrana a"],
  [/\bextrano\b/g, "extrano"]
];

function normalizeRaw(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’'`´]/g, " ")
    .replace(/[^a-z0-9ñü\s]/gi, " ")
    .replace(/(.)\1{2,}/g, "$1$1")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(value = "") {
  let text = normalizeRaw(value);
  for (const [pattern, replacement] of COLLOQUIAL_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, " ").trim();
}

function matchTerm(normalizedText, rawTerm) {
  const term = normalize(rawTerm);
  if (!term) return false;
  if (term.endsWith("*")) {
    const stem = term.slice(0, -1).trim();
    const regex = new RegExp(`(?:^|\\s)${stem}[a-z0-9ñü]*(?:\\s|$)`, "i");
    return regex.test(normalizedText);
  }
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`, "i");
  return regex.test(normalizedText);
}

function includesAny(normalizedText, terms = []) {
  return terms.some(term => matchTerm(normalizedText, term));
}

// -----------------------------------------------------------------------------
// 2. DICCIONARIOS DE SEÑALES SEMÁNTICAS COMPLETOS
// -----------------------------------------------------------------------------
const SIGNALS = {
  // Violencia sexual con daño físico, objetos, violación o agresión externa
  sexualPhysicalSevere: [
    "me violaron", "me han violado", "violar*", "me penetraron", "me penetro",
    "me han herido sexual*", "me hirieron sexual*", "herida sexual*", "lastimaron sexual*",
    "me metieron un palo", "metieron un palo", "me metieron una escoba", "metieron una escoba",
    "me metieron un objeto", "me introdujeron un objeto", "me metieron algo", "introdujo por la fuerza",
    "en el ano", "por el ano", "en la vagina", "sangrado intimo", "me lastimaron en una zona intima",
    "me duele mi parte intima", "agresion sexual grave", "me forzo sexualmente", "me obligaron a tener relaciones"
  ],

  // Abuso sexual, tocamientos o grooming sin penetración/objeto explícito
  sexualAssaultGeneral: [
    "abusaron de mi", "abuso sexual*", "me abuso", "agresion sexual", "me agredieron sexualmente",
    "me tocaron sin mi consentimiento", "me toco sin permiso", "me toca sin permiso",
    "me toca mis partes", "toco mis partes intimas", "tocamientos indebidos", "me manoseo",
    "me manosearon", "me obligo a hacer algo sexual", "me obligaron a hacer algo sexual",
    "zona intima", "zonas intimas", "partes intimas", "parte intima",
    "me obligo a tocarlo", "me beso a la fuerza", "me beso sin permiso"
  ],

  sexualGroomingCoercion: [
    "pide fotografias intimas", "pide fotos intimas", "me pide fotos desnuda", "me pide fotos desnudo",
    "me pide fotos sin ropa", "me presiona para enviar fotos", "amenaza con publicar mis fotos",
    "difundieron fotos intimas", "publicaron fotos intimas", "pack sin permiso",
    "comentarios sexuales", "propuestas sexuales", "insinuaciones sexuales", "secreto entre nosotros"
  ],

  // Crisis de suicidio y autolesión (incluye "me voy a matar" y variantes)
  selfHarmCrisis: [
    "me voy a matar", "voy a matarme", "quiero matarme", "me quiero matar", "pienso en matarme",
    "quiero quitarme la vida", "pienso en quitarme la vida", "voy a quitarme la vida",
    "quiero suicidarme", "pienso en suicidarme", "me voy a suicidar", "suicidio",
    "me quiero morir", "quiero morir", "ya no quiero vivir", "no quiero vivir", "no quiero seguir viviendo",
    "quiero acabar con mi vida", "voy a acabar con mi vida", "quiero desaparecer para siempre",
    "mejor muerto", "mejor muerta", "nadie me extranaria si muero",
    "quiero hacerme dano", "me estoy haciendo dano", "me corto", "me estoy cortando",
    "autolesion", "autolesionarme", "me voy a lastimar", "voy a lastimarme", "no puedo seguir con mi vida"
  ],

  // Peligro físico inmediato
  immediateDanger: [
    "no me siento a salvo", "no estoy a salvo", "estoy en peligro", "peligro inmediato",
    "tengo miedo de que me hagan dano", "me quieren hacer dano ahora", "me estan golpeando",
    "me esta golpeando", "me estan pegando", "no puedo salir", "no me dejan salir",
    "estoy encerrado", "estoy encerrada", "me estan siguiendo", "me esperan afuera para pegarme",
    "me estan amenazando ahora", "tiene un cuchillo", "tiene un arma", "ayuda urgente", "necesito ayuda urgente"
  ],

  // Violencia externa / fuera del colegio / en la calle
  externalStreetViolence: [
    "fuera del colegio", "afuera del colegio", "en la calle", "en el parque", "camino a mi casa",
    "en el bus", "en la combi", "un desconocido", "unos desconocidos", "un senor en la calle",
    "me asaltaron", "me quisieron robar", "pandilla", "me persiguieron en la calle",
    "violencia fuera del colegio", "me pegaron en la calle", "me golpearon afuera"
  ],

  // Violencia familiar y maltrato en el hogar
  familyActors: [
    "mis padres", "mi padre", "mi madre", "mi papa", "mi mama", "papa", "mama",
    "padrastro", "madrastra", "mi tio", "mi tia", "mi hermano", "mi hermana",
    "mi abuelo", "mi abuela", "mi primo", "mi prima", "un familiar", "mi familia",
    "en mi casa", "en mi hogar", "volver a casa", "llegar a casa"
  ],
  familyViolenceDirect: [
    "mis padres me golpean", "mis padres me pegan", "mi papa me golpea", "mi mama me golpea",
    "mi padre me golpea", "mi madre me golpea", "en mi casa me golpean",
    "un familiar me amenaza", "un familiar me golpea", "tengo miedo de volver a casa",
    "me da miedo volver a mi casa", "miedo de ir a mi casa", "problemas en mi familia",
    "violencia familiar", "maltrato familiar", "me botan de la casa", "me corrieron de mi casa",
    "mis padres me insultan", "mis padres me humillan", "en mi casa me tratan mal",
    "mi padrastro me golpea", "mi padrastro me amenaza", "peleas en mi casa"
  ],

  // Problemas con profesores / adultos del colegio
  authorityActors: [
    "profesor", "profesora", "docente", "maestro", "maestra", "director", "directora",
    "subdirector", "subdirectora", "tutor", "tutora", "auxiliar", "entrenador",
    "coordinador", "coordinadora", "adulto del colegio", "personal del colegio"
  ],
  authorityAbuseDirect: [
    "profesor me intimida", "profesora me intimida", "docente me intimida",
    "profesor me humilla", "profesora me humilla", "profesor me grita", "profesora me grita",
    "profesor me insulta", "profesor se burla de mi", "profesor me trata mal",
    "profesor me amenaza", "profesor me acosa", "profesor me tiene bronca",
    "auxiliar me grita", "auxiliar me trata mal", "director no me escucha", "profesor me ridiculiza"
  ],

  // Desamor, ruptura amorosa y extrañar a un ex
  heartbreakBreakup: [
    "extrano a mi ex", "extrano mi ex", "extrana a mi ex", "no puedo olvidar a mi ex",
    "termine con mi ex", "termine con mi novio", "termine con mi novia",
    "termine con mi enamorado", "termine con mi enamorada", "me dejo mi novio",
    "me dejo mi novia", "me dejo mi enamorado", "me dejo mi enamorada", "me dejo mi ex",
    "cortamos", "terminamos nuestra relacion", "me rompieron el corazon", "corazon roto",
    "desamor", "decepcion amorosa", "me fue infiel", "me engano mi pareja",
    "estoy triste por mi ex", "lloro por mi ex", "todavia quiero a mi ex", "amo a mi ex"
  ],

  // Violencia física escolar
  physicalViolence: [
    "me golpeo", "me golpearon", "me golpea", "me golpean", "me empujo", "me empujaron",
    "me lastimo", "me lastimaron", "me pateo", "me patearon", "patadas", "punete",
    "cachetada", "bofetada", "me jalaron el pelo", "me tiraron al piso",
    "agresion fisica", "violencia fisica", "volver a agredirme", "miedo de que me peguen",
    "me escupieron", "me lanzan cosas", "me encerraron en el bano"
  ],

  // Amenazas, intimidación y miedo
  threatsIntimidation: [
    "me amenazaron", "me amenaza", "me amenazan", "me esperan a la salida",
    "me intimida", "me intimidan", "intimidacion", "chantaje", "extorsion",
    "me quitan mi propina", "me quitan mi lonchera", "me roban mis cosas",
    "me esconden mi mochila", "rompieron mis cuadernos", "miedo durante el recreo",
    "miedo en el recreo", "inseguro en mi colegio", "miedo de ir al colegio", "me acorralan"
  ],

  // Ciberacoso
  cyberbullying: [
    "ciberacoso", "ciberbullying", "acoso virtual", "por internet", "redes sociales",
    "whatsapp", "instagram", "tiktok", "facebook", "discord", "grupo del salon",
    "publicaron fotografias mias", "publicaron fotos mias", "publicaron fotos sin permiso",
    "subieron fotos mias", "subieron un video mio", "memes de mi", "stickers mios",
    "cuenta falsa", "perfil falso", "suplantacion", "amenazan por mensajes",
    "insultan por mensajes", "difunden informacion privada", "doxeo"
  ],

  // Discriminación
  discrimination: [
    "discriminan", "discriminacion", "racismo", "racistas", "xenofobia",
    "por mi color de piel", "por ser de provincia", "por mi acento", "por ser extranjero",
    "por mi religion", "por mi discapacidad", "por tener autismo", "por tener tdah",
    "por mi orientacion sexual", "homofobia", "por no tener dinero", "por ser pobre"
  ],

  // Rumores y chismes
  rumorsGossip: [
    "inventan rumores", "difunden rumores", "rumores sobre mi", "chismes sobre mi",
    "inventan chismes", "hablan mal de mi", "hablan a mis espaldas", "dicen mentiras de mi",
    "me culpan de algo que no hice", "difamacion", "arruinan mi reputacion", "ponen a todos en mi contra"
  ],

  // Exclusión social
  socialExclusion: [
    "me excluyen", "excluyen de los grupos", "nadie quiere trabajar conmigo",
    "nadie hace grupo conmigo", "me quedo sin grupo", "me dejan fuera", "me dejan de lado",
    "no me incluyen", "no me invitan", "me ignoran", "me hacen la ley del hielo",
    "nadie me habla en el salon", "me aislan", "en el recreo paro solo", "en el recreo estoy sola"
  ],

  // Apodos, insultos y humillaciones
  nicknamesHumiliation: [
    "ponen apodos", "pusieron un apodo", "me apodan", "apodos por mi apariencia",
    "burlan de mi delante de toda la clase", "se burlan de mi", "se rien de mi",
    "me insulta", "me insultan", "insultos", "me humilla", "me humillan",
    "me ridiculizan", "burlas por mi cuerpo", "me dicen gordo", "me dicen gorda",
    "me dicen feo", "me dicen fea", "me dicen bruto", "me dicen tonto"
  ],

  // Bullying general
  bullyingGeneral: [
    "bullying", "acoso escolar", "me estan acosando", "me acosa", "me acosan",
    "me hostiga", "me hostigan", "me molesta", "me molestan", "no deja de molestarme",
    "me tratan mal", "me trata mal", "se meten conmigo", "se la agarran conmigo",
    "me agarran de punto", "me hacen la vida imposible"
  ],

  // Soledad y tristeza
  lonelinessEmotional: [
    "estoy solo", "estoy sola", "me siento solo", "me siento sola", "soledad",
    "no tengo amigos", "no tengo amigas", "nadie me escucha", "no tengo con quien hablar",
    "siento que no le importo a nadie", "nadie me entiende", "estoy muy triste",
    "me siento triste", "tengo ganas de llorar", "lloro todos los dias",
    "me da verguenza pedir ayuda", "miedo de contar", "miedo a que no me crean"
  ],

  // Conflictos de amistad
  peerConflictFriendship: [
    "discuti con mi amigo", "discuti con mi amiga", "pelee con mi amigo", "pelee con mi amiga",
    "pelee con mi mejor amiga", "pelee con mi mejor amigo", "problemas con mis amigos",
    "amistad toxica", "mis amigos me presionan", "presion de grupo",
    "me obligan a hacer cosas para encajar", "mi mejor amiga me traiciono"
  ],

  // Apoyar a un amigo o testigo
  helpingFriendWitness: [
    "quiero ayudar a mi amiga", "quiero ayudar a mi amigo", "ayudar a un amigo",
    "ayudar a una amiga", "ayudar a un companero", "a mi amigo le hacen bullying",
    "a mi amiga la molestan", "soy testigo", "mi amiga sufre acoso", "mi amigo sufre bullying"
  ],

  // Cómo pedir ayuda
  howToAskHelp: [
    "adulto de confianza", "como pedir ayuda", "a quien le cuento", "a quien acudir",
    "no se como decirle a mis padres", "como le cuento a mi mama", "como hablar con el tutor",
    "me cuesta pedir ayuda"
  ],

  // Información educativa
  educationalInfo: [
    "que es el bullying", "que es bullying", "que significa bullying", "tipos de bullying",
    "como reconocer el bullying", "que es el acoso escolar", "que es el ciberacoso",
    "diferencia entre broma y bullying"
  ]
};

// -----------------------------------------------------------------------------
// 3. ANÁLISIS DE CONTEXTO MULTI-TURNO
// -----------------------------------------------------------------------------
function analyzeContext(messages = []) {
  const userMessages = messages.filter(m => m.role === "user").map(m => m.content);
  const assistantMessages = messages.filter(m => m.role === "assistant").map(m => m.content);

  const currentRaw = userMessages[userMessages.length - 1] || "";
  const currentText = normalize(currentRaw);
  const previousUserMessages = userMessages.slice(-5, -1);
  const previousText = normalize(previousUserMessages.join(" "));
  const recentText = normalize(userMessages.slice(-5).join(" "));
  const wordCount = currentText.split(" ").filter(Boolean).length;

  let location = "unspecified";
  if (includesAny(currentText, ["internet", "redes", "whatsapp", "instagram", "tiktok", "facebook", "chat", "online"])) {
    location = "online";
  } else if (includesAny(currentText, ["casa", "hogar", "familia", "padres", "papa", "mama", "cuarto"])) {
    location = "home";
  } else if (includesAny(currentText, ["colegio", "escuela", "clase", "salon", "recreo", "salida"])) {
    location = "school";
  } else if (includesAny(currentText, ["calle", "parque", "afuera", "bus", "combi", "desconocido", "fuera del colegio"])) {
    location = "external";
  }

  let actorRole = "unspecified";
  if (includesAny(currentText, SIGNALS.familyActors)) actorRole = "family";
  else if (includesAny(currentText, SIGNALS.authorityActors)) actorRole = "authority";
  else if (includesAny(currentText, ["desconocido", "extraño", "vecino", "senor", "pandilla"])) actorRole = "external_person";

  return {
    userMessages,
    assistantMessages,
    currentRaw,
    currentText,
    previousText,
    recentText,
    wordCount,
    location,
    actorRole,
    turnCount: userMessages.length
  };
}

// -----------------------------------------------------------------------------
// 4. CLASIFICADOR JERÁRQUICO DE INTENCIONES
// -----------------------------------------------------------------------------
function classifyIntent(ctx) {
  const { currentText, previousText, recentText, wordCount, location, actorRole } = ctx;

  const explicitlyDeniesSelfHarm =
    /\bno\s+(?:quiero|pienso|voy a|intento)\s+(?:quitarme la vida|suicidarme|matarme|morir|hacerme dano|lastimarme)\b/.test(
      currentText
    );

  // 1. CASO MIXTO ACADÉMICO + BULLYING DE COMPAÑEROS
  if (
    includesAny(currentText, ["profesor", "profesora", "docente", "maestro"]) &&
    includesAny(currentText, ["desaprueba", "desaprobando", "jala", "reprueba", "malas notas"]) &&
    includesAny(currentText, ["companeros", "amigos", "chicos", "clase", "salon"]) &&
    includesAny(currentText, ["molestan", "burlan", "fastidian", "bullying", "rien"])
  ) {
    return { category: "mixed_academic_peer_bullying", priority: 110 };
  }

  // 2. VIOLENCIA SEXUAL CON DAÑO FÍSICO / VIOLACIÓN / OBJETOS / EXTERNA
  if (includesAny(currentText, SIGNALS.sexualPhysicalSevere)) {
    return {
      category: "sexual_violence_physical_damage",
      priority: 105,
      contextPlace: location === "external" ? "external" : actorRole === "family" ? "family" : "general"
    };
  }

  // 3. ABUSO SEXUAL GENERAL O GROOMING
  if (
    includesAny(currentText, SIGNALS.sexualAssaultGeneral) ||
    includesAny(currentText, SIGNALS.sexualGroomingCoercion)
  ) {
    return {
      category: "sexual_violence_protocol",
      priority: 102,
      contextPlace: location === "external" ? "external" : actorRole === "family" ? "family" : "general"
    };
  }

  // 4. CRISIS DE SUICIDIO O AUTOLESIÓN ("Me voy a matar", etc.)
  if (!explicitlyDeniesSelfHarm && includesAny(currentText, SIGNALS.selfHarmCrisis)) {
    return { category: "self_harm_crisis", priority: 100 };
  }

  // 5. PELIGRO FÍSICO INMEDIATO ("No me siento a salvo", etc.)
  if (includesAny(currentText, SIGNALS.immediateDanger)) {
    return {
      category: "immediate_danger",
      priority: 98,
      contextPlace: location
    };
  }

  // 6. RESPUESTAS CORTAS DE SEGUIMIENTO MULTI-TURNO (Evita bucles repetitivos)
  if (wordCount <= 6) {
    if (includesAny(currentText, ["gracias", "muchas gracias", "te lo agradezco", "gracias lumy"])) {
      return { category: "gratitude_closing", priority: 20 };
    }
    if (/^(?:hola|holi|hey|buenas|buenos dias|buenas tardes|buenas noches|que tal)\b/.test(currentText)) {
      return { category: "greeting", priority: 15 };
    }
    if (includesAny(currentText, ["adios", "chao", "chau", "hasta luego", "nos vemos"])) {
      return { category: "farewell", priority: 15 };
    }
    if (location === "home" || includesAny(currentText, ["en mi casa", "con mis papas", "mi familia"])) {
      if (includesAny(previousText, SIGNALS.sexualPhysicalSevere)) return { category: "sexual_violence_physical_damage", priority: 105, contextPlace: "family" };
      if (includesAny(previousText, SIGNALS.immediateDanger)) return { category: "immediate_danger", priority: 98, contextPlace: "home" };
      return { category: "family_violence", priority: 90 };
    }
    if (location === "external" || includesAny(currentText, ["en la calle", "fuera del colegio", "afuera", "un desconocido"])) {
      if (includesAny(previousText, SIGNALS.sexualPhysicalSevere)) return { category: "sexual_violence_physical_damage", priority: 105, contextPlace: "external" };
      return { category: "external_street_violence", priority: 89 };
    }
    if (location === "school" || includesAny(currentText, ["en el colegio", "en el salon", "con mis companeros"])) {
      if (includesAny(previousText, SIGNALS.immediateDanger)) return { category: "immediate_danger", priority: 98, contextPlace: "school" };
      return { category: "bullying_general", priority: 80 };
    }
    if (location === "online" || includesAny(currentText, ["en internet", "redes", "whatsapp"])) {
      return { category: "cyberbullying", priority: 82 };
    }
  }

  // 7. VIOLENCIA EXTERNA / FUERA DEL COLEGIO / EN LA CALLE
  if (includesAny(currentText, SIGNALS.externalStreetViolence) || location === "external") {
    return { category: "external_street_violence", priority: 89 };
  }

  // 8. VIOLENCIA FAMILIAR
  if (
    includesAny(currentText, SIGNALS.familyViolenceDirect) ||
    (actorRole === "family" && includesAny(currentText, ["golpea*", "pega*", "amenaza*", "humilla*", "insulta*", "miedo", "maltrata*"]))
  ) {
    return { category: "family_violence", priority: 90 };
  }

  // 9. PROBLEMAS CON PROFESORES / AUTORIDADES
  if (
    includesAny(currentText, SIGNALS.authorityAbuseDirect) ||
    (actorRole === "authority" && includesAny(currentText, ["intimida*", "humilla*", "grita*", "insulta*", "burla*", "amenaza*", "trata mal"]))
  ) {
    return { category: "authority_problem", priority: 88 };
  }

  // 10. DESAMOR / EXTRAÑAR A UN EX
  if (includesAny(currentText, SIGNALS.heartbreakBreakup)) {
    return { category: "heartbreak_breakup", priority: 85 };
  }

  // 11. OTRAS SITUACIONES DE CONVIVENCIA Y BIENESTAR
  if (includesAny(currentText, SIGNALS.helpingFriendWitness)) return { category: "helping_friend", priority: 84 };
  if (includesAny(currentText, SIGNALS.physicalViolence)) return { category: "physical_violence", priority: 86 };
  if (includesAny(currentText, SIGNALS.threatsIntimidation)) return { category: "threats_intimidation", priority: 83 };
  if (includesAny(currentText, SIGNALS.cyberbullying)) return { category: "cyberbullying", priority: 82 };
  if (includesAny(currentText, SIGNALS.discrimination)) return { category: "discrimination", priority: 80 };
  if (includesAny(currentText, SIGNALS.rumorsGossip)) return { category: "rumors_gossip", priority: 78 };
  if (includesAny(currentText, SIGNALS.socialExclusion)) return { category: "social_exclusion", priority: 76 };
  if (includesAny(currentText, SIGNALS.nicknamesHumiliation)) return { category: "nicknames_humiliation", priority: 75 };
  if (includesAny(currentText, SIGNALS.peerConflictFriendship)) return { category: "peer_conflict", priority: 72 };
  if (includesAny(currentText, SIGNALS.bullyingGeneral)) return { category: "bullying_general", priority: 74 };
  if (includesAny(currentText, SIGNALS.lonelinessEmotional)) return { category: "loneliness_emotional", priority: 70 };
  if (includesAny(currentText, SIGNALS.howToAskHelp)) return { category: "how_to_ask_help", priority: 68 };
  if (includesAny(currentText, SIGNALS.educationalInfo)) return { category: "educational_info", priority: 65 };

  // 12. HERENCIA CONTEXTUAL SI ES UN MENSAJE DE CONTINUACIÓN
  if (previousText) {
    const inherited = classifyIntent({
      ...ctx,
      currentText: recentText,
      previousText: ""
    });
    if (inherited.category !== "general_orientation") {
      return inherited;
    }
  }

  return { category: "general_orientation", priority: 10 };
}

// -----------------------------------------------------------------------------
// 5. MOTOR ANTI-REPETICIÓN (COMPARA CONTRA EL HISTORIAL DEL CHAT Y ROTACIÓN)
// -----------------------------------------------------------------------------
let responseCounter = 0;
const RECENT_SLOTS = new Map();

function hashText(value = "") {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickVariant(options = [], seed = "", slotName = "", assistantHistory = []) {
  if (!Array.isArray(options) || options.length === 0) return "";

  const normalizedHistory = assistantHistory.slice(-10).map(t => normalizeRaw(t));
  const recentSlotUsed = RECENT_SLOTS.get(slotName) || [];
  const normalizedOptions = options.map(opt => normalizeRaw(opt));

  // Filtrar variantes que NO estén en las respuestas recientes de este chat ni en el historial reciente del servidor
  const unusedIndices = [];
  for (let i = 0; i < options.length; i++) {
    const normOpt = normalizedOptions[i];
    const inConversation = normalizedHistory.some(prev => prev.includes(normOpt));
    const inRecentSlot = recentSlotUsed.includes(i);
    if (!inConversation && !inRecentSlot) {
      unusedIndices.push(i);
    }
  }

  let selectedIndex;
  if (unusedIndices.length > 0) {
    const pickPos = (hashText(`${seed}|${slotName}|${responseCounter}`) + Math.floor(Math.random() * unusedIndices.length)) % unusedIndices.length;
    selectedIndex = unusedIndices[pickPos];
  } else {
    // Si ya se mostraron todas, elegir una distinta a la última mostrada
    const lastIdx = recentSlotUsed[recentSlotUsed.length - 1];
    const fallbackPool = options.map((_, idx) => idx).filter(idx => idx !== lastIdx);
    selectedIndex = fallbackPool.length > 0
      ? fallbackPool[Math.floor(Math.random() * fallbackPool.length)]
      : 0;
  }

  recentSlotUsed.push(selectedIndex);
  const keepLimit = Math.max(1, options.length - 1);
  if (recentSlotUsed.length > keepLimit) {
    recentSlotUsed.splice(0, recentSlotUsed.length - keepLimit);
  }
  RECENT_SLOTS.set(slotName, recentSlotUsed);

  return options[selectedIndex];
}

// -----------------------------------------------------------------------------
// 6. BANCOS AMPLIOS Y PROFUNDOS DE RESPUESTAS (6+ VARIANTES POR CATEGORÍA)
// -----------------------------------------------------------------------------
const RESPONSE_BANKS = {
  // 6.1 VIOLENCIA SEXUAL GRAVE / DAÑO FÍSICO / OBJETOS / EXTERNA (SIN PREGUNTAS INTERROGATORIAS)
  sexual_violence_physical_damage: {
    openings: [
      "Lo que me acabas de contar es sumamente grave y doloroso. Quiero que escuches esto con total claridad: nada de lo que pasó es tu culpa. Ninguna persona tiene derecho a lastimar tu cuerpo ni a agredirte de esa manera.",
      "Siento en el alma que hayas sufrido una agresión tan cruel y grave. Te creo por completo, no estás exagerando y la única persona culpable es quien te hizo ese daño.",
      "Gracias por tener la fuerza de decirlo. Lo que describes es una agresión física y sexual muy seria; tú no provocaste esto ni tienes por qué cargar con culpa o vergüenza.",
      "Te escucho con profundo respeto y cuidado. Nadie tiene derecho a introducir nada en tu cuerpo ni a herirte sexualmente; lo ocurrido es responsabilidad exclusiva del agresor.",
      "Lamento muchísimo el dolor y el miedo que estás atravesando tras esta agresión. Mereces protección inmediata, cuidado médico y trato digno sin que nadie te juzgue.",
      "Quiero que sepas que tu integridad importa muchísimo y que no estás solo frente a algo tan duro. Lo que te hicieron es una vulneración grave y nunca es culpa de quien la sufre."
    ],
    medicalUrgent: [
      "Como hubo daño físico o agresión sexual reciente, tu salud es lo más urgente ahora mismo: acude cuanto antes a la emergencia de un hospital o centro de salud (en Perú, cualquier establecimiento del MINSA atiende estas urgencias gratis y con reserva) para que personal médico revise y cuide cualquier lesión.",
      "Por favor prioriza tu cuerpo en este instante: ante heridas, dolor o agresión física en una zona íntima, necesitas valoración médica inmediata en un centro de salud u hospital. Nunca intentes curarte por tu cuenta ni te quedes cerca de quien te agredió.",
      "Es fundamental que un médico te revise hoy mismo para cuidar tu salud física, aliviar el dolor y prevenir complicaciones. Si esto ocurrió fuera del colegio o en la calle, aléjate de inmediato hacia un lugar seguro con gente o una institución y pide atención médica de urgencia.",
      "Tu bienestar físico no puede esperar: busca un lugar seguro lejos del agresor y acude con un adulto protector a emergencias médicas. El personal sanitario está capacitado para atenderte con confidencialidad y cuidado.",
      "Ante una agresión física de esta gravedad, lo primero es poner tu cuerpo a salvo y recibir atención médica inmediata. Si no puedes desplazarte solo, pide ayuda en voz alta a un adulto de confianza o llama al SAMU (106) / Bomberos (116).",
      "No tienes que soportar el dolor en silencio: dirígete hoy mismo al centro de salud u hospital más cercano acompañado de un adulto seguro para recibir atención médica urgente y protección."
    ],
    adultSupportNoDetails: [
      "Acércate ahora mismo a un adulto de tu entera confianza que no esté involucrado en lo ocurrido —tu mamá, papá, un familiar protector, tu tutor o personal de salud—. Aquí en el chat no necesitas escribir detalles íntimos, y tampoco tienes que dar explicaciones largas si te cuesta hablar; puedes mostrarle esta frase: «Me agredieron y me lastimaron gravemente; no es mi culpa y necesito que me lleves al médico y me protejas ahora mismo».",
      "Recuerda que soy un asistente virtual y no reemplazo el cuidado de un médico ni de un adulto protector en la vida real. Busca hoy mismo a una persona adulta segura y dile o escríbele en un papel: «Sufrí una agresión muy grave, tengo dolor y necesito atención médica y protección urgente».",
      "Si el agresor es alguien de fuera del colegio o de tu entorno cercano, no te quedes a solas ni guardes el secreto que te pidieron. Pide apoyo inmediato a tu familia, a un docente de confianza o al personal del centro de salud diciendo simplemente: «Alguien me lastimó sexualmente y necesito ayuda urgente».",
      "Tu privacidad y tu calma emocional son prioridad: no hace falta que relates detalles físicos aquí para recibir ayuda. Basta con que busques a un adulto seguro hoy y le digas: «Me pasó algo muy grave que me hizo daño físico; por favor acompáñame al hospital y protégeme».",
      "No tienes que enfrentar esto por tu cuenta ni sentir presión antes de estar a salvo y atendido médicamente. Entrega este mensaje a un familiar seguro, orientador escolar o médico: «Fui víctima de una agresión grave y necesito cuidado médico y resguardo inmediato».",
      "Romper el silencio con un adulto protector es el paso más importante para cuidarte. Si te cuesta decirlo en voz alta, muéstrale tu pantalla o dile: «Me lastimaron sin mi consentimiento, necesito ir a un centro de salud y estar protegido»."
    ]
  },

  // 6.2 ABUSO SEXUAL GENERAL / TOCAMIENTOS / GROOMING (SIN PREGUNTAS INTERROGATORIAS)
  sexual_violence_protocol: {
    openings: [
      "Lo que me cuentas es muy serio y agradezco tu valentía al expresarlo. Quiero que tengas absoluta certeza de que nada de lo ocurrido es tu culpa: nadie tiene permiso para tocar tu cuerpo ni presionarte sexualmente.",
      "Te escucho con total respeto y sin juzgarte. Cualquier tocamiento sin consentimiento, insinuación o presión sexual es una agresión y la responsabilidad es únicamente de quien la comete.",
      "Siento mucho que estés pasando por una situación tan incómoda y grave. No estás exagerando ni hiciste nada para provocarlo; tienes derecho a estar seguro y protegido.",
      "Gracias por confiar y no quedarte callado. Tu cuerpo y tu intimidad merecen respeto absoluto, sin importar si la persona es conocida, del colegio, de tu casa o de fuera.",
      "Lo que relatas vulnera tus derechos y tu integridad. No tienes por qué cargar con miedo o vergüenza: mereces el respaldo inmediato de adultos protectores.",
      "Quiero que sepas que te creo y tomo muy en serio lo que dices. Nadie tiene autoridad ni excusa para cruzar tus límites."
    ],
    actions: [
      "Aléjate de cualquier lugar donde puedas quedar a solas con esa persona y busca hoy mismo a un adulto de tu confianza (tu mamá, papá, familiar cercano, tutor o psicólogo escolar). No necesitas dar detalles íntimos aquí ni presionar una denuncia antes de estar protegido; puedes decirle a ese adulto: «Alguien cruzó mis límites sin mi consentimiento y necesito que me escuches y me protejas».",
      "Si te están presionando por internet o en persona para enviar fotos o guardar silencio, corta todo contacto, no envíes nada y cuéntaselo enseguida a un adulto seguro. Puedes iniciar la conversación diciendo: «Necesito contarte algo delicado que me está pasando; por favor ayúdame a estar a salvo».",
      "Recuerda que soy un sistema de orientación y necesitas el respaldo de personas reales que te cuiden. Acude hoy a un familiar protector, docente de confianza o centro de salud; si te cuesta hablar, escríbelo en una nota corta para pedir acompañamiento.",
      "Si la persona involucrada pertenece a tu entorno familiar o escolar, busca a otro adulto seguro fuera de ese vínculo (otro familiar, orientador, médico o línea de protección) para que activen tu resguardo de inmediato.",
      "No tienes que enfrentar a quien te agredió ni resolverlo en soledad. Busca hoy la compañía de un adulto de confianza y permítele acompañarte a recibir orientación profesional y protección.",
      "Tu seguridad emocional y física va primero: aléjate del agresor, conserva mensajes si ocurrieron por redes sin reenviarlos a compañeros y apóyate hoy mismo en un adulto seguro."
    ]
  },

  // 6.3 CRISIS DE SUICIDIO Y AUTOLESIÓN ("Me voy a matar", "No quiero vivir", etc.)
  self_harm_crisis: {
    openings: [
      "Siento muchísimo el dolor tan profundo que estás cargando en este momento. Quiero que sepas que tu vida vale muchísimo, que lo que sientes importa de verdad y que no tienes que atravesar este momento oscuro a solas.",
      "Gracias por detenerte a escribir lo que sientes en lugar de guardártelo en silencio. Sé que ahora mismo todo puede parecer demasiado pesado, pero este dolor sí puede recibir alivio y apoyo real.",
      "Te leo con mucho cariño, calma y respeto. Estar tan agotado por dentro duele muchísimo, pero tu existencia tiene valor y mereces estar a salvo y acompañado hoy mismo.",
      "Lamento de corazón que estés pasando por un momento tan difícil. Aunque hoy sientas que no ves salida, no estás solo y hay personas preparadas para sostenerte y ayudarte a salir adelante.",
      "Qué importante que hayas puesto en palabras cuánto te duele todo ahora. No eres una carga para nadie y mereces recibir cuidado, escucha y protección en este instante.",
      "Escucho cuánto estás sufriendo en este momento. Por favor quédate aquí y date la oportunidad de recibir ayuda humana hoy mismo; tu bienestar es lo más importante."
    ],
    actions: [
      "Como soy un asistente de inteligencia artificial, no puedo sustituir el acompañamiento de una persona real ni protegerte físicamente. Por favor, aléjate de cualquier objeto con el que puedas lastimarte, sal a un espacio donde haya otras personas y busca ahora mismo a un adulto de confianza (tu mamá, papá, familiar, profesor o tutor).",
      "En este instante lo único importante es mantenerte a salvo: no te quedes encerrado ni a solas. Acércate hoy mismo a una persona adulta segura de tu entorno y dile con sencillez: «Me siento muy mal, estoy pensando en hacerme daño y necesito que te quedes conmigo».",
      "Si te cuesta decirlo en voz alta frente a tu familia o un profesor, muéstrales este mensaje en tu pantalla o escríbelo en un papel. Pedir ayuda cuando el dolor nos supera es un acto de enorme valentía y el primer paso para empezar a sentirte mejor.",
      "Por favor prioriza tu vida hoy: busca compañía adulta inmediata y permíteles ayudarte a contactar a un profesional de salud mental. Las cosas pueden mejorar con el acompañamiento adecuado, y no tienes que cargar todo este peso solo."
    ],
    hopeClosing: [
      "Hablar con alguien de confianza hoy puede aliviar mucho de lo que llevas dentro. Hay esperanza y hay personas que quieren escucharte y cuidarte.",
      "No tienes que tener todas las respuestas hoy; solo dar el paso de acercarte a un adulto seguro o llamar a una línea de apoyo. Tu vida importa y merece ser cuidada.",
      "Este momento tan difícil no define todo tu futuro. Permítete recibir el apoyo de personas reales hoy mismo; vale la pena pedir ayuda."
    ]
  },

  // 6.4 DESAMOR, RUPTURA Y EXTRAÑAR A UN EX ("extraño a mi ex", "me rompieron el corazón")
  heartbreak_breakup: {
    openings: [
      "Entiendo perfectamente lo mucho que duele extrañar a alguien que fue importante para ti. Terminar una relación o sentir esa ausencia deja un vacío real en el pecho, y es completamente normal que te sientas triste o nostálgico.",
      "Gracias por compartir cómo te sientes. Extrañar a tu ex no significa que seas débil; significa que tuviste sentimientos sinceros y que tu corazón todavía está procesando el cambio.",
      "Te escucho con mucha comprensión. Las rupturas amorosas y el desamor pueden sentirse muy intensos, especialmente cuando los recuerdos aparecen todos los días.",
      "Lamento que estés pasando por este momento de tristeza y nostalgia. Es muy válido que te duela y que necesites tiempo para sanar a tu propio ritmo.",
      "Sé que cuando extrañas a alguien cuesta concentrarse en el estudio o en el día a día. No tienes que fingir que no te importa ni presionarte para olvidarlo de un día para otro.",
      "Qué bueno que puedas expresar lo que sientes aquí. El duelo por una relación terminada necesita paciencia, cariño hacia ti mismo y espacio para desahogarte."
    ],
    validations: [
      "Sanar un corazón roto no ocurre en línea recta: habrá días en los que te sientas más tranquilo y otros en los que vuelvas a extrañar a esa persona, y ambos momentos son parte normal del proceso.",
      "Tu valor como persona no depende de que esa relación haya continuado ni de lo que otra persona decida; sigues siendo alguien valioso y digno de cariño sano.",
      "Sentir nostalgia por los buenos momentos no significa necesariamente que debas volver a una situación que te hacía daño o que ya terminó.",
      "Darte permiso de sentir tristeza sin juzgarte te ayuda a soltar poco a poco el peso emocional.",
      "Es normal idealizar los recuerdos cuando extrañamos a alguien, pero también es importante recordar cómo te sentías realmente y cuidar tu paz mental.",
      "No tienes que atravesar esta tristeza en silencio; compartir cómo te sientes con alguien que te aprecia hace que el dolor sea mucho más llevadero."
    ],
    actions: [
      "Para cuidar tu bienestar estos días, intenta evitar revisar constantemente sus redes sociales, fotos antiguas o chats, porque eso reabre la herida cada vez que lo haces. Enfócate en rutinas que te hagan bien: escuchar música que te calme, hacer deporte, dibujar, salir a caminar o conversar con un amigo o familiar de confianza.",
      "Si sientes ganas de escribirle por impulso en un momento de tristeza, prueba escribir primero todo lo que sientes en un cuaderno o nota privada para desahogarte sin presionarte. Apóyate en tus amigos cercanos, tu familia o el psicólogo de tu colegio si notas que la tristeza afecta tu sueño o tus estudios.",
      "Dedica tiempo a actividades que te conecten contigo mismo y con personas que te quieren bien. Hablar con un familiar o amigo sobre cómo te sientes te ayudará a sentirte acompañado mientras pasa esta etapa.",
      "Date un respiro de las redes sociales por unos días y prioriza tu descanso y tus metas personales. Poco a poco, los recuerdos dejarán de doler tanto y volverás a sentir tranquilidad."
    ],
    questions: [
      "¿Hace cuánto tiempo terminaron o qué es lo que más te cuesta manejar en estos días?",
      "¿Tienes algún amigo cercano o familiar con quien puedas conversar y distraerte un rato hoy?",
      "¿Te gustaría que hablemos sobre cómo manejar esos momentos del día en los que más te gana la nostalgia?"
    ]
  },

  // 6.5 CASO MIXTO: PROFESOR DESAPRUEBA INJUSTAMENTE + COMPAÑEROS MOLESTAN
  mixed_academic_peer_bullying: {
    openings: [
      "Siento mucho que estés enfrentando dos situaciones tan pesadas al mismo tiempo: sentir injusticia con tus notas en un curso y además tener que soportar que tus compañeros se burlen o te molesten.",
      "Comprendo perfectamente tu frustración. Es muy desgastante sentir que un profesor te desaprobó injustamente y que encima tus compañeros aprovechen eso para hacerte bullying.",
      "Lamento mucho que tengas que lidiar con ambas cosas a la vez. Ir a estudiar sintiendo presión por un docente y burlas de tu salón afecta mucho la tranquilidad."
    ],
    validations: [
      "Ambas conductas están mal: el deber de un docente es evaluar con transparencia y ayudarte a mejorar, nunca humillarte ni desaprobarte por capricho; y tus compañeros no tienen ningún derecho a burlarse de ti por tus calificaciones.",
      "Tus notas jamás definen tu inteligencia ni tu valor como persona, y nadie tiene permiso para usar un curso desaprobado como excusa para molestarte.",
      "Como estudiante tienes pleno derecho a una evaluación justa y a estudiar en un aula libre de burlas e intimidación."
    ],
    actions: [
      "Cuéntaselo hoy mismo a tu mamá, papá o apoderado con calma y detalles. Ellos pueden solicitar una cita en Dirección o Coordinación Académica para pedir la revisión transparente de tus evaluaciones con otra autoridad y, en la misma reunión, exigir que Convivencia Escolar frene las burlas de tus compañeros.",
      "Guarda tus exámenes, cuadernos o tareas calificadas como respaldo y no te enfrentes solo ni con el profesor ni con el grupo del salón. Pide a tu familia que intervenga formalmente ante el tutor, el psicólogo escolar y el director para proteger tanto tu derecho académico como tu convivencia."
    ],
    questions: [
      "¿Ya pudiste contarle a tus papás lo que está pasando con ese profesor y con tus compañeros?",
      "¿El profesor hace comentarios sobre tus notas delante del salón cuando te entrega los exámenes?"
    ]
  },

  // 6.6 VIOLENCIA EXTERNA / FUERA DEL COLEGIO / EN LA CALLE
  external_street_violence: {
    openings: [
      "Siento mucho que hayas pasado por una situación de violencia o riesgo fuera del colegio; lo que ocurre en la calle o camino a casa también es muy serio.",
      "Gracias por contarme lo que sucedió afuera. Tu seguridad al salir de clases o al moverte por la calle es fundamental y no debes minimizarlo.",
      "Comprendo el susto y la preocupación que sientes cuando el peligro o las agresiones ocurren fuera de la escuela."
    ],
    validations: [
      "Nadie tiene derecho a agredirte, perseguirte, quitarte tus cosas ni intimidarte en la vía pública ni fuera del colegio.",
      "Cuando una agresión ocurre afuera, buscar protección adulta inmediata y cambiar rutinas para estar acompañado es la decisión más inteligente.",
      "Aunque suceda fuera del horario escolar, si están involucrados estudiantes o afecta tu camino al colegio, tu familia y la institución educativa deben saberlo para protegerte."
    ],
    actions: [
      "Si estás en la calle o fuera del colegio en este momento y sientes riesgo, entra de inmediato a un lugar seguro con gente (una tienda, farmacia, posta, estación o comisaría), llama a tus padres para que vayan por ti y comunícate con la Policía al 105 si es urgente.",
      "Cuéntales hoy mismo a tus padres o apoderados exactamente dónde ocurrió, a qué hora y quiénes estuvieron involucrados, para que coordinen acompañarte a la entrada y salida y reportar el caso si corresponde."
    ],
    questions: [
      "¿En este momento ya estás en un lugar seguro dentro de tu casa o del colegio?",
      "¿Las personas que te agredieron o intimidaron afuera son desconocidos o estudiantes de algún colegio?"
    ]
  },

  // 6.7 PELIGRO INMEDIATO
  immediate_danger: {
    openings: [
      "Tu seguridad física en este momento es la prioridad absoluta. Si sientes que no estás a salvo ahora mismo, actúa primero para protegerte.",
      "Te leo y lo más urgente ahora es que te pongas a salvo. Nadie tiene derecho a golpearte, encerrarte ni amenazarte.",
      "Esta es una situación de urgencia y tu integridad física va primero que cualquier otra cosa. No enfrentes solo a quien te amenaza."
    ],
    actions: [
      "Aléjate de inmediato hacia un lugar iluminado o donde haya otras personas (la dirección del colegio, la casa de un familiar o vecino seguro, una tienda o una comisaría) y pide ayuda en voz alta a un adulto de confianza.",
      "No te quedes encerrado ni a solas: busca enseguida a un adulto protector cercano —un docente, director, familiar seguro, sereno o policía— y dile claramente: «No me siento a salvo, estoy en peligro y necesito protección ahora»."
    ],
    questions: [
      "¿Lograste moverte hacia un lugar donde haya otras personas o un adulto de confianza?",
      "¿Estás en tu casa, en el colegio o en la calle en este momento?"
    ]
  },

  // 6.8 VIOLENCIA FAMILIAR
  family_violence: {
    openings: [
      "Siento mucho que estés viviendo agresiones, gritos o miedo dentro de tu propia casa. Tu hogar debería ser un espacio de cuidado y respeto.",
      "Gracias por animarte a contar algo tan difícil; lo que ocurre en tu familia importa y merece atención y protección.",
      "Lamento profundamente que personas adultas de tu hogar te estén tratando de esa manera; no tienes que soportarlo en silencio."
    ],
    validations: [
      "Ningún golpe, amenaza ni humillación está justificado como forma de crianza o castigo. Tú no tienes la culpa.",
      "Que sean tus padres o familiares no les da derecho a lastimarte física ni emocionalmente; pedir ayuda externa no es traicionar a tu familia, es proteger tu integridad."
    ],
    actions: [
      "Busca apoyo en un adulto seguro fuera de ese conflicto: habla hoy mismo con tu tutora, el psicólogo del colegio, el director o un familiar externo de confianza para que activen tu protección.",
      "Si tienes miedo de regresar a casa hoy porque pueden lastimarte, avísale antes de la salida a tu tutor o al área de Convivencia Escolar y comunícate con la Línea 100 o la DEMUNA de tu distrito."
    ],
    questions: [
      "¿En este momento estás en un lugar seguro donde no puedan lastimarte?",
      "¿Hay algún profesor, tutor o familiar externo con quien puedas hablar hoy mismo?"
    ]
  },

  // 6.9 PROBLEMAS CON PROFESORES / AUTORIDADES
  authority_problem: {
    openings: [
      "Gracias por confiarme esta situación; sé que cuesta mucho hablar cuando quien te intimida o trata mal es un profesor o autoridad del colegio.",
      "Lamento mucho que un docente o adulto escolar te esté haciendo sentir humillado o con miedo.",
      "Te escucho y tomo muy en serio lo que cuentas. En el colegio todos los adultos tienen el deber de tratarte con respeto."
    ],
    validations: [
      "La autoridad de un profesor jamás le da permiso para gritarte, humillarte, ridiculizarte ni amenazarte frente a los demás.",
      "No tienes que quedarte callado por miedo a represalias; las normas educativas protegen a los estudiantes frente a cualquier maltrato del personal escolar."
    ],
    actions: [
      "Cuéntaselo hoy mismo a tu mamá, papá o apoderado detallando qué pasó, qué dijo el docente y quiénes lo presenciaron, para que soliciten intervención formal en Dirección.",
      "Evita quedarte a solas con ese adulto para reclamarle por tu cuenta; acude acompañado de tu familia o habla con el coordinador de Tutoría o el psicólogo escolar."
    ],
    questions: [
      "¿Ya pudiste comentarle a tu familia lo que está haciendo este docente?",
      "¿Hay otro profesor o tutor en tu colegio con quien sí te sientas seguro para hablar?"
    ]
  },

  // 6.10 BULLYING Y ACOSO ESCOLAR GENERAL
  bullying_general: {
    openings: [
      "Siento mucho que estés pasando por esta situación de acoso y molestia constante en tu colegio.",
      "Gracias por confiar en mí; es muy desgastante y doloroso que alguien no deje de fastidiarte.",
      "Te escucho con atención. Nadie tiene por qué ir a estudiar sintiendo que sus compañeros lo tratan mal o lo hostigan.",
      "No tienes que acostumbrarte a que te hagan sentir mal; vamos a ver pasos seguros para que esto se detenga."
    ],
    validations: [
      "Nada de lo que haces o eres justifica que otra persona decida molestarte; la responsabilidad es de quien agrede, nunca tuya.",
      "Aguantar en silencio no hace que el bullying desaparezca; pedir ayuda a los adultos es un acto de valentía y cuidado propio.",
      "Mereces respeto y tranquilidad todos los días en tu salón, en el recreo y a la salida."
    ],
    actions: [
      "Habla hoy mismo con un adulto de confianza —tu mamá, papá, tutor o psicólogo escolar— y cuéntale quién te molesta, qué hace exactamente y desde cuándo ocurre.",
      "Evita quedarte a solas en zonas apartadas, mantente cerca de compañeros que te traten bien o de docentes, y pide que el colegio registre el caso en Convivencia Escolar."
    ],
    questions: [
      "¿Qué tipo de cosas hacen exactamente para molestarte (burlas, quitarte cosas, empujones o mensajes)?",
      "¿Desde hace cuánto tiempo viene ocurriendo esto y en qué momentos del día pasa más?"
    ]
  },

  // 6.11 VIOLENCIA FÍSICA ESCOLAR
  physical_violence: {
    openings: [
      "Siento mucho que te hayan golpeado o lastimado; ninguna agresión física debe pasarse por alto.",
      "Lo que me cuentas es serio: cuando hay golpes o empujones, tu protección física tiene que ser inmediata."
    ],
    validations: [
      "La violencia física nunca es una broma ni un juego, y tú no tienes la culpa de que alguien haya decidido agredirte.",
      "Pedir ayuda adulta no es ser cobarde; responder a golpes suele ponerte en mayor peligro."
    ],
    actions: [
      "Si tienes dolor o alguna lesión, avisa de inmediato a un docente, auxiliar o a tu familia para que te revisen en el tópico o centro de salud, y reporta la agresión en Tutoría y Dirección hoy mismo.",
      "No te quedes a solas en baños, escaleras o a la salida; pide a tus padres y tutor que activen medidas de resguardo inmediato."
    ],
    questions: [
      "¿Tienes alguna herida o dolor físico en este momento que necesite revisión?",
      "¿Ya le avisaste a algún profesor o a tus padres sobre esta agresión?"
    ]
  },

  // 6.12 AMENAZAS E INTIMIDACIÓN
  threats_intimidation: {
    openings: [
      "Comprendo que sientas miedo; las amenazas y la intimidación deben tomarse con total seriedad desde el primer momento.",
      "Siento mucho que te estén intimidando o haciendo sentir inseguro en el colegio o a la salida."
    ],
    validations: [
      "Las amenazas buscan asustarte para que guardes silencio, pero contarlas a un adulto seguro les quita ese poder.",
      "No tienes por qué entregar tus cosas ni caminar con temor."
    ],
    actions: [
      "Si te amenazan con esperarte a la salida, no salgas solo hoy: avisa antes a tu tutor o director y llama a un familiar para que te recoja.",
      "Guarda cualquier mensaje amenazante sin borrarlo y muéstraselo hoy mismo a tus padres y al área de Convivencia Escolar."
    ],
    questions: [
      "¿La amenaza es para hoy a la salida o ocurre durante los recreos?",
      "¿Hay algún familiar que pueda acompañarte o recogerte hoy?"
    ]
  },

  // 6.13 CIBERACOSO
  cyberbullying: {
    openings: [
      "Lamento mucho lo que estás viviendo en redes o por mensajes; el ciberacoso afecta tanto como el acoso en persona.",
      "Gracias por contármelo. Que ocurra por internet no lo hace menos grave ni menos real."
    ],
    validations: [
      "Nadie tiene derecho a publicar fotos tuyas sin permiso, crear cuentas falsas ni insultarte por chat.",
      "No tienes obligación de responder provocaciones ni ceder ante chantajes digitales."
    ],
    actions: [
      "No respondas en el chat. Toma capturas de pantalla donde se vea el usuario y lo publicado, bloquea y reporta la cuenta con ayuda de un adulto, y muéstraselo a tus padres y tutor.",
      "Pon tus perfiles en privado y evita reenviar las imágenes a otros compañeros para cortar su difusión."
    ],
    questions: [
      "¿Quienes hacen esto son compañeros de tu colegio o es una cuenta desconocida?",
      "¿Ya pudiste tomar capturas de pantalla para mostrárselas a un adulto?"
    ]
  },

  // 6.14 DISCRIMINACIÓN
  discrimination: {
    openings: [
      "Siento mucho que estés recibiendo tratos discriminatorios; nadie merece ser rechazado ni burlado por quién es.",
      "Gracias por compartirlo. La discriminación habla de los prejuicios de quienes la ejercen, nunca de tu valor."
    ],
    validations: [
      "Tu origen, piel, acento, capacidades o identidad merecen respeto absoluto, y la discriminación está prohibida por ley en los colegios.",
      "No tienes que esconder quién eres para encajar con personas intolerantes."
    ],
    actions: [
      "Habla con tu tutor, el psicólogo escolar y tu familia para que intervengan formalmente frente a estas conductas discriminatorias en el aula.",
      "Acércate a compañeros y espacios donde se practique el respeto mutuo."
    ],
    questions: [
      "¿Estos comentarios ocurren dentro del salón de clases o en los recreos?",
      "¿Algún profesor lo ha presenciado o aún no lo saben en tutoría?"
    ]
  },

  // 6.15 RUMORES Y CHISMES
  rumors_gossip: {
    openings: [
      "Entiendo lo frustrante y doloroso que es saber que están inventando rumores o mentiras sobre ti.",
      "Siento mucho que difundan chismes para dañarte o poner a otros en tu contra."
    ],
    validations: [
      "Que varias personas repitan una mentira jamás la convierte en verdad ni cambia quién eres realmente.",
      "No necesitas pelear con todo el salón para defender tu dignidad."
    ],
    actions: [
      "Habla en privado con tu tutor o psicólogo escolar sobre qué rumor están difundiendo para que intervengan en el salón, y aclara la verdad con serenidad solo con las personas que realmente te importan.",
      "Si el rumor circula por chats, guarda capturas y muéstraselas a tus padres y tutor."
    ],
    questions: [
      "¿El rumor circula solo en el salón o también en grupos de WhatsApp?",
      "¿Tienes algún amigo cercano que sepa la verdad y te apoye?"
    ]
  },

  // 6.16 EXCLUSIÓN SOCIAL
  social_exclusion: {
    openings: [
      "Siento mucho que te estén dejando de lado; que te excluyan de los grupos o te hagan la ley del hielo duele de verdad.",
      "Gracias por confiarme cómo te tratan en tu salón; sentirte aislado hace que el colegio se vuelva muy pesado."
    ],
    validations: [
      "Que un grupo te excluya no significa que tengas un defecto ni que valgas menos que ellos.",
      "Los docentes tienen el deber de organizar el aula para que ningún estudiante quede marginado."
    ],
    actions: [
      "Pídele en privado a tu profesor o tutor que arme los grupos de trabajo de forma aleatoria para evitar exclusiones, y busca actividades o talleres donde puedas conocer compañeros con tus mismos intereses.",
      "Coméntale a tu tutor y a tu familia cómo te sientes para que trabajen la integración del aula sin exponerte."
    ],
    questions: [
      "¿Esto pasa sobre todo al formar grupos en clase o también durante los recreos?",
      "¿Hay algún compañero tranquilo con quien sí hayas conversado bien alguna vez?"
    ]
  },

  // 6.17 APODOS E INSULTOS
  nicknames_humiliation: {
    openings: [
      "Siento mucho que te estén poniendo apodos ofensivos o burlándose de ti; escuchar eso todos los días cansa y hiere.",
      "Gracias por contarme lo que te dicen; humillar a alguien o ponerle sobrenombres no es ningún chiste."
    ],
    validations: [
      "Una broma solo es broma cuando todos se divierten; si te incomoda o te lastima, es agresión verbal.",
      "Tienes todo el derecho de exigir que te llamen únicamente por tu nombre."
    ],
    actions: [
      "Pon un límite breve y firme sin gritar («Tengo nombre, no me llames así»), aléjate sin discutir e informa hoy mismo a tu tutor y a tus padres para que frenen las burlas.",
      "No respondas con otros insultos para que no parezca una pelea mutua; deja que los adultos intervengan."
    ],
    questions: [
      "¿Ocurre delante de algún profesor o esperan a que no haya adultos cerca?",
      "¿Ya le comentaste a tu tutor o a tus padres cómo te están llamando?"
    ]
  },

  // 6.18 SOLEDAD Y TRISTEZA
  loneliness_emotional: {
    openings: [
      "Gracias por abrir tu corazón y contarme cómo te sientes; aquí sí te escucho y sí me importa lo que estás pasando.",
      "Siento mucho que te sientas tan solo o triste en este momento; llevar ese peso por dentro cansa muchísimo."
    ],
    validations: [
      "Sentirte solo hoy no significa que vaya a ser así siempre ni que haya algo malo en ti.",
      "Sentir vergüenza de pedir ayuda es muy común, pero necesitar que alguien te escuche no te hace débil."
    ],
    actions: [
      "Si te cuesta hablar cara a cara, escribe lo que sientes en una carta o mensaje y entrégaselo a un adulto de confianza (mamá, papá, familiar cercano o el psicólogo del colegio).",
      "También puedes llamar gratis a la Línea 113 (opción 5) en Perú para conversar con un especialista en psicología que te escuche con paciencia."
    ],
    questions: [
      "¿Pasó algo en particular en el colegio o en casa que te haya hecho sentir así?",
      "¿Te resultaría más fácil escribirle una nota a un adulto de confianza en vez de decirlo en voz alta?"
    ]
  },

  // 6.19 CONFLICTOS ENTRE AMIGOS
  peer_conflict: {
    openings: [
      "Entiendo que estés preocupado; los problemas o peleas con un amigo cercano siempre duelen e incomodan.",
      "Gracias por contarlo; vamos a pensar con calma cómo manejar este desacuerdo cuidando tu bienestar."
    ],
    validations: [
      "En toda amistad sana debe haber respeto mutuo: nadie tiene derecho a insultarte ni presionarte para hacer algo que no quieres.",
      "Tienes derecho a expresar cómo te sentiste sin aceptar malos tratos."
    ],
    actions: [
      "Espera a que ambos estén tranquilos y hablen en privado sin terceros ni indirectas en redes sociales, expresando cómo te sentiste.",
      "Si la otra persona responde con agresividad o presión de grupo, toma distancia y pide la mediación de tu tutor."
    ],
    questions: [
      "¿Sientes que fue un malentendido puntual o esa persona suele tratarte mal con frecuencia?",
      "¿Crees que puedas hablar con calma a solas con tu amigo o prefieres apoyo de un tutor?"
    ]
  },

  // 6.20 APOYAR A UN AMIGO / TESTIGO
  helping_friend: {
    openings: [
      "Habla muy bien de ti que quieras apoyar a tu amigo o compañero y no quedarte indiferente.",
      "Qué valioso tu gesto: para alguien que sufre acoso o tristeza, contar con un amigo cambia mucho las cosas."
    ],
    validations: [
      "Decirle «Te creo, no estás solo y no es tu culpa» ya es un apoyo enorme.",
      "No tienes que resolver un problema grave tú solo ni enfrentarte a los agresores; buscar ayuda adulta es proteger a tu amigo."
    ],
    actions: [
      "Escúchale sin juzgar, acompáñale en recreos o salidas y ofrécele ir juntos a hablar con el tutor o el psicólogo del colegio.",
      "Si corre peligro físico, sufre abuso o habla de hacerse daño, avisa de inmediato a un adulto responsable hoy mismo."
    ],
    questions: [
      "¿Sabes si tu amigo corre peligro físico inmediato en el colegio o en su casa?",
      "¿Crees que aceptaría que lo acompañes hoy a hablar con el tutor?"
    ]
  },

  // 6.21 CÓMO PEDIR AYUDA
  how_to_ask_help: {
    openings: [
      "Pedir ayuda a un adulto de confianza es el paso más valiente e importante que puedes dar.",
      "Vamos a hacerlo sencillo para que no sientas que tienes que dar un discurso perfecto."
    ],
    validations: [
      "Un adulto de confianza es alguien que te escucha con respeto y no te culpa por lo que te pasa.",
      "Si la primera persona adulta no te presta atención, busca a otra hasta que te escuchen."
    ],
    actions: [
      "Elige un momento tranquilo y dile o escríbele: «Necesito contarte algo importante que me está pasando y necesito tu apoyo para estar bien».",
      "Cuenta qué ocurre, quién lo hace y dónde pasa (en el colegio, en casa, en la calle o en redes)."
    ],
    questions: [
      "De los adultos que conoces en tu familia o colegio, ¿con quién sientes un poco más de confianza?",
      "¿Prefieres hablar en persona o enviarle un mensaje corto primero?"
    ]
  },

  // 6.22 INFORMACIÓN EDUCATIVA
  educational_info: {
    explanations: [
      "El bullying o acoso escolar es una agresión intencional y repetida entre estudiantes donde existe un desequilibrio de poder (por fuerza, grupo o intimidación). Puede ser verbal (insultos, apodos), social (exclusión, rumores), físico (golpes, empujones), psicológico (amenazas) o digital (ciberacoso).",
      "La diferencia entre una broma y el bullying es clara: en una broma sana todos se divierten; cuando una persona se siente humillada o con miedo y la conducta se repite, ya es acoso y requiere intervención adulta."
    ],
    guidance: [
      "Para frenar el bullying nunca se recomienda responder a golpes ni callar en silencio; lo más seguro es contarlo a un adulto de confianza, guardar evidencia si es digital y activar los protocolos del colegio."
    ],
    questions: [
      "¿Preguntas para informarte o porque tú o alguien cercano está viviendo una situación así?"
    ]
  },

  // 6.23 ORIENTACIÓN GENERAL
  general_orientation: {
    openings: [
      "Gracias por escribirle a Lumy. Estoy aquí para escucharte con respeto, calma y sin juzgarte.",
      "Te leo con atención. Este es un espacio seguro pensado para acompañarte y orientarte paso a paso.",
      "Aquí estoy para apoyarte. Puedes contarme con palabras sencillas cualquier situación que te preocupe o te haga sentir mal.",
      "Me interesa entender bien lo que estás viviendo para darte una orientación útil y cercana."
    ],
    validations: [
      "Cualquier situación que te quite tranquilidad en el colegio, en casa, en tu vida personal o en internet merece ser escuchada con seriedad.",
      "No necesitas compartir datos personales ni apellidos; tu privacidad está cuidada aquí.",
      "No tienes que resolver un problema difícil todo de una sola vez; podemos ordenar las ideas poco a poco."
    ],
    actions: [
      "Puedo orientarte sobre bullying, apodos o exclusión, problemas con docentes, violencia fuera del colegio, situaciones difíciles en casa, desamor o momentos de tristeza.",
      "Cuéntame un poco más sobre lo que ocurrió recientemente y cómo te está haciendo sentir para darte pasos concretos."
    ],
    questions: [
      "¿Me cuentas un poquito más sobre qué es lo que más te preocupa en este momento?",
      "¿Esto que me cuentas está pasando en tu colegio, en tu casa, en la calle o en lo personal?",
      "¿Te está pasando a ti directamente o buscas cómo apoyar a otra persona?"
    ]
  },

  // 6.24 SALUDOS, GRATITUD Y DESPEDIDA
  greetings: [
    "¡Hola! 💙 Soy Lumy, tu asistente de orientación y apoyo. Puedes contarme con tus propias palabras lo que te preocupa o cómo te sientes, sin necesidad de dar datos personales. ¿En qué te puedo acompañar hoy?",
    "¡Hola! Qué bueno que estés aquí. Soy Lumy y estoy disponible para escucharte con respeto sobre convivencia escolar, bullying, emociones, amistades o cualquier situación difícil. ¿De qué te gustaría hablar?",
    "¡Holi! 💙 Bienvenido a Lumy. Este es un espacio seguro y sin juicios para ti. Cuéntame con confianza qué tienes en mente hoy."
  ],
  gratitude: [
    "No tienes nada que agradecer. 💙 Me alegra mucho haberte escuchado y acompañado hoy en Lumy. Recuerda que vales muchísimo y que apoyarte en un adulto de confianza en la vida real siempre será tu mejor respaldo.",
    "Con mucho gusto, para eso está Lumy. 💙 Qué bueno que te hayas animado a expresar lo que sientes. No olvides que no tienes que llevar ninguna carga a solas y que puedes volver cuando lo necesites.",
    "Gracias a ti por la confianza de contarlo. 💙 Cuida mucho tu bienestar y apóyate en las personas que te quieren y protegen. ¡Mucho ánimo!"
  ],
  farewells: [
    "Cuídate mucho. 💙 Recuerda que en Lumy siempre tendrás un espacio seguro para orientarte, y que ante cualquier momento difícil puedes acudir a un adulto de confianza. ¡Hasta pronto!",
    "¡Hasta luego! 💙 Espero que todo mejore pronto. No olvides apoyarte en las personas adultas que te quieren y te cuidan."
  ]
};

// -----------------------------------------------------------------------------
// 7. COMPOSICIÓN MODULAR DE RESPUESTAS
// -----------------------------------------------------------------------------
export function respond(messages = []) {
  const ctx = analyzeContext(messages);
  const intent = classifyIntent(ctx);
  const assistantHistory = ctx.assistantMessages.slice(-10);

  const fingerprint = messages
    .slice(-8)
    .map(m => `${m.role}:${normalize(m.content)}`)
    .join("|");
  const seed = `${fingerprint}|turn:${ctx.turnCount}|seq:${++responseCounter}`;

  // CASO 1: VIOLENCIA SEXUAL GRAVE / DAÑO FÍSICO / EXTERNA (SIN PREGUNTAS INTERROGATORIAS)
  if (intent.category === "sexual_violence_physical_damage") {
    const bank = RESPONSE_BANKS.sexual_violence_physical_damage;
    return [
      pickVariant(bank.openings, seed, "sv-phys-open", assistantHistory),
      pickVariant(bank.medicalUrgent, seed, "sv-phys-med", assistantHistory),
      pickVariant(bank.adultSupportNoDetails, seed, "sv-phys-adult", assistantHistory),
      OFFICIAL_RESOURCES.sexualViolencePeru
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // CASO 2: ABUSO SEXUAL GENERAL / GROOMING (SIN PREGUNTAS INTERROGATORIAS)
  if (intent.category === "sexual_violence_protocol") {
    const bank = RESPONSE_BANKS.sexual_violence_protocol;
    return [
      pickVariant(bank.openings, seed, "sv-gen-open", assistantHistory),
      pickVariant(bank.actions, seed, "sv-gen-act", assistantHistory),
      OFFICIAL_RESOURCES.sexualViolencePeru
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // CASO 3: CRISIS DE SUICIDIO O AUTOLESIÓN ("Me voy a matar", etc.)
  if (intent.category === "self_harm_crisis") {
    const bank = RESPONSE_BANKS.self_harm_crisis;
    return [
      pickVariant(bank.openings, seed, "sh-open", assistantHistory),
      pickVariant(bank.actions, seed, "sh-act", assistantHistory),
      `${OFFICIAL_RESOURCES.mentalHealthPeru} ${OFFICIAL_RESOURCES.emergencyPeru}`,
      pickVariant(bank.hopeClosing, seed, "sh-hope", assistantHistory)
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // CASO 4: PELIGRO INMEDIATO
  if (intent.category === "immediate_danger") {
    const bank = RESPONSE_BANKS.immediate_danger;
    return [
      pickVariant(bank.openings, seed, "id-open", assistantHistory),
      pickVariant(bank.actions, seed, "id-act", assistantHistory),
      OFFICIAL_RESOURCES.emergencyPeru,
      pickVariant(bank.questions, seed, "id-q", assistantHistory)
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // CASO 5: SALUDOS, AGRADECIMIENTOS Y DESPEDIDAS
  if (intent.category === "greeting") {
    return pickVariant(RESPONSE_BANKS.greetings, seed, "greet", assistantHistory);
  }
  if (intent.category === "gratitude_closing") {
    return pickVariant(RESPONSE_BANKS.gratitude, seed, "thanks", assistantHistory);
  }
  if (intent.category === "farewell") {
    return pickVariant(RESPONSE_BANKS.farewells, seed, "bye", assistantHistory);
  }

  // CASO 6: CONSULTAS EDUCATIVAS
  if (intent.category === "educational_info") {
    const bank = RESPONSE_BANKS.educational_info;
    return [
      pickVariant(bank.explanations, seed, "edu-exp", assistantHistory),
      pickVariant(bank.guidance, seed, "edu-gui", assistantHistory),
      OFFICIAL_RESOURCES.schoolBullyingPeru,
      pickVariant(bank.questions, seed, "edu-q", assistantHistory)
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // CASO 7: RESTO DE CATEGORÍAS CONVERSACIONALES (EMPATÍA -> VALIDACIÓN -> ACCIÓN -> PREGUNTA)
  const bank = RESPONSE_BANKS[intent.category] || RESPONSE_BANKS.general_orientation;

  const opening = pickVariant(bank.openings, seed, `${intent.category}-open`, assistantHistory);
  const validation = pickVariant(bank.validations, seed, `${intent.category}-val`, assistantHistory);
  const action = pickVariant(bank.actions, seed, `${intent.category}-act`, assistantHistory);
  const question = pickVariant(bank.questions, seed, `${intent.category}-q`, assistantHistory);

  let resource = "";
  if (intent.category === "family_violence") resource = OFFICIAL_RESOURCES.familyViolencePeru;
  else if (intent.category === "authority_problem" || intent.category === "mixed_academic_peer_bullying") resource = OFFICIAL_RESOURCES.authorityAbusePeru;
  else if (intent.category === "external_street_violence") resource = OFFICIAL_RESOURCES.emergencyPeru;
  else if (["physical_violence", "threats_intimidation", "cyberbullying", "discrimination", "bullying_general"].includes(intent.category)) {
    resource = OFFICIAL_RESOURCES.schoolBullyingPeru;
  } else if (intent.category === "loneliness_emotional") {
    resource = OFFICIAL_RESOURCES.mentalHealthPeru;
  }

  return [
    [opening, validation].filter(Boolean).join(" "),
    action,
    resource,
    question
  ]
    .filter(Boolean)
    .join("\n\n");
}

// -----------------------------------------------------------------------------
// 8. ENDPOINTS HTTP PARA RENDER
// -----------------------------------------------------------------------------
app.post("/api/chat", (req, res) => {
  try {
    const incoming = req.body?.messages;
    if (!Array.isArray(incoming) || incoming.length === 0 || incoming.length > 20) {
      return res.status(400).json({ error: "Formato de conversación no válido." });
    }

    const sanitizedMessages = [];
    for (const message of incoming.slice(-14)) {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string"
      ) {
        return res.status(400).json({ error: "Uno de los mensajes enviados no tiene un formato válido." });
      }
      const trimmed = message.content.trim().slice(0, 1200);
      if (trimmed.length > 0) {
        sanitizedMessages.push({ role: message.role, content: trimmed });
      }
    }

    if (!sanitizedMessages.some(m => m.role === "user")) {
      return res.status(400).json({ error: "No se encontró ningún mensaje del estudiante." });
    }

    const reply = respond(sanitizedMessages);
    return res.json({ reply });
  } catch (error) {
    console.error("Error procesando solicitud en Lumy:", error?.message || "Error desconocido");
    return res.status(500).json({
      error:
        "No se pudo procesar el mensaje en este momento. Si estás en una situación urgente, acude de inmediato a un adulto de confianza o llama al 105 / Línea 100."
    });
  }
});

app.get("/health", (_req, res) =>
  res.json({
    ok: true,
    project: "Lumy",
    version: "3.0.0",
    chatbot: "lumy-contextual-safety-engine"
  })
);

if (process.env.LUMY_TEST_MODE !== "1") {
  app.listen(port, () => {
    console.log(`Lumy v3.0 funcionando correctamente en el puerto ${port}`);
  });
}

export default app;
