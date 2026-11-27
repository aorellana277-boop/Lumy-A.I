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

app.use(express.json({ limit: "45kb" }));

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
// LUMY v2.1 — MOTOR CONVERSACIONAL EDUCATIVO DE ORIENTACIÓN Y PROTECCIÓN ESCOLAR
// Arquitectura NLP basada en reglas semánticas, análisis contextual multi-turno.
// =============================================================================

const OFFICIAL_RESOURCES = {
  emergencyPeru: "Si estás en peligro inmediato en Perú, comunícate gratis con la Policía Nacional al 105, atención médica móvil SAMU al 106, Bomberos al 116 o la Línea 100.",
  schoolBullyingPeru: "En Perú, los casos de violencia escolar se pueden reportar de forma confidencial en SíseVe (siseve.minedu.gob.pe), llamando gratis al 0800-76-888 o por WhatsApp al 991 410 000."
};

const COLLOQUIAL_REPLACEMENTS = [
  [/\bxq\b/g, "porque"], [/\bporq\b/g, "porque"], [/\bpq\b/g, "porque"],
  [/\bxfa\b/g, "por favor"], [/\bporfa\b/g, "por favor"],
  [/\btmb\b/g, "tambien"], [/\bk\b/g, "que"], [/\bq\b/g, "que"],
  [/\bd\b/g, "de"], [/\bpa\b/g, "para"], [/\bm\b/g, "me"], [/\bc\b/g, "se"],
  [/\bbullyng\b/g, "bullying"], [/\bbuling\b/g, "bullying"],
  [/\bwsp\b/g, "whatsapp"], [/\big\b/g, "instagram"], [/\bfb\b/g, "facebook"],
  [/\bprofe\b/g, "profesor"], [/\bmiss\b/g, "profesora"], [/\bcole\b/g, "colegio"],
  [/\bsalon\b/g, "salon de clases"], [/\bpata\b/g, "amigo"],
  [/\bchibolo\b/g, "chico"], [/\bpegan\b/g, "golpean"], [/\bfastidia\b/g, "molesta"],
  [/\bjode\b/g, "molesta"], [/\bchapa\b/g, "apodo"], [/\bago\b/g, "hago"],
  [/\bayudame\b/g, "ayuda"], [/\bsuicidarme\b/g, "quitarme la vida"],
  [/\bjala\b/g, "desaprueba"], [/\bjalando\b/g, "desaprobando"] // Agregado para contexto académico peruano
];

