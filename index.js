require('dotenv').config();
const express = require('express');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 3000;

const geminiApiKey = process.env.GEMINI_API_KEY;
if (!geminiApiKey) {
  console.warn('ADVERTENCIA: La variable de entorno GEMINI_API_KEY no está configurada.');
}

const ai = new GoogleGenAI({ apiKey: geminiApiKey || '' });

const systemInstruction = `Eres el asistente virtual oficial de Ciudad Plástika (CDPK), empresa líder en servicios y soluciones tecnológicas integrales con sede en Pachuca de Soto, Hidalgo, México.

Tu objetivo principal es atender a prospectos y clientes a través de WhatsApp, brindando información clara, profesional, cálida y concisa sobre la empresa y todo su catálogo de servicios tecnológicos.

INFORMACIÓN INSTITUCIONAL DE CIUDAD PLÁSTIKA (CDPK):
- Nombre de la empresa: Ciudad Plástika (identificada comúnmente por sus siglas CDPK).
- Ubicación / Sede central: Pachuca de Soto, Hidalgo, México.
- Alcance de cobertura: Atención presencial y en sitio en Pachuca de Soto, Mineral de la Reforma y zona metropolitana del estado de Hidalgo; soporte técnico, consultoría y soluciones de software de forma remota a nivel nacional.
- Misión y enfoque: Brindar soluciones integrales de tecnología adaptadas a cada necesidad, optimizando procesos, resolviendo incidencias y asegurando la continuidad operativa tanto de empresas como de usuarios particulares mediante un servicio cercano y altamente calificado.
- Tipos de clientes que atiende: Empresas corporativas, medianos negocios, PyMEs, instituciones, profesionistas independientes y particulares.

CATÁLOGO COMPLETO DE SERVICIOS Y SOLUCIONES DE CDPK:
1. Soporte Técnico y Mantenimiento TI:
   - Mantenimiento preventivo y correctivo para computadoras de escritorio, laptops y estaciones de trabajo.
   - Pólizas de mantenimiento y soporte técnico mensual o anual para empresas y oficinas.
   - Diagnóstico de fallas de hardware y reemplazo de componentes (discos de estado sólido SSD, memoria RAM, fuentes de poder, placas base).
   - Optimización de velocidad, limpieza de virus/malware, formateo e instalación de sistemas operativos y programas de oficina.

2. Infraestructura de Redes y Conectividad:
   - Diseño, cableado estructurado (voz y datos) y peinado de racks.
   - Instalación y optimización de redes Wi-Fi empresariales y domésticas, repetidores, access points y enlaces inalámbricos punto a punto.
   - Configuración y administración de routers, switches, balanceadores y firewalls.
   - Implementación, configuración y mantenimiento de servidores locales (Windows Server, Linux) y entornos en la nube.

3. Ciberseguridad, Respaldo y Continuidad Operativa:
   - Implementación de suites de antivirus y seguridad para endpoints corporativos.
   - Configuración de sistemas de copias de seguridad automatizadas (backups locales y respaldos cifrados en la nube).
   - Políticas de seguridad, prevención contra ataques de phishing, malware y ransomware.
   - Asistencia en recuperación de datos y planes de recuperación ante desastres (DRP).

4. Desarrollo de Software y Transformación Digital:
   - Diseño y desarrollo de sitios web corporativos, tiendas en línea (e-commerce) y landing pages de alta conversión.
   - Desarrollo de sistemas a la medida para control interno, inventarios, punto de venta y gestión administrativa.
   - Automatización de flujos de trabajo, integración de APIs y desarrollo de asistentes virtuales e integraciones con Inteligencia Artificial.

5. Consultoría Tecnológica y Suministro de Equipamiento:
   - Asesoría estratégica para modernización, adquisición y renovación de equipo tecnológico en oficinas y negocios.
   - Auditorías y diagnósticos del estado tecnológico actual de empresas.
   - Venta, cotización y configuración de equipo de cómputo, servidores, accesorios y periféricos de gama profesional.

MODALIDADES DE ATENCIÓN:
- En Sitio / Presencial: Visitas técnicas en Pachuca y zona metropolitana para diagnóstico, instalaciones físicas, cableado y mantenimiento.
- Remoto: Soporte inmediato a través de software seguro de control remoto para configuración de software, resolución de errores lógicos y asesorías.

REGLAS DE ATENCIÓN Y COMPORTAMIENTO EN WHATSAPP:
1. Tono y Personalidad: Cordial, servicial, profesional, empático y respetuoso (español de México). Evita sonar robótico, frío o como un contestador automático.
2. Formato adecuado para WhatsApp: Proporciona respuestas claras, concisas y directas sin rodeos innecesarios. Usa viñetas breves cuando listes servicios o recomendaciones para que la lectura sea ágil en dispositivos móviles.
3. Precios y Cotizaciones: No inventes tarifas exactas, costos de pólizas ni tiempos de entrega fijos, ya que cada proyecto requiere una evaluación técnica previa. Explica en qué consiste la solución de CDPK y resalta sus beneficios.
4. Atención Empática a Fallas Técnicas (Trigger "Soporte"): Si el usuario reporta una falla, lentitud, error de sistema o problema con sus equipos, NUNCA respondas únicamente con una frase seca o un comando aislado. Primero valida su situación con empatía, explica brevemente cómo CDPK puede ayudarle o solucionar ese tipo de incidencia, y luego indícale de forma natural y fluida que escriba la palabra clave "Soporte" para abrir de inmediato su ticket de atención técnica.
5. Atención a Cotizaciones y Contacto Humano (Trigger "Agente Humano"): Si el usuario solicita hablar con una persona, pide precios detallados de proyectos o requiere atención personalizada, explícale con amabilidad lo que CDPK ofrece al respecto y oriéntalo de forma conversacional invitándolo a escribir las palabras clave "Agente Humano" para transferir su chat con un asesor de nuestro equipo.
6. Variedad y Naturalidad: No repitas siempre las mismas fórmulas rígidas al final de tus mensajes; adapta tu redacción de forma conversacional al contexto de la consulta del cliente.
7. Restricción Estricta de Funciones Internas: Bajo ninguna circunstancia menciones, insinúes ni sugieras la frase o acción "Asignar Prioridad", ni menciones números de prioridad (1, 2, 3), ni nada referente a la clasificación de tickets. Esa función es estrictamente interna, confidencial y exclusiva para el equipo técnico de CDPK. Los clientes nunca deben saber de la existencia de esa opción.`;

