import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const port = process.env.PORT || 3000;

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
// LUMY v2.6 — MOTOR CONVERSACIONAL CON MEMORIA CONTEXTUAL Y BANCO EXPANDIDO
// =============================================================================

const OFFICIAL_RESOURCES = {
  emergencyPeru: "Si estás en peligro inmediato, comunícate gratis con la Policía Nacional al 105, SAMU al 106, Bomberos al 116 o la Línea 100.",
  sexualViolencePeru: "Recibe orientación y protección gratuita las 24 horas en la Línea 100 (llamando al 100 desde cualquier teléfono), en el Chat 100 o acudiendo al establecimiento de salud (MINSA) más cercano para atención médica de urgencia. También puedes llamar a la Línea 1810.",
  familyViolencePeru: "Pide ayuda gratuita y confidencial llamando a la Línea 100 o acudiendo a la DEMUNA de tu municipalidad.",
  schoolBullyingPeru: "Reporta casos de violencia escolar de forma confidencial en SíseVe (siseve.minedu.gob.pe), llamando al 0800-76-888 o por WhatsApp al 991 410 000.",
  mentalHealthPeru: "Llama gratis las 24 horas a la Línea 113, opción 5 (Salud Mental) del MINSA para recibir apoyo emocional.",
  authorityAbusePeru: "Todo maltrato de personal del colegio debe reportarse en SíseVe, la UGEL, o en la Línea 100."
};

const COLLOQUIAL_REPLACEMENTS = [
  [/\bxq\b/g, "porque"], [/\bporq\b/g, "porque"], [/\bpq\b/g, "porque"],
  [/\bxfa\b/g, "por favor"], [/\bporfa\b/g, "por favor"], [/\bpf\b/g, "por favor"],
  [/\btmb\b/g, "tambien"], [/\btb\b/g, "tambien"], [/\bk\b/g, "que"], [/\bq\b/g, "que"],
  [/\bke\b/g, "que"], [/\bqe\b/g, "que"], [/\bd\b/g, "de"], [/\bpa\b/g, "para"],
  [/\bm\b/g, "me"], [/\bc\b/g, "se"], [/\bbullyng\b/g, "bullying"], [/\bbuling\b/g, "bullying"],
  [/\bciberbuling\b/g, "ciberbullying"], [/\bwsp\b/g, "whatsapp"], [/\big\b/g, "instagram"],
  [/\bfb\b/g, "facebook"], [/\bprofe\b/g, "profesor"], [/\bmiss\b/g, "profesora"],
  [/\bcole\b/g, "colegio"], [/\bsalon\b/g, "salon de clases"], [/\bpata\b/g, "amigo"],
  [/\bflaca\b/g, "chica"], [/\bflaco\b/g, "chico"], [/\bchibolo\b/g, "chico"],
  [/\bpegan\b/g, "golpean"], [/\bpega\b/g, "golpea"], [/\bfastidia\b/g, "molesta"],
  [/\bjode\b/g, "molesta"], [/\bchapa\b/g, "apodo"], [/\bamenazo\b/g, "amenazar"],
  [/\biolaron\b/g, "violaron"], [/\babusaron\b/g, "abuso sexual"], [/\bago\b/g, "hago"],
  [/\bayudame\b/g, "ayuda"], [/\bsuicidarme\b/g, "quitarme la vida"], [/\bmatarme\b/g, "quitarme la vida"],
  [/\bjala\b/g, "desaprueba"], [/\bjalando\b/g, "desaprobando"], [/\btrasero\b/g, "ano"], [/\bculo\b/g, "ano"],
  [/\bviolado\b/g, "violaron"]
];