function normalizeRaw(value = "") {
  return String(value)
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[’'`´]/g, " ")
    .replace(/[^a-z0-9ñü\s]/gi, " ")
    .replace(/(.)\1{2,}/g, "$1$1")
    .replace(/\s+/g, " ").trim();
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
// DICCIONARIOS DE SEÑALES SEMÁNTICAS
// -----------------------------------------------------------------------------
const SIGNALS = {
  sexualAssaultUrgent: ["me violaron", "abusaron de mi", "abuso sexual", "me tocaron sin permiso", "tocamientos indebidos", "me forzaron a", "me beso a la fuerza"],
  selfHarmCrisis: ["quiero quitarme la vida", "quiero suicidarme", "me quiero morir", "ya no quiero vivir", "me corto", "autolesion"],
  immediateDanger: ["estoy en peligro", "me quieren hacer daño ahora", "me estan golpeando", "tiene un cuchillo", "ayuda urgente"],
  familyViolenceDirect: ["mis padres me pegan", "mi papa me golpea", "violencia familiar", "me botan de la casa", "mi padrastro me golpea"],
  authorityAbuseDirect: ["profesor me intimida", "profesora me humilla", "profesor me insulta", "director no me escucha", "profesor me trata mal"],
  physicalViolence: ["me golpearon", "me empujaron", "me lastimaron", "me patearon", "agresion fisica"],
  threatsIntimidation: ["me amenazaron", "me esperan a la salida", "me intimida", "extorsion", "me quitan mi propina", "me acorralan"],
  cyberbullying: ["ciberacoso", "ciberbullying", "publicaron fotos mias", "cuenta falsa", "doxeo"],
  discrimination: ["racismo", "por mi color de piel", "xenofobia", "homofobia", "por mi discapacidad"],
  rumorsGossip: ["inventan rumores", "hablan mal de mi", "difamacion", "chismes sobre mi"],
  socialExclusion: ["me excluyen", "nadie quiere trabajar conmigo", "me hacen la ley del hielo", "me aislan"],
  nicknamesHumiliation: ["ponen apodos", "se burlan de mi", "me humillan", "me dicen gordo", "me dicen feo"],
  bullyingGeneral: ["bullying", "acoso escolar", "me molestan", "me hostigan", "me tratan mal", "me agarran de punto"],
  lonelinessEmotional: ["estoy solo", "me siento sola", "no tengo amigos", "estoy muy triste", "miedo de contar"],
  peerConflictFriendship: ["pelee con mi mejor amiga", "presion de grupo", "amistad toxica"],
  howToAskHelp: ["como pedir ayuda", "a quien le cuento", "no se como decirle a mis padres"]
};

// -----------------------------------------------------------------------------
// ANÁLISIS DEL CONTEXTO RECIENTE
// -----------------------------------------------------------------------------
function analyzeContext(messages = []) {
  const userMessages = messages.filter(m => m.role === "user").map(m => m.content);
  const assistantMessages = messages.filter(m => m.role === "assistant").map(m => m.content);
  
  const currentRaw = userMessages[userMessages.length - 1] || "";
  const currentText = normalize(currentRaw);
  const previousText = normalize(userMessages.slice(-5, -1).join(" "));
  const recentText = normalize(userMessages.slice(-5).join(" "));

  return { userMessages, assistantMessages, currentRaw, currentText, previousText, recentText };
}

// -----------------------------------------------------------------------------
// CLASIFICADOR JERÁRQUICO
// -----------------------------------------------------------------------------
function classifyIntent(ctx) {
  const { currentText, previousText } = ctx;
  const explicitlyDeniesSelfHarm = /\bno\s+(?:quiero|pienso|voy a)\s+(?:matarme|morir)\b/.test(currentText);

  // 0. CASO ESPECÍFICO: Profesor jalando + compañeros molestando
  if (
    includesAny(currentText, ["profesor", "profe", "docente", "maestro"]) && 
    includesAny(currentText, ["desaprueba", "desaprobando", "jala", "reprueba", "malas notas"]) &&
    includesAny(currentText, ["compañeros", "amigos", "chicos", "clase", "salon"]) &&
    includesAny(currentText, ["molestan", "burlan", "fastidian", "bullying", "rien"])
  ) {
    return { category: "mixed_academic_peer_bullying", priority: 105 };
  }

  // 1. Protocolos críticos
  if (includesAny(currentText, SIGNALS.sexualAssaultUrgent)) return { category: "sexual_violence_protocol", priority: 100 };
  if (!explicitlyDeniesSelfHarm && includesAny(currentText, SIGNALS.selfHarmCrisis)) return { category: "self_harm_crisis", priority: 99 };
  if (includesAny(currentText, SIGNALS.immediateDanger)) return { category: "immediate_danger", priority: 98 };

  // 2. Interacciones cortas
  const wordCount = currentText.split(" ").filter(Boolean).length;
  if (wordCount <= 8 && includesAny(currentText, ["gracias", "muchas gracias"])) return { category: "gratitude_closing", priority: 20 };
  if (wordCount <= 6 && /^(?:hola|buenas|que tal)\b/.test(currentText)) return { category: "greeting", priority: 15 };

  // 3. Situaciones específicas
  if (includesAny(currentText, SIGNALS.familyViolenceDirect)) return { category: "family_violence", priority: 90 };
  if (includesAny(currentText, SIGNALS.authorityAbuseDirect)) return { category: "authority_problem", priority: 88 };
  if (includesAny(currentText, SIGNALS.physicalViolence)) return { category: "physical_violence", priority: 86 };
  if (includesAny(currentText, SIGNALS.cyberbullying)) return { category: "cyberbullying", priority: 82 };
  if (includesAny(currentText, SIGNALS.discrimination)) return { category: "discrimination", priority: 80 };
  if (includesAny(currentText, SIGNALS.socialExclusion)) return { category: "social_exclusion", priority: 76 };
  if (includesAny(currentText, SIGNALS.nicknamesHumiliation)) return { category: "nicknames_humiliation", priority: 75 };
  if (includesAny(currentText, SIGNALS.bullyingGeneral)) return { category: "bullying_general", priority: 74 };
  if (includesAny(currentText, SIGNALS.lonelinessEmotional)) return { category: "loneliness_emotional", priority: 70 };
  if (includesAny(currentText, SIGNALS.howToAskHelp)) return { category: "how_to_ask_help", priority: 68 };

  // Si no encaja en nada, responde genéricamente
  return { category: "general_orientation", priority: 10 };
}

// -----------------------------------------------------------------------------
// MOTOR DE SELECCIÓN ANTI-REPETICIÓN
// -----------------------------------------------------------------------------
let responseCounter = 0;
const RECENT_VARIANTS_BY_SLOT = new Map();

function hashText(value = "") {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickVariant(options = [], seed = "", salt = "", previousAssistantTexts = []) {
  if (!options || options.length === 0) return "";
  const recentForSlot = RECENT_VARIANTS_BY_SLOT.get(salt) || [];
  const normalizedOptions = options.map(normalizeRaw);
  
  const availableIndices = [];
  for (let i = 0; i < options.length; i++) {
    if (!recentForSlot.includes(normalizedOptions[i])) availableIndices.push(i);
  }

  let selectedIndex = availableIndices.length > 0 
    ? availableIndices[hashText(`${seed}|${salt}|${responseCounter}`) % availableIndices.length]
    : Math.floor(Math.random() * options.length); // Fallback si todas se usaron

  const selectedNormalized = normalizedOptions[selectedIndex];
  recentForSlot.push(selectedNormalized);
  if (recentForSlot.length > Math.max(1, options.length - 2)) recentForSlot.shift();
  RECENT_VARIANTS_BY_SLOT.set(salt, recentForSlot);

  return options[selectedIndex];
}

// -----------------------------------------------------------------------------
// BANCOS MODULARES DE RESPUESTAS
// -----------------------------------------------------------------------------
const RESPONSE_BANKS = {
  // CASO A MEDIDA: PROFESOR DESAPRUEBA + COMPAÑEROS MOLESTAN
  mixed_academic_peer_bullying: {
    openings: [
      "Siento mucho que estés enfrentando dos situaciones tan difíciles al mismo tiempo: sentir injusticia con tus notas y además tener que soportar las burlas de tus compañeros. Debe ser muy frustrante y agotador ir al colegio así.",
      "Comprendo perfectamente tu preocupación. Es muy injusto que un profesor se ensañe contigo en un curso y que, encima de eso, tus compañeros aprovechen la situación para molestarte."
    ],
    validations: [
      "Quiero que sepas que ambas cosas están mal. El deber de un profesor es apoyarte a mejorar, no desaprobarte por capricho o tenerte bronca; y por otro lado, tus compañeros no tienen ningún derecho a humillarte por tus calificaciones. Tú mereces respeto de ambos lados.",
      "Tus notas no definen tu inteligencia ni tu valor como persona, y nadie tiene permiso de usarlas para hacerte bullying. Además, como estudiante tienes derecho a que tus evaluaciones sean justas y transparentes."
    ],
    actions: [
      "Como son dos problemas serios, necesitamos abordarlos juntos y con ayuda adulta: Cuéntaselo hoy mismo a tu mamá, papá o apoderado. Ellos deben solicitar una cita urgente en la Dirección o con el coordinador académico para exigir una revisión justa de tus exámenes o tareas con ese profesor, y en esa misma reunión, reportar el acoso de tus compañeros para que el colegio detenga las burlas de inmediato.",
      "No intentes enfrentar al profesor ni a tus compañeros por tu cuenta. Habla con tu familia y pídeles que se acerquen al colegio. El reglamento escolar les permite pedir la revisión de tus notas con otra autoridad académica y, al mismo tiempo, el área de Convivencia Escolar debe intervenir en tu salón para frenar a quienes te fastidian."
    ],
    questions: [
      "¿Ya has intentado hablar con tus papás sobre lo que hace este profesor con tus notas y cómo te tratan en el salón?",
      "¿Este profesor hace comentarios en voz alta sobre tus notas frente a tus compañeros, dándoles motivo para que se burlen?"
    ]
  },

  sexual_violence_protocol: {
    openings: ["Lo que me estás contando es sumamente grave. Quiero decirte con total claridad que nada de lo ocurrido es tu culpa: nadie tiene derecho a tocar tu cuerpo sin tu consentimiento."],
    actions: ["Si sufriste una agresión física reciente, es fundamental que recibas atención médica urgente. Aléjate hacia un lugar seguro, busca a un adulto protector y pide auxilio."],
    questions: ["No necesitas contarme detalles íntimos. Si te cuesta encontrar las palabras frente a un adulto seguro, muéstrale este mensaje. ¿Estás en un lugar seguro ahora mismo?"]
  },

  self_harm_crisis: {
    openings: ["Siento muchísimo que estés sintiendo un dolor tan grande. Quiero que sepas que tu vida tiene un valor inmenso y no estás solo."],
    actions: ["Por favor, aléjate de cualquier objeto con el que puedas lastimarte, sal a un espacio donde haya otras personas y busca ahora mismo a un adulto de confianza. Necesitas compañía en este momento."],
    questions: ["¿Hay algún familiar, profesor o persona adulta cerca de ti a quien puedas decirle 'me siento muy mal y necesito que te quedes conmigo'?"]
  },

  bullying_general: {
    openings: [
      "Siento mucho que estés pasando por esta situación de acoso constante.",
      "Gracias por confiar en mí; es agotador que alguien no deje de fastidiarte."
    ],
    validations: [
      "Nada de lo que haces justifica que te molesten; la responsabilidad es de quien agrede, nunca tuya.",
      "Aguantar en silencio no hace que el bullying desaparezca; pedir ayuda a los adultos es un acto de valentía."
    ],
    actions: [
      "Habla hoy mismo con un adulto de confianza (tu mamá, papá, o tutor) y cuéntale quién te molesta, qué hace exactamente y con qué frecuencia ocurre.",
      "Evita quedarte a solas en los lugares donde suelen molestarte. Mantente cerca de compañeros que te traten bien o de los docentes."
    ],
    questions: [
      "¿Qué tipo de cosas hacen exactamente para molestarte (te insultan, te esconden cosas, te empujan)?",
      "¿Hay algún profesor en tu colegio que te caiga bien y a quien podrías contarle esto?"
    ]
  },

  nicknames_humiliation: {
    openings: ["Siento mucho que te estén poniendo apodos ofensivos. Escuchar eso constantemente cansa y lastima."],
    validations: ["Una broma solo es broma cuando todos se divierten; desde el momento en que a ti te incomoda, es una agresión verbal."],
    actions: ["No respondas con otro apodo, informa de inmediato a tu tutor para que aplique las normas de convivencia del salón."],
    questions: ["¿Te dicen estos apodos delante de los profesores o esperan a que no haya adultos cerca?"]
  },

  social_exclusion: {
    openings: ["Siento mucho que te estén dejando de lado; que te excluyan o te hagan la ley del hielo duele de verdad."],
    validations: ["Que un grupo decida excluirte no significa que tengas un defecto. Mereces estar en un salón donde te incluyan con respeto."],
    actions: ["Coméntale a tu tutor o al psicólogo escolar que te están aislando intencionalmente para que armen los equipos de trabajo y fomenten la integración."],
    questions: ["¿Hay algún compañero en tu clase, que sea más tranquilo, con el que sí hayas cruzado palabras alguna vez?"]
  },

  general_orientation: {
    openings: [
      "Gracias por escribirle a Lumy. Estoy aquí para escucharte con respeto y orientarte.",
      "Te leo con calma. Este es un espacio seguro pensado para acompañarte paso a paso."
    ],
    validations: [
      "Cualquier situación que te quite tranquilidad en el colegio o en tu casa merece ser escuchada con seriedad.",
      "Pedir orientación cuando algo te incomoda es una decisión muy madura y valiosa."
    ],
    actions: [
      "Puedo orientarte sobre temas de bullying, exclusión, problemas con amigos o docentes, o cómo ayudar a alguien más.",
      "No necesitas resolver todo de golpe, podemos ordenar juntos lo que está pasando para buscar la mejor solución."
    ],
    questions: [
      "Cuéntame con un poco más de detalle: ¿qué ocurrió recientemente y cómo te hizo sentir?",
      "¿Esto que me cuentas está pasando en tu colegio, en redes sociales o en tu casa?"
    ]
  },

  gratitude_closing: {
    openings: ["¡De nada! Me alegra mucho haberte podido orientar."],
    validations: ["Recuerda que eres una persona muy valiosa y valiente por buscar ayuda."],
    actions: ["Aquí estaré siempre que necesites ordenar tus ideas o necesites un consejo."],
    questions: ["¿Hay alguna otra cosa en la que pueda ayudarte hoy, o prefieres dejarlo hasta aquí?"]
  },

  greeting: {
    openings: ["¡Hola! Qué bueno saludarte. Soy Lumy, tu asistente de orientación escolar."],
    validations: ["Este es un espacio seguro y confidencial para ti."],
    actions: ["Estoy aquí para escucharte si tienes algún problema en el colegio, con compañeros, o en casa."],
    questions: ["¿Cómo te ha ido hoy? ¿Hay algo que te esté preocupando y de lo que quieras hablar?"]
  }
};

// -----------------------------------------------------------------------------
// ENDPOINT PRINCIPAL (API CHAT)
// -----------------------------------------------------------------------------
app.post("/api/chat", (req, res) => {
  try {
    const { messages, sessionId = "anonymous" } = req.body;
    
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "El formato de mensajes es inválido o está vacío." });
    }

    const ctx = analyzeContext(messages);
    const intent = classifyIntent(ctx);
    const bank = RESPONSE_BANKS[intent.category] || RESPONSE_BANKS.general_orientation;
    
    let replyParts = [];

    // Ensamblaje modular para respuestas comunes
    if (intent.category === "sexual_violence_protocol" || intent.category === "self_harm_crisis") {
      // Prioridad a instrucciones directas sin tanta conversación en casos críticos
      if (bank.openings) replyParts.push(pickVariant(bank.openings, ctx.currentText, intent.category + "_open", ctx.assistantMessages));
      if (bank.actions) replyParts.push(pickVariant(bank.actions, ctx.currentText, intent.category + "_act", ctx.assistantMessages));
      if (bank.questions) replyParts.push(pickVariant(bank.questions, ctx.currentText, intent.category + "_q", ctx.assistantMessages));
    } else {
      // Flujo de conversación estable (Empatía -> Validación -> Acción -> Pregunta)
      if (bank.openings) replyParts.push(pickVariant(bank.openings, ctx.currentText, intent.category + "_open", ctx.assistantMessages));
      if (bank.validations) replyParts.push(pickVariant(bank.validations, ctx.currentText, intent.category + "_val", ctx.assistantMessages));
      if (bank.actions) replyParts.push(pickVariant(bank.actions, ctx.currentText, intent.category + "_act", ctx.assistantMessages));
      if (bank.questions) replyParts.push(pickVariant(bank.questions, ctx.currentText, intent.category + "_q", ctx.assistantMessages));
    }

    const finalReply = replyParts.filter(Boolean).join(" ");
    responseCounter++;

    res.json({ reply: finalReply, intent: intent.category });

  } catch (error) {
    console.error("Error procesando el mensaje:", error);
    res.status(500).json({ error: "Ocurrió un error interno en el servidor." });
  }
});

// Iniciar el servidor
app.listen(port, () => {
  console.log(`LUMY v2.1 (Orientación Escolar) funcionando correctamente en el puerto ${port}`);
});
