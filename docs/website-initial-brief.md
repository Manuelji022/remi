# Remi: brief inicial de la web

> Documento para diseño visual (mood board) y frontend. Mezcla datos confirmados con propuestas creativas. Las propuestas están marcadas como **[Propuesta]** y no son decisiones de marca cerradas.

## 1. Ficha del proyecto

| | |
|---|---|
| **Proyecto** | Remi: planificador de menús semanales con lista de la compra |
| **Tipo** | Side project que se lanzará al público más adelante |
| **Alcance del rediseño** | Landing + todas las pantallas de la app (auth, planner, IA, recetas, lista de la compra) |
| **Fecha del brief** | 2026-11-05 |
| **Estado de marca** | Sin logo ni paleta. Se parte de cero |
| **Concepto aprobado** | **La puerta de la nevera** |

## 2. Organización y propuesta

**Quién es.** Remi es una app web que planifica la comida y la cena de lunes a domingo y genera la lista de la compra a partir del menú.

**Por qué existe.** Su creador invertía demasiado tiempo cada semana en decidir el menú y hacer la lista de la compra. Remi existe para quitar ese trabajo.

**Qué ofrece** (confirmado en el producto actual):
- Menú de la **semana actual**, que es la vista por defecto, y planificación de la **siguiente**.
- **Generación con IA** del menú de la semana siguiente. Usa **solo las recetas propias** del usuario y nunca las inventa. Antes se confirma el horario de los 7 días.
- **Contexto de día**: oficina o comer fuera. Esa comida queda sin planificar a propósito.
- **Vista previa editable**: cambiar una comida, pedir otra propuesta y aceptar explícitamente.
- **Bloqueo** de semanas (actual y pasadas) manteniendo pulsado, para que nada se sobrescriba.
- **Lista de la compra** derivada del menú.
- Modo **invitado** (planner local, sin IA) y cuenta con login, registro, recuperación de contraseña y 2FA.

**Posicionamiento.** Remi no busca descubrir recetas nuevas ni dar variedad culinaria. Hace **el trabajo de planificar** con lo que tú ya cocinas, y tú solo das el visto bueno.

**Diferenciadores** (derivados del producto; no se han contrastado con la competencia):
1. Planifica con *tus* recetas, no con un catálogo ajeno.
2. Entiende la vida real: hay días de oficina y días en que comes fuera.
3. Control antes que automatismo: nada se guarda sin aceptarlo y los datos guardados son sagrados.
4. Del menú a la lista de la compra en un paso.

**Origen del nombre.** Es un guiño emocional a Remy, el pequeño cocinero de *Ratatouille*: alguien pequeño y amable que te ayuda en la cocina. **La identidad no debe usar nada de la película** (ratas, Pixar, París, gorro de chef con personaje). Solo se conserva el espíritu.

## 3. Audiencia y contexto de uso

- **Perfil:** personas que viven solas, parejas, familias y gente joven en general. Es un público amplio, sin nicho de edad marcado.
- **Necesidad principal:** dejar de pensar "¿qué comemos esta semana?" y tener la compra resuelta.
- **Dispositivos:** **mobile first**. La compra y los pedidos se hacen sobre todo desde el móvil. Desktop tiene que funcionar y verse bien.
- **Instalable:** se quiere una **PWA** (app web instalable).
- **Llegada:** boca a boca al principio. El primer contacto suele ser un enlace que pasa un amigo, así que la landing tiene que explicarse sola en segundos.
- **Accesibilidad:** no hay necesidades especiales declaradas. Aun así, el mínimo es **WCAG 2.2 AA**: contraste, zonas táctiles de al menos 44 px, teclado, foco visible y `prefers-reduced-motion`.
- **Idiomas:** español e inglés (ya implementado con rutas `/{locale}`).
- **Tema:** solo **modo claro** por ahora.

## 4. Competencia, inspiración y estado actual

### Competencia
El usuario no conoce apps similares. **[Hipótesis por investigar]** Referentes posibles: Mealime, Plan to Eat, Paprika y Bring! (listas de la compra). Conviene revisarlos antes de cerrar el mood board, sobre todo para no parecerse a ellos.

### Inspiración
Las dos webs se analizaron con navegador (capturas y estilos calculados):