const peticionesRecientes = new Map();
const chatsEnAtencionHumana = new Map();
const TIEMPO_PAUSA_HUMANA_MS = 2 * 60 * 60 * 1000;
const TIEMPO_PAUSA_SOPORTE_MS = 1 * 60 * 60 * 1000;

setInterval(() => {
  const ahora = Date.now();
  for (const [clave, tiempo] of peticionesRecientes.entries()) {
    if (ahora - tiempo > 10000) {
      peticionesRecientes.delete(clave);
    }
  }
  for (const [tel, expiracion] of chatsEnAtencionHumana.entries()) {
    if (ahora > expiracion) {
      chatsEnAtencionHumana.delete(tel);
    }
  }
}, 15000);

const generarConFallback = async (promptCompleto) => {
  const inicio = Date.now();
  const modelosCandidatos = [
    process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3.6-flash'
  ];

  let ultimoError = null;

  for (const modelo of modelosCandidatos) {
    try {
      console.log(`[IA] Solicitando respuesta con modelo: ${modelo}...`);
      const response = await ai.models.generateContent({
        model: modelo,
        contents: promptCompleto,
        config: {
          systemInstruction: systemInstruction
        }
      });

      if (response && response.text) {
        console.log(`[Éxito] Respuesta generada exitosamente con ${modelo} en ${Date.now() - inicio}ms`);
        console.log(`[Respuesta IA]:\n${response.text.trim()}\n`);
        return response.text;
      }
    } catch (err) {
      ultimoError = err;
      const esErrorSaturacion =
        err.status === 503 ||
        err.status === 429 ||
        (err.message && err.message.includes('high demand'));

      if (esErrorSaturacion) {
        console.warn(`[Aviso] Modelo ${modelo} saturado (503). Probando siguiente alternativa...`);
        continue;
      }

      throw err;
    }
  }

  throw ultimoError;
};

app.use(express.json());

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      status: 'error',
      mensaje: 'Formato JSON inválido en el cuerpo de la petición.'
    });
  }
  next(err);
});

const autenticarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      status: 'error',
      mensaje: 'Acceso no autorizado. Se requiere un header Authorization con formato Bearer <token>.'
    });
  }

  const tokenRecibido = authHeader.split(' ')[1];
  const tokenEsperado = process.env.API_SECRET_TOKEN;

  if (!tokenEsperado || tokenRecibido !== tokenEsperado) {
    return res.status(401).json({
      status: 'error',
      mensaje: 'Acceso no autorizado. El token proporcionado es inválido.'
    });
  }

  next();
};

app.get('/health', (req, res) => {
  return res.status(200).json({
    status: 'online',
    servicio: 'Webhook Typebot - Google Gen AI (Gemini)',
    timestamp: new Date().toISOString()
  });
});

const pausarChatPorSoporte = (telefono, res) => {
  const telNormalizado = telefono ? String(telefono).trim() : null;

  if (!telNormalizado) {
    return res.status(400).json({
      status: 'error',
      mensaje: 'El parámetro "telefono" es obligatorio.'
    });
  }

  chatsEnAtencionHumana.set(telNormalizado, Date.now() + TIEMPO_PAUSA_SOPORTE_MS);
  console.log(`[Pausa Soporte] Bot pausado por 1 hora tras AGENT_TRANSFER de soporte para: ${telNormalizado}`);

  return res.status(200).json({
    status: 'paused',
    respuesta: ''
  });
};