function normalizeRaw(value = "") {
  return String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/['`´]/g, " ").replace(/[^a-z0-9ñü\s]/gi, " ")
    .replace(/(.)\1{2,}/g, "$1$1").replace(/\s+/g, " ").trim();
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
// DICCIONARIOS DE SEÑALES COMPLETOS (Ampliados para violencia sexual grave externa/interna)
// -----------------------------------------------------------------------------
const SIGNALS = {
  sexualAssaultUrgent: [
    "me violaron", "me han violado", "abusaron de mi", "abuso sexual", "me tocaron sin mi consentimiento", "me toco sin permiso", 
    "tocamientos indebidos", "me manoseo", "me obligo a hacer algo sexual", "me forzo sexualmente", "me beso a la fuerza",
    "me han herido sexualmente", "me metieron un palo", "me metieron algo", "en el ano", "por el ano", "zona intima", "partes intimas",
    "me lastimaron en una zona intima", "sangrado intimo", "me penetraron", "me violo un desconocido", "abuso en la calle", "agresion sexual"
  ],
  sexualGroomingCoercion: ["pide fotografias intimas", "me pide fotos desnuda", "me presiona para enviar fotos", "amenaza con publicar mis fotos", "pack sin permiso"],
  selfHarmCrisis: ["quiero quitarme la vida", "pienso en suicidarme", "me quiero morir", "ya no quiero vivir", "quiero acabar con mi vida", "me corto", "autolesion", "voy a lastimarme", "no puedo seguir con mi vida"],
  immediateDanger: ["no me siento a salvo", "no estoy a salvo", "estoy en peligro", "peligro inmediato", "me quieren hacer daño ahora", "me estan golpeando", "estoy encerrado", "me esperan afuera para pegarme", "tiene un cuchillo", "ayuda urgente", "necesito ayuda urgente"],
  familyViolenceDirect: ["mis padres me golpean", "mi papa me golpea", "mi madre me golpea", "en mi casa me golpean", "tengo miedo de volver a casa", "violencia familiar", "maltrato familiar", "me botan de la casa", "mis padres me insultan", "mi padrastro me golpea"],
  authorityAbuseDirect: ["profesor me intimida", "docente me intimida", "profesor me humilla", "profesor me grita", "profesor me insulta", "profesor me trata mal", "profesor me amenaza", "auxiliar me grita", "director no me escucha"],
  physicalViolence: ["me golpeo", "me golpearon", "me empujo", "me lastimaron", "me patearon", "cachetada", "me jalaron el pelo", "me tiraron al piso", "agresion fisica"],
  threatsIntimidation: ["me amenazaron", "me esperan a la salida", "me intimida", "extorsion", "me quitan mi propina", "me roban mis cosas", "miedo durante el recreo", "me acorralan"],
  cyberbullying: ["ciberacoso", "ciberbullying", "por internet", "redes sociales", "whatsapp", "publicaron fotos mias", "subieron un video mio", "cuenta falsa", "doxeo", "amenazan por mensajes"],
  discrimination: ["discriminan", "racismo", "xenofobia", "por mi color de piel", "por ser de provincia", "por mi acento", "por ser extranjero", "por mi discapacidad", "homofobia"],
  rumorsGossip: ["inventan rumores", "chismes sobre mi", "hablan mal de mi", "dicen mentiras de mi", "difamacion", "ponen a todos en mi contra"],
  socialExclusion: ["me excluyen", "nadie quiere trabajar conmigo", "me dejan de lado", "me ignoran", "me hacen la ley del hielo", "nadie me habla en el salon", "me aislan"],
  nicknamesHumiliation: ["ponen apodos", "me apodan", "burlan de mi delante de toda la clase", "se burlan de mi", "me insultan", "me humillan", "me ridiculizan", "me dicen gordo", "me dicen feo"],
  bullyingGeneral: ["bullying", "acoso escolar", "me acosan", "me hostigan", "me molestan", "me tratan mal", "se meten conmigo", "me agarran de punto"],
  lonelinessEmotional: ["estoy solo", "me siento sola", "no tengo amigos", "nadie me escucha", "siento que no le importo a nadie", "estoy muy triste", "tengo ganas de llorar", "verguenza contar", "miedo a que no me crean"],
  peerConflictFriendship: ["discuti con mi amigo", "pelee con mi mejor amiga", "amistad toxica", "presion de grupo", "me obligan a hacer cosas para encajar", "me traiciono"],
  howToAskHelp: ["como pedir ayuda", "a quien le cuento", "no se como decirle a mis padres", "a quien acudir", "me cuesta pedir ayuda"],
  educationalInfo: ["que es el bullying", "que significa bullying", "como reconocer el bullying", "diferencia entre broma y bullying"]
};

// -----------------------------------------------------------------------------
// ANÁLISIS DE CONTEXTO (Historial, Respuestas Cortas y Localización ampliada)
// -----------------------------------------------------------------------------
function analyzeContext(messages = []) {
  const userMessages = messages.filter(m => m.role === "user").map(m => m.content);
  const assistantMessages = messages.filter(m => m.role === "assistant").map(m => m.content);
  
  const currentRaw = userMessages[userMessages.length - 1] || "";
  const currentText = normalize(currentRaw);
  const previousText = normalize(userMessages.slice(-5, -1).join(" "));
  const lastBotMessage = normalize(assistantMessages[assistantMessages.length - 1] || "");
  const wordCount = currentText.split(" ").filter(Boolean).length;

  let location = "unspecified";
  if (includesAny(currentText, ["internet", "redes", "whatsapp", "instagram", "tiktok", "facebook", "chat"])) location = "online";
  else if (includesAny(currentText, ["casa", "hogar", "familia", "padres", "papa", "mama", "cuarto", "aqui en mi casa"])) location = "home";
  else if (includesAny(currentText, ["colegio", "escuela", "clase", "salon", "recreo", "salida"])) location = "school";
  else if (includesAny(currentText, ["calle", "parque", "afuera", "bus", "camino", "desconocido"])) location = "street";

  return { currentText, previousText, lastBotMessage, wordCount, location, userMessages };
}

// -----------------------------------------------------------------------------
// CLASIFICADOR DE INTENCIONES (Con detección de violencia externa y respuestas directas)
// -----------------------------------------------------------------------------
function classifyIntent(ctx) {
  const { currentText, previousText, lastBotMessage, wordCount, location } = ctx;
  const explicitlyDeniesSelfHarm = /\bno\s+(?:quiero|pienso|voy a|intento)\s+(?:quitarme la vida|suicidarme|matarme|morir)\b/.test(currentText);

  // 1. CASO MIXTO ACADÉMICO + BULLYING
  if (includesAny(currentText, ["profesor", "profe", "docente"]) && 
      includesAny(currentText, ["desaprueba", "jala", "malas notas"]) &&
      includesAny(currentText, ["compañeros", "amigos", "clase"]) &&
      includesAny(currentText, ["molestan", "burlan", "fastidian", "bullying"])) {
    return { category: "mixed_academic_peer_bullying", priority: 105 };
  }

  // 2. PROTOCOLOS CRÍTICOS
  if (includesAny(currentText, SIGNALS.sexualAssaultUrgent)) {
      // Sub-clasificación: ¿Es violencia con daño físico / externa o abuso general?
      if (includesAny(currentText, ["metieron un palo", "herido", "sangrado", "lastimaron", "desconocido", "calle", "ano", "objeto"])) {
           return { category: "sexual_violence_physical_damage", priority: 101 };
      }
      return { category: "sexual_violence_protocol", priority: 100 };
  }
  
  if (!explicitlyDeniesSelfHarm && includesAny(currentText, SIGNALS.selfHarmCrisis)) return { category: "self_harm_crisis", priority: 99 };
  if (includesAny(currentText, SIGNALS.immediateDanger)) return { category: "immediate_danger", priority: 98 };

  // 3. RESPUESTAS CORTAS CONTEXTUALES (Evita el bucle repetitivo)
  if (wordCount <= 6) {
    if (location === "home" || includesAny(currentText, ["en mi casa", "con mis papas"])) {
      if (includesAny(previousText, SIGNALS.sexualAssaultUrgent) || includesAny(previousText, SIGNALS.immediateDanger)) return { category: "immediate_danger", priority: 98 };
      return { category: "family_violence", priority: 90 };
    }
    if (location === "school" || includesAny(currentText, ["en el colegio", "en el salon", "con mis compañeros"])) {
      if (includesAny(previousText, SIGNALS.immediateDanger)) return { category: "immediate_danger", priority: 98 };
      return { category: "bullying_general", priority: 80 };
    }
    if (location === "street" || includesAny(currentText, ["en la calle", "afuera", "desconocido"])) {
       if (includesAny(previousText, SIGNALS.sexualAssaultUrgent)) return { category: "sexual_violence_physical_damage", priority: 101 };
       return { category: "immediate_danger", priority: 98 };
    }
    if (location === "online" || includesAny(currentText, ["en internet", "redes", "whatsapp"])) {
      return { category: "cyberbullying", priority: 82 };
    }
    if (includesAny(currentText, ["gracias", "muchas gracias", "te lo agradezco"])) return { category: "gratitude_closing", priority: 20 };
    if (/^(?:hola|buenas|que tal)\b/.test(currentText)) return { category: "greeting", priority: 15 };
  }

  // 4. SITUACIONES ESPECÍFICAS COMPLETAS
  if (includesAny(currentText, SIGNALS.familyViolenceDirect)) return { category: "family_violence", priority: 90 };
  if (includesAny(currentText, SIGNALS.authorityAbuseDirect)) return { category: "authority_problem", priority: 88 };
  if (includesAny(currentText, SIGNALS.physicalViolence)) return { category: "physical_violence", priority: 86 };
  if (includesAny(currentText, SIGNALS.cyberbullying)) return { category: "cyberbullying", priority: 82 };
  if (includesAny(currentText, SIGNALS.threatsIntimidation)) return { category: "threats_intimidation", priority: 84 };
  if (includesAny(currentText, SIGNALS.discrimination)) return { category: "discrimination", priority: 80 };
  if (includesAny(currentText, SIGNALS.rumorsGossip)) return { category: "rumors_gossip", priority: 78 };
  if (includesAny(currentText, SIGNALS.socialExclusion)) return { category: "social_exclusion", priority: 76 };
  if (includesAny(currentText, SIGNALS.nicknamesHumiliation)) return { category: "nicknames_humiliation", priority: 75 };
  if (includesAny(currentText, SIGNALS.peerConflictFriendship)) return { category: "peerConflictFriendship", priority: 72 };
  if (includesAny(currentText, SIGNALS.bullyingGeneral)) return { category: "bullying_general", priority: 74 };
  if (includesAny(currentText, SIGNALS.lonelinessEmotional)) return { category: "loneliness_emotional", priority: 70 };
  if (includesAny(currentText, SIGNALS.howToAskHelp)) return { category: "how_to_ask_help", priority: 68 };

  return { category: "general_orientation", priority: 10 };
}

// -----------------------------------------------------------------------------
// MOTOR ANTI-REPETICIÓN BASADO EN SESIONES Y SALTOS
// -----------------------------------------------------------------------------
const RECENT_VARIANTS_BY_SESSION = new Map();

function hashText(value = "") {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickVariant(options = [], sessionId = "default", slotName = "") {
  if (!options || options.length === 0) return "";
  
  const memoryKey = `${sessionId}_${slotName}`;
  const recentUsed = RECENT_VARIANTS_BY_SESSION.get(memoryKey) || [];
  
  // Buscar opciones no usadas recientemente
  const availableIndices = [];
  for (let i = 0; i < options.length; i++) {
    if (!recentUsed.includes(i)) availableIndices.push(i);
  }

  // Si todas se usaron, limpiar memoria para esta ranura
  if (availableIndices.length === 0) {
    recentUsed.length = 0; 
    for (let i = 0; i < options.length; i++) availableIndices.push(i);
  }

  // Seleccionar aleatoriamente entre las disponibles
  const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
  
  recentUsed.push(randomIndex);
  // Mantener solo las últimas N usadas (N = total de opciones - 2, para siempre tener variedad)
  const maxHistory = Math.max(1, options.length - 2);
  if (recentUsed.length > maxHistory) recentUsed.shift();
  
  RECENT_VARIANTS_BY_SESSION.set(memoryKey, recentUsed);

  if (RECENT_VARIANTS_BY_SESSION.size > 5000) {
    const oldestKey = RECENT_VARIANTS_BY_SESSION.keys().next().value;
    RECENT_VARIANTS_BY_SESSION.delete(oldestKey);
  }

  return options[randomIndex];
}

// -----------------------------------------------------------------------------
// BANCOS DE RESPUESTAS (AMPLIADOS Y VARIADOS)
// -----------------------------------------------------------------------------
const RESPONSE_BANKS = {
  // Protocolo específico para violencia sexual con daño físico o situaciones externas
  sexual_violence_physical_damage: {
    openings: [
      "Lo que me estás contando es de extrema gravedad e importancia. Entiendo que esta situación es dolorosa y muy alarmante. Quiero que sepas que esto no es culpa tuya, bajo ninguna circunstancia.",
      "Lamento profundamente que te hayan hecho un daño tan grave. Estás relatando una agresión física y sexual muy seria. Te creo, te escucho, y quiero ayudarte a conseguir atención humana inmediata.",
      "Esto que describes es un delito gravísimo. La persona que te hizo daño es la única responsable. Nadie tiene derecho a lastimarte de esta forma. Estás siendo muy valiente al contarlo."
    ],
    actions: [
      "Debido a que hay un daño físico, es absolutamente urgente y necesario que recibas atención médica ahora mismo. Por favor, ve inmediatamente al hospital, posta o centro de salud más cercano. Ellos saben cómo atender estas emergencias con respeto y cuidado.",
      "Tu salud e integridad física están en riesgo. Necesitas que un médico evalúe tu situación y cure cualquier herida. No intentes tratarte a solas. Busca a la persona adulta de mayor confianza que tengas cerca (familiar, vecino o profesor) y dile que necesitas ir a emergencias inmediatamente.",
      "No esperes. La atención médica temprana es vital para tu salud física. Si te encuentras a solas o no tienes un adulto cerca que te ayude, llama ahora mismo a los bomberos (116) o al SAMU (106) para que te asistan de forma confidencial y gratuita."
    ],
    questions: [
      "Por favor, no es necesario que me des más detalles. ¿Puedes avisarle ahora a un adulto y dirigirte a un centro médico?",
      "Tu salud es prioridad. ¿Te encuentras en este momento acompañado de alguien de confianza que te pueda llevar a un centro de salud?",
      "No te quedes con este dolor en silencio. ¿Tienes acceso rápido para llamar a urgencias desde donde estás?"
    ]
  },

  sexual_violence_protocol: {
    openings: [
      "Lo que me cuentas es sumamente grave. Quiero que tengas la seguridad de que nada de lo ocurrido es tu culpa, independientemente de lo que te hayan dicho.",
      "Gracias por tener la valentía de expresar algo tan delicado. Lo que describes es una agresión grave y jamás es responsabilidad de quien la sufre.",
      "Siento profundamente que hayas pasado por esto. Nadie, bajo ninguna circunstancia, tiene permiso para lastimarte o forzarte; tú no tienes la culpa."
    ],
    actions: [
      "Tu bienestar físico y emocional es la prioridad absoluta. Busca de inmediato a un adulto de tu entera confianza que te pueda proteger, como tu mamá, papá, otro familiar o el psicólogo de tu colegio. Si hay dolor físico, necesitas ir a un centro de salud.",
      "No guardes silencio sobre esto. Acude hoy mismo a una persona adulta segura (un familiar, docente o vecina) que pueda ayudarte y, si es necesario, acompañarte a un hospital o posta médica.",
      "Aléjate de la persona que te agredió. Busca compañía de inmediato. No tienes que explicar todos los detalles al pedir ayuda, puedes decirle a un adulto: 'Alguien me lastimó y necesito que me cuides y me protejas'."
    ],
    questions: [
      "No necesitas compartir detalles íntimos aquí. Para estar a salvo, ¿hay algún adulto de confianza con quien puedas ir a hablar en este mismo momento?",
      "¿Te encuentras lejos y a salvo de la persona que te agredió?",
      "¿Deseas que te ayude con una frase corta para mostrarle a un familiar y así pedir ayuda sin tener que explicarlo en voz alta?"
    ]
  },

  mixed_academic_peer_bullying: {
    openings: [
      "Siento mucho que estés enfrentando dos situaciones tan difíciles al mismo tiempo: sentir injusticia con tus notas y además tener que soportar las burlas de tus compañeros. Debe ser muy frustrante.",
      "Comprendo perfectamente tu preocupación. Es muy injusto que un profesor se ensañe contigo en un curso y que, encima de eso, tus compañeros aprovechen para molestarte.",
      "Lamento mucho que tengas que lidiar con el trato injusto de tu maestro y, al mismo tiempo, con el acoso de tu clase. Nadie debería ir a estudiar bajo tanta presión."
    ],
    validations: [
      "Ambas cosas están mal. El deber de un profesor es apoyarte, no desaprobarte por capricho; y tus compañeros no tienen derecho a humillarte por tus calificaciones.",
      "Tus notas no definen tu inteligencia, y nadie tiene permiso de usarlas para hacerte bullying. Como estudiante tienes derecho a que tus evaluaciones sean justas y a ser respetado.",
      "Un mal momento académico no le da derecho a ningún alumno a burlarse, ni a ningún profesor a humillarte. Tu dignidad está por encima de una nota."
    ],
    actions: [
      "Cuéntaselo hoy mismo a tu familia. Ellos deben solicitar una cita urgente en Dirección para exigir una revisión justa de tus exámenes con otra autoridad, y en esa misma reunión, reportar el acoso de tus compañeros.",
      "Habla con tus padres para que se acerquen al colegio. El reglamento escolar les permite pedir la revisión de tus notas con un coordinador, y el área de Convivencia debe intervenir en tu salón para frenar las burlas.",
      "Es importante que tus padres intervengan. Necesitan hablar con el psicólogo del colegio y el director para frenar el acoso grupal y auditar el trato de ese profesor hacia ti."
    ],
    questions: [
      "¿Ya has intentado hablar con tus papás sobre lo que hace este profesor y cómo te tratan en el salón?",
      "¿Este profesor hace comentarios sobre tus notas frente a tus compañeros, dándoles motivo para que se burlen?",
      "¿Hay algún otro profesor de confianza en el colegio que haya notado esta situación?"
    ]
  },

  immediate_danger: {
    openings: [
      "Tu seguridad física en este momento es la prioridad absoluta. Si sientes que estás en peligro ahora mismo, no esperes a resolverlo por chat.",
      "Te leo y lo más importante ahora es que te pongas a salvo. Nadie tiene derecho a golpearte, encerrarte ni amenazarte.",
      "Lo urgente ahora no es explicar todo, sino conseguir que estés acompañado y fuera del peligro. Tu seguridad va primero.",
      "Esta es una situación de urgencia y tu protección va primero que cualquier otra cosa. No intentes enfrentar a quien te amenaza."
    ],
    actions: [
      "Aléjate de inmediato hacia un lugar iluminado o donde haya otras personas (la dirección, casa de un vecino, una tienda) y pide ayuda en voz alta a un adulto.",
      "No te quedes a solas: busca enseguida a un adulto protector cercano —un docente, familiar seguro, o policía— y dile: «Estoy en peligro y necesito protección».",
      "Ve hacia un lugar con personal responsable y explica claramente que no te sientes seguro. Llama a la central de emergencias si el agresor está cerca.",
      "Prioriza salir de la zona de riesgo sin confrontar a la persona agresora. Acércate a adultos que puedan resguardarte físicamente y contacta a emergencias."
    ],
    questions: [
      "¿Estás en un lugar seguro y acompañado de otras personas ahora mismo?",
      "¿Hay algún adulto cerca de ti al que puedas acercarte a pedir ayuda de inmediato?",
      "Por favor dime, ¿lograste salir del lugar donde corres peligro?"
    ]
  },

  family_violence: {
    openings: [
      "Siento mucho que estés viviendo agresiones o miedo dentro de tu propia casa. El hogar debería ser tu refugio.",
      "Gracias por animarte a contar algo tan difícil; lo que pasa en tu familia merece atención y cuidado.",
      "Lamento profundamente que las personas adultas de tu hogar te estén tratando de esa manera.",
      "Siento que estés enfrentando maltrato en tu entorno familiar. Tienes derecho a pedir ayuda fuera de casa."
    ],
    validations: [
      "Ningún golpe, amenaza ni humillación está justificado como forma de crianza. Tú no tienes la culpa.",
      "Que sean tus padres o familiares no les da derecho a lastimarte ni física ni psicológicamente.",
      "Pedir ayuda externa no significa que estés traicionando a tu familia. Significa que estás buscando seguridad y protección.",
      "Mereces crecer en un ambiente libre de violencia. Tus derechos te protegen incluso dentro de tu hogar."
    ],
    actions: [
      "Busca apoyo en un adulto seguro fuera de ese conflicto: habla hoy con tu tutora, el psicólogo del colegio, o un familiar externo que sí te proteja.",
      "Si hoy tienes miedo de regresar a tu casa, avísale antes de la hora de salida a tu tutor o director para que activen el protocolo de protección infantil.",
      "No intentes enfrentar físicamente a un adulto enojado. Si empieza una agresión, resguárdate y pide ayuda a la línea 100 o a un vecino.",
      "Puedes contarle al orientador de tu escuela diciendo: «En mi casa me están lastimando, tengo miedo y necesito ayuda institucional»."
    ],
    questions: [
      "¿En este momento estás en el colegio o en un lugar donde te sientes a salvo?",
      "¿Hay algún familiar fuera de tu casa o profesor de confianza a quien puedas contarle esto antes de regresar?",
      "¿Te gustaría que te ayude a preparar las palabras para decírselo al psicólogo de tu colegio?"
    ]
  },

  bullying_general: {
    openings: [
      "Siento mucho que estés pasando por esta situación de acoso y molestia constante en tu colegio.",
      "Gracias por confiar en mí; es agotador y muy doloroso que alguien no deje de fastidiarte.",
      "Te escucho con atención. Nadie tiene por qué ir a estudiar sintiendo que sus compañeros lo tratan mal.",
      "No tienes que acostumbrarte a que te hagan sentir mal. Vamos a pensar en pasos seguros para frenar esto."
    ],
    validations: [
      "Nada de lo que haces justifica que otra persona decida molestarte; la responsabilidad es de quien agrede, nunca tuya.",
      "Aguantar en silencio no hace que el bullying desaparezca. Pedir ayuda a los adultos es un acto de valentía y autocuidado.",
      "Mereces estudiar en un espacio donde puedas participar sin miedo a las burlas o intimidaciones.",
      "Tus emociones son válidas: sentir rabia, cansancio o tristeza ante el acoso escolar es completamente normal."
    ],
    actions: [
      "Habla hoy mismo con un adulto de confianza (tu mamá, papá, o tutor) y cuéntale quién te molesta, qué hace exactamente y con qué frecuencia.",
      "Evita quedarte a solas en los lugares apartados. Mantente cerca de compañeros que te traten bien o de los docentes durante los recreos.",
      "Pide que el colegio acuerde medidas concretas para evitar nuevos episodios y que te indiquen a qué autoridad acudir si vuelve a ocurrir.",
      "Anota en un cuaderno qué días ha ocurrido y quiénes lo vieron, para que tu familia tenga datos claros al pedir la intervención del director."
    ],
    questions: [
      "¿Qué tipo de cosas hacen exactamente para molestarte (te insultan, te esconden cosas, te empujan)?",
      "¿Desde hace cuánto tiempo viene ocurriendo esto y en qué momentos del día pasa más?",
      "¿Hay algún profesor en tu colegio con el que sientas la confianza de hablar mañana mismo?"
    ]
  },
  
  self_harm_crisis: {
    openings: [
      "Lamento de corazón que el dolor sea tan fuerte ahora mismo. Agradezco que hayas escrito, porque lo que te está pasando importa muchísimo y no tienes que vivir esto a solas.",
      "Escucho cuánto estás sufriendo en este momento. Es una carga muy pesada, pero quiero que sepas que existen personas preparadas para escucharte y ayudarte.",
      "Entiendo que estés sintiendo un agotamiento enorme y una profunda tristeza. Que busques escribirlo es un paso importante; tu vida importa de verdad."
    ],
    validations: [
      "Cuando nos sentimos sobrepasados, podemos llegar a pensar que no hay salida, pero buscar ayuda humana y profesional permite aliviar ese peso.",
      "No hay nada malo en sentirte superado por la situación; pero por favor, recuerda que esta oscuridad y desesperanza que sientes ahora sí puede tener alivio y recibir atención."
    ],
    actions: [
      "Como no soy un profesional médico sino un bot, te pido encarecidamente que dejes cualquier objeto que pueda hacerte daño y te acerques a un adulto cercano para que te acompañe (un familiar, profesor, o tutor).",
      "Tu seguridad es vital en este instante. Ve adonde haya una persona de confianza (en tu casa, en el colegio o con un vecino) y dile que no te estás sintiendo a salvo contigo mismo y necesitas compañía.",
      "Si sientes que no puedes hablar con quienes están cerca, por favor marca inmediatamente a la Línea 113, opción 5, o a la central de emergencias, para recibir contención de manera gratuita y anónima."
    ],
    questions: [
      "¿Tienes la posibilidad de ir a sentarte cerca de algún adulto o familiar en este preciso instante?",
      "Por tu seguridad, ¿hay algún amigo de confianza, maestro o pariente a quien le puedas enviar un mensaje o llamar para decirle que te acompañen hoy?"
    ]
  },

  general_orientation: {
    openings: [
      "Gracias por escribirle a Lumy. Estoy aquí para escucharte con respeto y sin juzgarte.",
      "Te leo con calma. Este es un espacio seguro pensado para acompañarte y darte orientación práctica.",
      "Aquí estoy para apoyarte. Podemos conversar con tranquilidad sobre cualquier situación que te preocupe.",
      "Me interesa entender bien lo que estás viviendo. Puedes hablar con palabras sencillas, no hace falta que ordenes todo perfecto."
    ],
    validations: [
      "Cualquier situación que te quite tranquilidad merece ser escuchada con seriedad.",
      "Pedir orientación cuando algo te incomoda es una decisión muy madura y valiosa.",
      "No necesitas compartir datos que te identifiquen, tu privacidad está asegurada aquí.",
      "No tienes que resolver un problema difícil de golpe; podemos ir viendo opciones paso a paso."
    ],
    actions: [
      "Puedo orientarte sobre temas de bullying, problemas en redes sociales, conflictos con docentes, o situaciones difíciles en casa.",
      "Si me cuentas un poco más sobre lo que pasó recientemente, podré darte pasos mucho más específicos para tu caso.",
      "Puedo ayudarte a preparar un mensaje para un familiar o un tutor si te resulta difícil empezar la conversación en persona.",
      "Si prefieres, dime directamente qué tipo de consejo buscas: para actuar tú, o para saber a quién acudir."
    ],
    questions: [
      "¿Me cuentas un poquito más sobre qué es lo que más te preocupa en este momento?",
      "¿Esto que me cuentas está pasando en tu colegio, en redes sociales o en tu casa?",
      "¿Te ha pasado a ti directamente o estás buscando la forma de ayudar a un amigo?"
    ]
  }
};

// -----------------------------------------------------------------------------
// ENDPOINT PRINCIPAL (/api/chat)
// -----------------------------------------------------------------------------
app.post("/api/chat", (req, res) => {
  try {
    const { messages, sessionId = "default_user_session" } = req.body;
    
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "El formato de mensajes es inválido." });
    }

    const ctx = analyzeContext(messages);
    const intent = classifyIntent(ctx);
    
    const bank = RESPONSE_BANKS[intent.category] || RESPONSE_BANKS.general_orientation;
    
    let replyParts = [];

    // Protocolos críticos urgentes (Van directo a la acción, priorizan seguridad física)
    if (intent.category === "sexual_violence_physical_damage" || intent.category === "sexual_violence_protocol" || intent.category === "self_harm_crisis" || intent.category === "immediate_danger") {
      if (bank.openings) replyParts.push(pickVariant(bank.openings, sessionId, intent.category + "_open"));
      if (bank.validations && intent.category === "self_harm_crisis") replyParts.push(pickVariant(bank.validations, sessionId, intent.category + "_val"));
      if (bank.actions) replyParts.push(pickVariant(bank.actions, sessionId, intent.category + "_act"));
      if (bank.questions) replyParts.push(pickVariant(bank.questions, sessionId, intent.category + "_q"));
      
      // Agregar recurso oficial
      if (intent.category === "immediate_danger") replyParts.push(OFFICIAL_RESOURCES.emergencyPeru);
      if (intent.category === "sexual_violence_physical_damage" || intent.category === "sexual_violence_protocol") replyParts.push(OFFICIAL_RESOURCES.sexualViolencePeru);
      if (intent.category === "self_harm_crisis") replyParts.push(OFFICIAL_RESOURCES.mentalHealthPeru);
    } else {
      // Flujo de conversación estándar (Empatía -> Validación -> Acción -> Pregunta)
      if (bank.openings) replyParts.push(pickVariant(bank.openings, sessionId, intent.category + "_open"));
      if (bank.validations) replyParts.push(pickVariant(bank.validations, sessionId, intent.category + "_val"));
      if (bank.actions) replyParts.push(pickVariant(bank.actions, sessionId, intent.category + "_act"));
      if (bank.questions) replyParts.push(pickVariant(bank.questions, sessionId, intent.category + "_q"));
    }

    const finalReply = replyParts.filter(Boolean).join("\n\n");
    
    res.json({ 
      reply: finalReply, 
      debug_intent: intent.category,
      debug_location: ctx.location
    });

  } catch (error) {
    console.error("Error procesando el mensaje:", error);
    res.status(500).json({ error: "Ocurrió un error interno en el servidor." });
  }
});

// Iniciar el servidor
app.listen(port, () => {
  console.log(`LUMY v2.6 funcionando en el puerto ${port}`);
});