**[maximatherapy.com](https://maximatherapy.com/)**
- Colores primarios vivos sobre crema: amarillo `#FDCB40`, naranja `#FD4401`, azul `#2668FD`, rosa `#FFCCCD`, verde `#00B351`, con fondos `#FFF2B7` / `#F3EFE0`.
- Ilustración de **formas geométricas planas con caritas**. Nubes hechas con círculos que cruzan la pantalla.
- **Tarjetas giradas y apiladas como cartas**, con esquinas muy redondeadas (≈24–48 px).
- Tipografía redondeada (ABC Diatype Rounded para texto, Robuck Rounded condensada para titulares).
- Navegación en píldora blanca flotante y CTA en píldora naranja.

**[mindmarket.com](https://mindmarket.com/)**
- Fondo crema `#F5F1E4`, texto en casi negro `#2C2E2A` (nunca negro puro), acentos verde `#8ED462`, amarillo `#F5E211`, azul `#2BA0FF` y coral `#FF705D`.
- **Personajes dibujados a mano**, con trazo negro suelto y relleno plano. Ilustraciones animadas con Rive.
- Titulares enormes con el espaciado entre letras apretado (Inter 500, ≈-0.06em) y copy muy corto: "No more chaos.", "One brief. One team."
- Animaciones con rebote (`cubic-bezier(0.17, 0.67, 0.3, 1.33)`) y bloques blancos sobre fondo crema.

**Qué atrae, según el usuario:** colores alegres, ilustración a mano, animaciones y sensación de juego. **Qué no se quiere:** mascota o personaje. Lo amable debe venir de los colores, las formas y el tono.

> Matiz importante: "colores claritos" significa **base crema luminosa con acentos vivos y alegres**, no una paleta pastel apagada (confirmado).

### App actual
- Es muy básica y mínima: está hecha para que funcione. **Se puede cambiar todo**, incluida la organización de las páginas.
- **Se conserva:** el gesto de *mantener pulsado* para bloquear y la sensación de "esto está a salvo".
- **Se cambia:** la animación del bloqueo.
- No hay analítica disponible.

## 5. Objetivos y experiencia

- **Objetivo del proyecto:** que Remi sea agradable, muy fácil de usar y, sobre todo, **que ahorre tiempo**. Debe estar listo para compartirse.
- **Sensación principal:** *"Uff, qué alivio, qué poco he tardado"*.
- **Acción principal en la app:** ver el menú de la **semana actual** y **generar el de la siguiente**.
- **Acción principal en la landing:** entender el flujo y empezar (crear cuenta o probar como invitado).
- **Estructura de la landing (confirmada):** una frase con gancho y, después, el flujo de cómo funciona la app.
- **Principios de experiencia:**
  1. Pocos pasos. Cada pantalla tiene una acción obvia.
  2. El trabajo pesado lo hace Remi y el usuario solo revisa.
  3. Tranquilidad: lo guardado nunca se pierde y siempre se ve qué está bloqueado.
  4. Sin jerga de IA. Textos cercanos y breves.

## 6. Dirección creativa

### Concepto: **La puerta de la nevera**

**Visión.** La puerta de la nevera es el sitio donde una casa decide qué come esa semana. Remi es esa puerta, pero ordenada: las comidas aparecen como notas sujetas con imanes, la lista de la compra es un papel listo para arrancar, y cuando algo está decidido, un imán lo sujeta en su sitio.

**Por qué encaja.**
- **Universal y doméstico:** sirve igual para quien vive solo que para una familia, sin depender de un personaje.
- **Hace visible el alivio:** la nevera vacía se llena sola en segundos. La IA se muestra como un resultado tangible, no como magia abstracta.
- **Da sentido al bloqueo:** "esto está a salvo" se convierte en un gesto físico (el imán que hace *clac*). Así se conserva el gesto de mantener pulsado y se cambia su animación.
- **Recoge lo que gusta de las referencias:** tarjetas torcidas y apiladas (Maxima), garabatos a mano (Mindmarket), crema con acentos vivos y movimiento con rebote.
- **Equilibrio:** la nevera es un desorden simpático, pero Remi pone orden. **La parte funcional debe estar ordenada y alineada; el juego va en los bordes, los gestos y los momentos de logro.**

**Palabras clave:** imán · nota pegada · *clac* · crema · garabato · alivio · a mano · ordenado · semana resuelta · ligero.

### Expresión visual y de experiencia

**Imágenes e ilustración** [Propuesta]
- Ilustración a mano de **objetos de cocina y de nevera**, no de personas: imanes con formas de comida (tomate, limón, aguacate, huevo), notas adhesivas, cinta washi, un ticket de compra, una cuchara de madera o una olla con vapor hecho con un garabato.
- Trazo de línea suelto con relleno plano y algún pequeño desajuste a propósito entre trazo y relleno, como en Mindmarket.
- Sin caritas ni personajes, según la preferencia de "sin mascota". Como mucho, un garabato expresivo puntual: vapor, chispas o un tic de "hecho".
- **Nada de fotografía de stock de comida.** La comida se representa con el nombre de la receta y un icono o imán dibujado.

**Color** [Propuesta, pendiente de validar contraste]
| Rol | Idea | Hex de partida |
|---|---|---|
| Fondo base | Crema "puerta de nevera" | `#FBF5E8` |
| Superficie | Blanco papel (notas y tarjetas) | `#FFFFFF` |
| Tinta | Casi negro cálido para texto | `#2B2A26` |
| Acento principal (acción) | Tomate | `#FF5A36` |
| Acento 2 | Amarillo mantequilla (notas, resaltados) | `#FFC93C` |
| Acento 3 | Verde albahaca (lista de la compra, "hecho") | `#6CC46A` |
| Acento 4 | Azul imán (bloqueo, "a salvo") | `#3A7BFD` |
| Acento 5 | Rosa pomelo (fondos de sección) | `#FFC7C2` |

- Los acentos vivos sirven como **superficie y gesto** (imanes, notas, CTA, fondos de sección). El texto largo va siempre en tinta.
- Se puede asignar un color fijo a cada significado. Por ejemplo, el **azul siempre significa "bloqueado/a salvo"** y el **tomate, "acción principal"**.
- Hay que validar AA. El texto blanco sobre tomate o verde probablemente necesita una variante más oscura, o usar texto en tinta.

**Tipografía** [Propuesta para explorar]
- Titulares grandes, cálidos y con algo de redondez. Familias a explorar: *Bricolage Grotesque*, *Fredoka*, *Gochi Hand* (solo como acento) o una sans redondeada estilo *Diatype Rounded* si hay presupuesto.
- Texto y UI: una sans muy legible con buena personalidad (*Inter*, *DM Sans*, *Onest*) a tamaños generosos en móvil (≥16 px).
- Opcional: una **letra manuscrita como acento**, solo en notas y anotaciones ("¡hecho!", "esta semana"). Nunca para información importante.
- Titulares con el espaciado entre letras apretado y copy muy corto, como en Mindmarket.

**Composición y layout** [Propuesta]
- Base crema con **bloques papel blancos** de esquinas muy redondeadas (16–32 px). Botones en píldora.
- **Planner:** la semana es una puerta ordenada, con 7 días y 2 huecos cada uno (comida y cena). Cada comida es una nota con una rotación mínima (±1–2°) para dar vida, sin romper la lectura en columna.
- Los huecos sin planificar por oficina o comer fuera se ven como **notas distintas** (un tique de "fuera", un imán de maletín), no como vacíos ni como errores.
- **Móvil:** navegación inferior al alcance del pulgar y acción principal fija abajo ("Generar la semana que viene").
- **Desktop:** la semana completa a la vista como una puerta ancha, con la lista de la compra como panel lateral.
- Hay que dejar mucho aire. El orden se nota precisamente porque hay espacio.

**Movimiento e interacción** [Propuesta]
- **Bloqueo (gesto conservado, animación nueva):** al mantener pulsado, un imán baja poco a poco sobre la semana mientras se llena un anillo de progreso. Al completarse, hace *clac* con un pequeño rebote, la nota se endereza y vibra el móvil (en Android, `navigator.vibrate`). Al desbloquear, el imán se despega y sube.
- **Generar con IA:** se reparten notas en la puerta una a una, en cascada rápida, como cartas. Así el "se llena sola" sustituye al esqueleto gris de carga.
- **Aceptar la propuesta:** las notas se asientan y aparece un garabato de "¡hecho!". Es el momento *uff, qué alivio*.
- **Cambiar una comida:** la nota se gira como una carta y aparece otra.
- **Lista de la compra:** marcar un artículo lo tacha con un trazo a mano. Al completarla, el ticket se arranca.
- Curvas con rebote suave (tipo `cubic-bezier(0.17, 0.67, 0.3, 1.33)`) para los gestos, y salidas rápidas y sobrias. Las micro-interacciones duran entre 150 y 450 ms.
- Con `prefers-reduced-motion` se usan fundidos simples, sin rebotes ni cascadas.
- Las animaciones ilustradas complejas pueden explorarse con Rive o Lottie. Las de UI, con CSS.

**Tono de voz** [Propuesta]
- Cercano, breve, con humor suave y de tú a tú. Frases cortas con punto final, como en Mindmarket.
- Celebra el tiempo ahorrado y evita sermones de nutrición.
- Sin jerga de IA: nada de "nuestro algoritmo", "modelo" ni ✨. Mejor decir "Remi te propone…".
- Ideas de titular para la landing (por explorar):
  - "La nevera se llena sola."
  - "El menú de la semana, en lo que tardas en hacer un café."
  - "Deja de pensar qué comer."
  - "Tus recetas. Tu semana. Hecha."

### Ideas para el mood board
1. Puertas de nevera reales llenas de imanes, notas y dibujos: buscar el desorden simpático.
2. Imanes de cerámica o fieltro con forma de comida, sus colores y su volumen plano.
3. Notas adhesivas, cinta washi y tickets de supermercado arrancados: textura de papel y bordes.
4. Ilustración editorial de objetos de cocina con trazo suelto y relleno desajustado.
5. Tipografías redondeadas o con mucha personalidad en titulares grandes.
6. Micro-interacciones de "snap" magnético y de cartas repartidas (referencias de motion en Dribbble o Rive).
7. Paletas con crema dominante y 4–5 acentos primarios vivos.
8. Interfaces de listas que se tachan a mano.

### Qué evitar
- Cualquier referencia a *Ratatouille* o Pixar: ratas, el personaje, su estética o París.
- Mascota o personaje protagonista.
- Fotografía de stock de comida y estética de "app de recetas" (Instagram foodie).
- Clichés de IA: degradados morados, destellos ✨, robots, "magia".
- Paleta pastel apagada o grisácea. Negro puro.
- Una nevera literal y recargada: que el juego no ensucie la parte funcional ni la lectura del menú.
- Rotaciones o animaciones que dificulten leer, tocar o comparar días.
- Tono infantil (el público son adultos jóvenes, parejas y familias) o tono de dieta o culpa.

## 7. Arquitectura de información y páginas

Se pueden reorganizar libremente; lo que manda es la experiencia del usuario.

**Existentes (confirmadas):**
1. **Landing**: frase con gancho, flujo de cómo funciona y CTA.
2. **Auth**: iniciar sesión, registro, recuperar contraseña, restablecer contraseña y 2FA.
3. **Planner semanal**: semana actual por defecto, semana siguiente, contexto de día y bloqueo.
4. **Flujo de IA**: comprobación de recetas, diálogo de horario de 7 días, propuesta en vista previa, cambiar comida, otra propuesta, aceptar y tour de primera vez.
5. **Recetas**: recetas propias, con nombre, ingredientes y tipo (comida o cena).
6. **Lista de la compra**.

**Flujo propuesto para la landing** [Propuesta]
1. Hero: titular + ilustración de la nevera llenándose + CTA "Empezar" + secundario "Probar sin cuenta" (modo invitado).
2. "Cómo funciona" en 4 pasos, cada uno con su imán o nota:
   1. Guarda las recetas que ya cocinas.
   2. Dile a Remi cómo es tu semana (oficina, comer fuera).
   3. Remi te propone la semana. Cambia lo que no te guste.
   4. La lista de la compra sale sola.
3. Momento de alivio: "Lo que antes te llevaba una tarde, ahora un café".
4. Tranquilidad: "Nada se guarda sin tu OK" y "Bloquea tu semana".
5. CTA final + "Instálala en tu móvil".

**Páginas a valorar** [Propuesta; decisión pendiente]
- Ajustes / perfil (idioma, cuenta, 2FA).
- Legal: privacidad, cookies y términos (necesarias para un lanzamiento público).
- 404 con personalidad ("Esta nota se ha caído de la nevera").
- Pantalla sin conexión para la PWA.

## 8. Requisitos funcionales y técnicos

- **Stack (ya definido):** TanStack Start (React 19), TanStack Router y Query, Vite, Nitro y Postgres. Este brief no cambia el stack.
- **Hosting:** Vercel. **Dominio:** pendiente.
- **Idiomas:** es / en. Todos los textos nuevos, incluidas las ilustraciones con texto, deben poder traducirse.
- **PWA:**
  - Web App Manifest con nombre, iconos (incluido maskable), `theme_color` y `background_color` en crema, y pantalla de inicio coherente con la marca.
  - Service worker con, como mínimo, la carcasa de la app en caché.
  - **[Propuesta]** Lista de la compra y menú de la semana disponibles **sin conexión**, porque en el supermercado la cobertura falla.
  - Invitación a instalar discreta y en el momento adecuado (por ejemplo, después de aceptar el primer menú), sin interrumpir.
- **Mobile first:** zonas táctiles ≥44 px, acciones principales al alcance del pulgar y respeto de las safe areas (`env(safe-area-inset-*)`).
- **Gesto de bloqueo:** debe tener una alternativa accesible para teclado y lector de pantalla, y feedback háptico cuando el dispositivo lo permita.
- **Movimiento:** respetar `prefers-reduced-motion`. Las ilustraciones animadas no pueden bloquear la carga ni empeorar el LCP en móvil.
- **Tema:** solo modo claro. Los colores se definen como tokens para poder añadir modo oscuro más adelante.
- **CMS:** no hace falta. **Integraciones nuevas:** ninguna.
- **Analítica:** no existe. **[Pendiente]** Decidir si se quiere medir algo, por ejemplo el tiempo hasta aceptar el menú, que es la métrica directa del "alivio".

## 9. Calendario, restricciones y entregables

- **Fecha límite:** ninguna.
- **Restricciones:** side project sin presupuesto declarado para ilustración ni tipografías de pago. No se puede usar propiedad intelectual de Pixar.
- **Entregables esperados de diseño:**
  1. Mood board del territorio "La puerta de la nevera".
  2. Paleta y tipografía validadas (con contraste AA).
  3. Logo / wordmark de Remi.
  4. Sistema de ilustración: set de imanes, notas y garabatos.
  5. Diseño de la landing y de las pantallas clave en móvil y desktop.
  6. Especificación de las micro-interacciones: bloqueo, generar, aceptar y tachar.
  7. Iconos y splash de la PWA.

## 10. Preguntas abiertas y decisiones pendientes

| # | Tema | Estado |
|---|---|---|
| 1 | Comprobar que "Remi" está disponible como marca y dominio en los mercados de lanzamiento | Pendiente |
| 2 | Logo: ¿wordmark solo o wordmark + imán o símbolo? | Pendiente |
| 3 | Ilustración: ¿la hace el propio autor, se encarga o se usa un set base adaptado? | Pendiente |
| 4 | Tipografías: ¿solo gratuitas (Google Fonts) o se admite alguna de pago? | Pendiente |
| 5 | Paleta: validar contrastes y elegir un acento principal definitivo | Propuesta |
| 6 | Titular de la landing: elegir entre las opciones o crear uno nuevo | Propuesta |
| 7 | ¿Lista de la compra y menú disponibles sin conexión? | Propuesta, pendiente de aprobar |
| 8 | Páginas nuevas: ajustes, legal, 404 y sin conexión | Pendiente |
| 9 | ¿Sonido en el *clac* del imán? (recomendado: no, o desactivado por defecto) | Pendiente |
| 10 | Revisar competidores (Mealime, Plan to Eat, Bring!…) para diferenciarse | Hipótesis por investigar |
| 11 | Analítica mínima y métrica de "tiempo hasta aceptar el menú" | Pendiente |
| 12 | Monetización futura: puede afectar a la landing (precios) | No tratado |

**Supuestos de este brief**
- La lista de la compra sigue saliendo automáticamente del menú, como ahora.
- El modo invitado sigue existiendo y puede usarse como CTA secundario en la landing.
- El tono es español neutro y cercano (tuteo). El inglés seguirá el mismo registro.