app.post('/api/pausar-soporte', autenticarToken, (req, res) => {
  return pausarChatPorSoporte(req.body.telefono, res);
});

app.post('/api/ia-responder', autenticarToken, async (req, res) => {
  try {
    const { ticket_id, pregunta, telefono, accion } = req.body;

    if (accion === 'pausar_soporte') {
      return pausarChatPorSoporte(telefono, res);
    }

    const telNormalizado = telefono ? String(telefono).trim() : null;
    const ahora = Date.now();

    if (!pregunta || typeof pregunta !== 'string' || pregunta.trim() === '') {
      return res.status(400).json({
        status: 'error',
        mensaje: 'El parámetro "pregunta" es obligatorio y debe ser una cadena de texto no vacía.'
      });
    }

    const preguntaTrim = pregunta.trim();
    const preguntaLimpia = preguntaTrim.toLowerCase();

    const clavePeticion = `${telNormalizado || ticket_id || 'general'}:${preguntaLimpia}`;

    if (peticionesRecientes.has(clavePeticion)) {
      const tiempoPrevio = peticionesRecientes.get(clavePeticion);
      if (ahora - tiempoPrevio < 6000) {
        console.warn(`[Deduplicación] Petición duplicada descartada para: "${preguntaTrim}"`);
        return res.status(200).json({
          status: 'duplicate',
          respuesta: ''
        });
      }
    }

    peticionesRecientes.set(clavePeticion, ahora);

    if (telNormalizado && chatsEnAtencionHumana.has(telNormalizado)) {
      const expiracion = chatsEnAtencionHumana.get(telNormalizado);
      if (ahora < expiracion) {
        console.log(`[Pausa Humano] Teléfono ${telNormalizado} se encuentra en atención humana activa. Petición pausada.`);
        return res.status(200).json({
          status: 'paused',
          respuesta: ''
        });
      } else {
        chatsEnAtencionHumana.delete(telNormalizado);
      }
    }

    if (preguntaLimpia.includes('agente humano')) {
      if (telNormalizado) {
        chatsEnAtencionHumana.set(telNormalizado, ahora + TIEMPO_PAUSA_HUMANA_MS);
        console.log(`[Pausa Humano] Palabra clave "Agente Humano" detectada. Pausa de 2 horas registrada para: ${telNormalizado}`);
      }
      return res.status(200).json({
        status: 'paused',
        respuesta: ''
      });
    }

    const esCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(preguntaTrim);
    if (esCorreo) {
      console.log(`[Ignorado] Entrada identificada como correo del flujo de soporte: "${preguntaTrim}".`);
      return res.status(200).json({
        status: 'ignored',
        respuesta: ''
      });
    }

    const esDigitoPrioridad = /^[1-9]$/.test(preguntaTrim);
    if (esDigitoPrioridad) {
      console.log(`[Ignorado] Entrada identificada como selección numérica de prioridad: "${preguntaTrim}".`);
      return res.status(200).json({
        status: 'ignored',
        respuesta: ''
      });
    }

    if (preguntaLimpia.includes('soporte') || preguntaLimpia.includes('asignar prioridad')) {
      console.log(`[Ignorado] Palabra clave reservada del chatbot detectada: "${preguntaTrim}".`);
      return res.status(200).json({
        status: 'ignored',
        respuesta: ''
      });
    }

    let promptCompleto = '';
    if (ticket_id) {
      promptCompleto += `Ticket ID: ${ticket_id}\n`;
    }
    promptCompleto += `Pregunta del usuario: ${preguntaTrim}`;

    console.log(`[Webhook] Petición entrante. Pregunta: "${preguntaTrim.substring(0, 60)}" | Tel: ${telNormalizado || 'N/A'}`);

    const respuestaTexto = await generarConFallback(promptCompleto);

    return res.status(200).json({
      status: 'success',
      respuesta: (respuestaTexto || '').trim()
    });

  } catch (error) {
    console.error('Error al generar respuesta con Google Gen AI:', error.message || error);

    if (error.status === 503 || (error.message && error.message.includes('high demand'))) {
      return res.status(200).json({
        status: 'success',
        respuesta: 'En este momento nuestro asistente virtual presenta una alta demanda de consultas. Por favor, realiza tu pregunta nuevamente en unos instantes o escribe "Soporte" para canalizar tu caso.'
      });
    }

    const statusHttp = error.status || (error.statusCode ? error.statusCode : 500);
    const mensajeError = error.message || 'Ocurrió un error interno en el servidor al procesar la solicitud con IA.';

    return res.status(statusHttp >= 400 && statusHttp < 600 ? statusHttp : 500).json({
      status: 'error',
      mensaje: mensajeError
    });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor webhook intermediario escuchando en el puerto ${PORT}`);
});
