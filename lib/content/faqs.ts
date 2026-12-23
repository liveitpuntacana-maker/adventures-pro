import type { AppLocale } from "@/i18n/routing";

export type FaqLinkKey =
  | "whatsapp"
  | "email"
  | "privateExcursion"
  | "destinations"
  | "cancellationPolicy";

export type FaqItem = {
  question: string;
  /** Plain-text paragraphs. Use {whatsapp} {email} {privateExcursion} {destinations} {cancellationPolicy} for links. */
  answer: string[];
  /** Link a phrase inside the question, used on FAQ 22. */
  questionLink?: { label: string; key: FaqLinkKey };
};

export type FaqSection = {
  title: string;
  items: FaqItem[];
};

const en: FaqSection[] = [
  {
    title: "About Adventures Finder",
    items: [
      {
        question: "Is Adventures Finder a local company in Punta Cana?",
        answer: [
          "Yes. Adventures Finder is a tour operator, travel agency and destination management company based in Bávaro, Punta Cana. We’ve been in business for eight years. Our team has over 20 years of industry experience, including more than 15 years in Punta Cana.",
        ],
      },
      {
        question: "Is Adventures Finder licensed?",
        answer: [
          "Yes. We operate under tourism license AV-AMTE-1101-04102, issued by the Dominican Republic’s Ministry of Tourism (MITUR).",
        ],
      },
      {
        question: "Can I visit your office without an appointment?",
        answer: [
          "Yes. We welcome visitors every day from 9:00 AM to 6:00 PM at Plaza Cueva Taina, Local B2, Avenida Estados Unidos, Bávaro, Punta Cana.",
        ],
      },
      {
        question: "Which languages does your team speak?",
        answer: [
          "Our reservations team can assist you in English, Spanish, French, Italian and Russian. If you need a guide in a particular language, please ask us to check your chosen date.",
        ],
      },
      {
        question: "How can I reach the team?",
        answer: [
          "Message us on WhatsApp at {whatsapp} daily from 6:30 AM to 9:00 PM or email {email}. All hours are local to Punta Cana. Emergency assistance for existing bookings is available 24 hours a day, seven days a week.",
        ],
      },
    ],
  },
  {
    title: "Reservations and Payments",
    items: [
      {
        question: "Can I book directly with a local agency in Punta Cana?",
        answer: [
          "Yes. Book with Adventures Finder on our website, through WhatsApp or at our office in Bávaro. We can help you compare excursions and arrange pickup.",
        ],
      },
      {
        question: "How do I book online?",
        answer: [
          "Choose your excursion, date and departure time. Select the tickets or vehicle you need, enter your accommodation and contact details, then review the total and pay.",
        ],
      },
      {
        question: "Can I reserve through WhatsApp?",
        answer: [
          "Yes. Send us your excursion, travel date, hotel and group size. We’ll check availability and send you a secure payment link. A 6% processing fee applies to payments made through that link.",
        ],
      },
      {
        question: "Which payment methods do you accept?",
        answer: [
          "We accept credit cards and bank transfers. Transfers can take up to five business days to process. Cash payments are available in advance for private tours and groups of 11 or more.",
        ],
      },
      {
        question: "Do I have to pay in full when I book?",
        answer: [
          "Standard online reservations require full payment. For any private tour or a group of 11 or more, you can reserve with a 50% deposit. The balance is due at least 48 hours before departure.",
        ],
      },
      {
        question: "Can I pay on the day of the excursion?",
        answer: [
          "No. Please complete payment in advance by the deadline for your booking, including any cash balance.",
        ],
      },
      {
        question: "Are taxes and fees included in the price?",
        answer: [
          "Advertised prices include taxes. The website shows the booking fee separately before payment. Payment links carry a 6% processing fee. Payments at our office have no additional fee.",
        ],
      },
      {
        question: "When will I receive confirmation?",
        answer: [
          "Once your online payment succeeds, your booking is confirmed immediately. We’ll email your reservation details and booking reference.",
        ],
      },
      {
        question: "What if my confirmation email doesn’t arrive?",
        answer: [
          "Check your spam folder and the email address you entered. Before paying again, contact us with your name, tour and date so we can locate your booking.",
        ],
      },
    ],
  },
  {
    title: "Transportation and Hotel Pickup",
    items: [
      {
        question: "Is round trip transportation included?",
        answer: [
          "Yes. All our excursions include pickup and return transportation. We’ll confirm where to meet your driver for your accommodation.",
        ],
      },
      {
        question: "Is there an extra fee for pickup in Cap Cana, Uvero Alto or Miches?",
        answer: ["No. There is no additional charge for standard pickup in these areas."],
      },
      {
        question: "Can you pick me up at an Airbnb, apartment or private villa?",
        answer: [
          "Yes. Send us the property name, full address and location pin so we can coordinate pickup. If the address is missing from the booking list, contact us before selecting a location.",
        ],
      },
      {
        question: "When will I receive my exact pickup time?",
        answer: [
          "We’ll send your pickup time 24 hours before the excursion. The activity start time shown online may differ from the time your driver collects you.",
        ],
      },
      {
        question: "Where should I meet my driver?",
        answer: [
          "Check your pickup message. Some resorts use the main lobby, while others use a separate entrance or an excursion meeting point. If your resort has several sections, give us the full name of yours.",
        ],
      },
      {
        question: "How long will the driver wait?",
        answer: [
          "Your driver will wait up to 10 minutes at the confirmed pickup point. If you can’t find the driver, contact us immediately. Missing the pickup window counts as a no show and no refund is issued.",
        ],
      },
      {
        question: "Can I arrange private transportation?",
        answer: [
          "Yes. Private transportation is available for an additional charge. Send us your location, date and number of passengers for a quote.",
        ],
      },
    ],
  },
  {
    title: "Tours and Experiences",
    items: [
      {
        question: "Can I book a private excursion in Punta Cana?",
        questionLink: { label: "private excursion", key: "privateExcursion" },
        answer: [
          "Yes. Tell us your preferred date, hotel, number of guests and what you’d like to do. We’ll put together a quote and explain what the price covers.",
        ],
      },
      {
        question: "Do you arrange excursions for large groups?",
        answer: [
          "Yes. We arrange outings for weddings, family reunions, incentive trips and corporate events. Groups of 11 or more can reserve with a 50% deposit. The balance is due at least 48 hours before departure.",
        ],
      },
      {
        question: "Which excursions are suitable for children?",
        answer: [
          "Age limits and child fares vary by activity. Send us your children’s ages on the tour date and the excursions you’re considering. We’ll help you check which options fit your family.",
        ],
      },
      {
        question: "Are meals and drinks included?",
        answer: [
          "It depends on the excursion. Check the What’s Included section of your tour page. If you have a dietary requirement, contact us before booking.",
        ],
      },
      {
        question: "Can I choose the language of my guided tour?",
        answer: [
          "Guide languages depend on the activity and date. Let us know your preferred language before you book so we can check availability.",
        ],
      },
      {
        question: "Do you offer tours outside Punta Cana?",
        answer: [
          "Yes. We’re based in Punta Cana and offer excursions across the {destinations}. Tell us where you’ll be staying so we can help you choose a trip that fits your schedule.",
        ],
      },
    ],
  },
  {
    title: "Cancellations, Changes and Refunds",
    items: [
      {
        question: "How much notice do I need to cancel?",
        answer: [
          "Standard excursions require at least 24 hours’ notice. Private tours and groups of 11 or more require at least 48 hours. We count back from your scheduled departure. If you cancel by the deadline, we refund the excursion cost excluding taxes and booking fees. Late cancellations are nonrefundable, subject to the illness policy below. {cancellationPolicy}",
        ],
      },
      {
        question: "Can I change my date free of charge?",
        answer: [
          "Yes, subject to availability. Contact us at least 24 hours before a standard excursion or at least 48 hours before a private tour or an excursion for 11 or more guests.",
        ],
      },
      {
        question: "When will my refund appear in my account?",
        answer: [
          "We process approved refunds immediately. Our local bank takes 24 to 72 hours to release the funds. After that, your financial institution determines when you’ll see the credit.",
        ],
      },
      {
        question: "Are taxes and booking fees refunded if I cancel?",
        answer: [
          "No. When you cancel, taxes and booking fees are nonrefundable. The booking fee is also called a processing fee.",
        ],
      },
      {
        question: "What happens if Adventures Finder cancels because of weather?",
        answer: [
          "You can choose a new date or receive a full refund. If rain is forecast, contact us to check the status of your tour before changing your plans.",
        ],
      },
      {
        question: "What if I miss my excursion or become ill that day?",
        answer: [
          "Missing the confirmed pickup window counts as a no show and no refund is issued. If illness prevents you from attending, contact us promptly. A valid medical report is required to qualify for an illness refund. Without it, the standard cancellation conditions apply.",
        ],
      },
    ],
  },
  {
    title: "Safety and Travel Requirements",
    items: [
      {
        question: "Is travel insurance required?",
        answer: [
          "No. We strongly recommend travel insurance that covers medical emergencies, cancellations and unexpected expenses during your trip.",
        ],
      },
      {
        question: "Are there any restrictions on who can participate?",
        answer: [
          "Some activities have age, height, weight or mobility requirements. Check the individual tour page and contact us before booking if you have questions about the activity.",
        ],
      },
      {
        question: "What if I need urgent help with an existing booking?",
        answer: [
          "Our team is available around the clock for emergencies involving existing reservations. Keep your booking reference handy. For immediate medical or safety emergencies, contact local emergency services first.",
        ],
      },
    ],
  },
];

const es: FaqSection[] = [
  {
    title: "Sobre Adventures Finder",
    items: [
      {
        question: "¿Adventures Finder es una empresa local en Punta Cana?",
        answer: [
          "Sí. Adventures Finder es un operador turístico, agencia de viajes y empresa de gestión de destinos con sede en Bávaro, Punta Cana. Llevamos ocho años en el negocio. Nuestro equipo tiene más de 20 años de experiencia en la industria, incluidos más de 15 años en Punta Cana.",
        ],
      },
      {
        question: "¿Adventures Finder tiene licencia?",
        answer: [
          "Sí. Operamos con la licencia de turismo AV-AMTE-1101-04102, emitida por el Ministerio de Turismo de la República Dominicana (MITUR).",
        ],
      },
      {
        question: "¿Puedo visitar su oficina sin cita?",
        answer: [
          "Sí. Recibimos visitas todos los días de 9:00 AM a 6:00 PM en Plaza Cueva Taina, Local B2, Avenida Estados Unidos, Bávaro, Punta Cana.",
        ],
      },
      {
        question: "¿Qué idiomas habla su equipo?",
        answer: [
          "Nuestro equipo de reservas puede atenderte en inglés, español, francés, italiano y ruso. Si necesitas un guía en un idioma concreto, pídenos que lo comprobemos para la fecha elegida.",
        ],
      },
      {
        question: "¿Cómo puedo contactar al equipo?",
        answer: [
          "Escríbenos por WhatsApp al {whatsapp} todos los días de 6:30 AM a 9:00 PM o al correo {email}. Todos los horarios son locales de Punta Cana. La asistencia de emergencia para reservas existentes está disponible las 24 horas, los siete días de la semana.",
        ],
      },
    ],
  },
  {
    title: "Reservas y pagos",
    items: [
      {
        question: "¿Puedo reservar directamente con una agencia local en Punta Cana?",
        answer: [
          "Sí. Reserva con Adventures Finder en nuestra web, por WhatsApp o en nuestra oficina de Bávaro. Podemos ayudarte a comparar excursiones y organizar la recogida.",
        ],
      },
      {
        question: "¿Cómo reservo en línea?",
        answer: [
          "Elige tu excursión, la fecha y la hora de salida. Selecciona los tickets o el vehículo que necesitas, introduce tu alojamiento y tus datos de contacto, revisa el total y paga.",
        ],
      },
      {
        question: "¿Puedo reservar por WhatsApp?",
        answer: [
          "Sí. Envíanos la excursión, la fecha del viaje, el hotel y el tamaño del grupo. Comprobaremos la disponibilidad y te enviaremos un enlace de pago seguro. Los pagos hechos con ese enlace tienen un cargo de procesamiento del 6%.",
        ],
      },
      {
        question: "¿Qué métodos de pago aceptan?",
        answer: [
          "Aceptamos tarjetas de crédito y transferencias bancarias. Las transferencias pueden tardar hasta cinco días hábiles en procesarse. El pago en efectivo está disponible por adelantado para tours privados y grupos de 11 personas o más.",
        ],
      },
      {
        question: "¿Tengo que pagar el total al reservar?",
        answer: [
          "Las reservas estándar en línea requieren el pago completo. Para cualquier tour privado o un grupo de 11 personas o más, puedes reservar con un depósito del 50%. El saldo se paga al menos 48 horas antes de la salida.",
        ],
      },
      {
        question: "¿Puedo pagar el día de la excursión?",
        answer: [
          "No. Completa el pago por adelantado, antes de la fecha límite de tu reserva, incluido cualquier saldo en efectivo.",
        ],
      },
      {
        question: "¿Los impuestos y cargos están incluidos en el precio?",
        answer: [
          "Los precios anunciados incluyen impuestos. La web muestra el cargo de reserva por separado antes del pago. Los enlaces de pago tienen un cargo de procesamiento del 6%. Los pagos en nuestra oficina no tienen cargo adicional.",
        ],
      },
      {
        question: "¿Cuándo recibiré la confirmación?",
        answer: [
          "Cuando el pago en línea se completa, tu reserva queda confirmada de inmediato. Te enviaremos por correo los detalles de la reserva y el número de referencia.",
        ],
      },
      {
        question: "¿Qué pasa si no llega el correo de confirmación?",
        answer: [
          "Revisa la carpeta de spam y el correo que introdujiste. Antes de pagar otra vez, contáctanos con tu nombre, el tour y la fecha para localizar tu reserva.",
        ],
      },
    ],
  },
  {
    title: "Transporte y recogida en el hotel",
    items: [
      {
        question: "¿El transporte de ida y vuelta está incluido?",
        answer: [
          "Sí. Todas nuestras excursiones incluyen recogida y transporte de regreso. Te confirmaremos dónde encontrarte con el conductor según tu alojamiento.",
        ],
      },
      {
        question: "¿Hay un cargo extra por recogida en Cap Cana, Uvero Alto o Miches?",
        answer: ["No. No hay cargo adicional por la recogida estándar en estas zonas."],
      },
      {
        question: "¿Pueden recogerme en un Airbnb, apartamento o villa privada?",
        answer: [
          "Sí. Envíanos el nombre de la propiedad, la dirección completa y el pin de ubicación para coordinar la recogida. Si la dirección no aparece en la lista de la reserva, contáctanos antes de elegir una ubicación.",
        ],
      },
      {
        question: "¿Cuándo recibiré la hora exacta de recogida?",
        answer: [
          "Te enviaremos la hora de recogida 24 horas antes de la excursión. La hora de inicio de la actividad que aparece en línea puede ser distinta de la hora en que te recoge el conductor.",
        ],
      },
      {
        question: "¿Dónde debo encontrarme con el conductor?",
        answer: [
          "Revisa el mensaje de recogida. Algunos resorts usan el lobby principal y otros una entrada aparte o un punto de encuentro de excursiones. Si tu resort tiene varias secciones, indícanos el nombre completo de la tuya.",
        ],
      },
      {
        question: "¿Cuánto tiempo espera el conductor?",
        answer: [
          "El conductor espera hasta 10 minutos en el punto de recogida confirmado. Si no encuentras al conductor, contáctanos de inmediato. Perder la ventana de recogida cuenta como no show y no se emite reembolso.",
        ],
      },
      {
        question: "¿Puedo organizar transporte privado?",
        answer: [
          "Sí. El transporte privado está disponible con un cargo adicional. Envíanos tu ubicación, la fecha y el número de pasajeros para una cotización.",
        ],
      },
    ],
  },
  {
    title: "Tours y experiencias",
    items: [
      {
        question: "¿Puedo reservar una excursión privada en Punta Cana?",
        questionLink: { label: "excursión privada", key: "privateExcursion" },
        answer: [
          "Sí. Dinos la fecha que prefieres, el hotel, el número de huéspedes y lo que te gustaría hacer. Prepararemos una cotización y te explicaremos qué cubre el precio.",
        ],
      },
      {
        question: "¿Organizan excursiones para grupos grandes?",
        answer: [
          "Sí. Organizamos salidas para bodas, reuniones familiares, viajes de incentivo y eventos corporativos. Los grupos de 11 personas o más pueden reservar con un depósito del 50%. El saldo se paga al menos 48 horas antes de la salida.",
        ],
      },
      {
        question: "¿Qué excursiones son adecuadas para niños?",
        answer: [
          "Los límites de edad y las tarifas infantiles varían según la actividad. Envíanos las edades de los niños en la fecha del tour y las excursiones que estás considerando. Te ayudaremos a ver qué opciones encajan con tu familia.",
        ],
      },
      {
        question: "¿Las comidas y bebidas están incluidas?",
        answer: [
          "Depende de la excursión. Revisa la sección Qué incluye de la página del tour. Si tienes un requisito alimentario, contáctanos antes de reservar.",
        ],
      },
      {
        question: "¿Puedo elegir el idioma de mi tour guiado?",
        answer: [
          "Los idiomas del guía dependen de la actividad y de la fecha. Dinos el idioma que prefieres antes de reservar para comprobar la disponibilidad.",
        ],
      },
      {
        question: "¿Ofrecen tours fuera de Punta Cana?",
        answer: [
          "Sí. Estamos en Punta Cana y ofrecemos excursiones por toda la {destinations}. Dinos dónde te alojarás para ayudarte a elegir un viaje que encaje con tu horario.",
        ],
      },
    ],
  },
  {
    title: "Cancelaciones, cambios y reembolsos",
    items: [
      {
        question: "¿Con cuánta antelación debo cancelar?",
        answer: [
          "Las excursiones estándar requieren al menos 24 horas de antelación. Los tours privados y los grupos de 11 personas o más requieren al menos 48 horas. Contamos hacia atrás desde la hora de salida programada. Si cancelas dentro del plazo, reembolsamos el costo de la excursión, sin incluir impuestos ni cargos de reserva. Las cancelaciones tardías no son reembolsables, salvo la política de enfermedad que aparece más abajo. {cancellationPolicy}",
        ],
      },
      {
        question: "¿Puedo cambiar la fecha sin costo?",
        answer: [
          "Sí, sujeto a disponibilidad. Contáctanos al menos 24 horas antes de una excursión estándar o al menos 48 horas antes de un tour privado o de una excursión para 11 huéspedes o más.",
        ],
      },
      {
        question: "¿Cuándo aparecerá el reembolso en mi cuenta?",
        answer: [
          "Procesamos los reembolsos aprobados de inmediato. Nuestro banco local tarda de 24 a 72 horas en liberar los fondos. Después, tu entidad financiera determina cuándo verás el crédito.",
        ],
      },
      {
        question: "¿Se reembolsan los impuestos y los cargos de reserva si cancelo?",
        answer: [
          "No. Cuando cancelas, los impuestos y los cargos de reserva no son reembolsables. El cargo de reserva también se llama cargo de procesamiento.",
        ],
      },
      {
        question: "¿Qué pasa si Adventures Finder cancela por el clima?",
        answer: [
          "Puedes elegir una nueva fecha o recibir un reembolso completo. Si se pronostica lluvia, contáctanos para comprobar el estado de tu tour antes de cambiar tus planes.",
        ],
      },
      {
        question: "¿Qué pasa si pierdo la excursión o me enfermo ese día?",
        answer: [
          "Perder la ventana de recogida confirmada cuenta como no show y no se emite reembolso. Si una enfermedad te impide asistir, contáctanos cuanto antes. Se requiere un informe médico válido para optar a un reembolso por enfermedad. Sin él, se aplican las condiciones estándar de cancelación.",
        ],
      },
    ],
  },
  {
    title: "Seguridad y requisitos de viaje",
    items: [
      {
        question: "¿El seguro de viaje es obligatorio?",
        answer: [
          "No. Recomendamos encarecidamente un seguro de viaje que cubra emergencias médicas, cancelaciones y gastos imprevistos durante tu viaje.",
        ],
      },
      {
        question: "¿Hay restricciones sobre quién puede participar?",
        answer: [
          "Algunas actividades tienen requisitos de edad, altura, peso o movilidad. Revisa la página de cada tour y contáctanos antes de reservar si tienes dudas sobre la actividad.",
        ],
      },
      {
        question: "¿Qué hago si necesito ayuda urgente con una reserva existente?",
        answer: [
          "Nuestro equipo está disponible a cualquier hora para emergencias de reservas existentes. Ten a mano tu número de referencia. Para emergencias médicas o de seguridad inmediatas, contacta primero a los servicios locales de emergencia.",
        ],
      },
    ],
  },
];

const fr: FaqSection[] = [
  {
    title: "À propos d’Adventures Finder",
    items: [
      {
        question: "Adventures Finder est-elle une entreprise locale à Punta Cana ?",
        answer: [
          "Oui. Adventures Finder est un tour-opérateur, une agence de voyages et une société de gestion de destination basée à Bávaro, Punta Cana. Nous sommes en activité depuis huit ans. Notre équipe cumule plus de 20 ans d’expérience dans le secteur, dont plus de 15 ans à Punta Cana.",
        ],
      },
      {
        question: "Adventures Finder est-elle agréée ?",
        answer: [
          "Oui. Nous opérons sous la licence de tourisme AV-AMTE-1101-04102, délivrée par le ministère du Tourisme de la République dominicaine (MITUR).",
        ],
      },
      {
        question: "Puis-je visiter votre bureau sans rendez-vous ?",
        answer: [
          "Oui. Nous accueillons les visiteurs tous les jours de 9 h 00 à 18 h 00 à Plaza Cueva Taina, Local B2, Avenida Estados Unidos, Bávaro, Punta Cana.",
        ],
      },
      {
        question: "Quelles langues parle votre équipe ?",
        answer: [
          "Notre équipe de réservation peut vous aider en anglais, espagnol, français, italien et russe. Si vous avez besoin d’un guide dans une langue précise, demandez-nous de vérifier la date choisie.",
        ],
      },
      {
        question: "Comment joindre l’équipe ?",
        answer: [
          "Écrivez-nous sur WhatsApp au {whatsapp} tous les jours de 6 h 30 à 21 h 00 ou par e-mail à {email}. Tous les horaires sont ceux de Punta Cana. L’assistance d’urgence pour les réservations existantes est disponible 24 heures sur 24, sept jours sur sept.",
        ],
      },
    ],
  },
  {
    title: "Réservations et paiements",
    items: [
      {
        question: "Puis-je réserver directement auprès d’une agence locale à Punta Cana ?",
        answer: [
          "Oui. Réservez avec Adventures Finder sur notre site, par WhatsApp ou dans notre bureau de Bávaro. Nous pouvons vous aider à comparer les excursions et à organiser la prise en charge.",
        ],
      },
      {
        question: "Comment réserver en ligne ?",
        answer: [
          "Choisissez votre excursion, la date et l’heure de départ. Sélectionnez les billets ou le véhicule dont vous avez besoin, indiquez votre hébergement et vos coordonnées, puis vérifiez le total et payez.",
        ],
      },
      {
        question: "Puis-je réserver par WhatsApp ?",
        answer: [
          "Oui. Envoyez-nous l’excursion, la date du voyage, l’hôtel et la taille du groupe. Nous vérifierons la disponibilité et vous enverrons un lien de paiement sécurisé. Un frais de traitement de 6 % s’applique aux paiements effectués via ce lien.",
        ],
      },
      {
        question: "Quels modes de paiement acceptez-vous ?",
        answer: [
          "Nous acceptons les cartes de crédit et les virements bancaires. Les virements peuvent prendre jusqu’à cinq jours ouvrés. Les paiements en espèces sont possibles à l’avance pour les excursions privées et les groupes de 11 personnes ou plus.",
        ],
      },
      {
        question: "Dois-je payer la totalité au moment de la réservation ?",
        answer: [
          "Les réservations standard en ligne exigent le paiement intégral. Pour toute excursion privée ou un groupe de 11 personnes ou plus, vous pouvez réserver avec un acompte de 50 %. Le solde est dû au moins 48 heures avant le départ.",
        ],
      },
      {
        question: "Puis-je payer le jour de l’excursion ?",
        answer: [
          "Non. Veuillez régler le paiement à l’avance, avant la date limite de votre réservation, y compris tout solde en espèces.",
        ],
      },
      {
        question: "Les taxes et frais sont-ils inclus dans le prix ?",
        answer: [
          "Les prix affichés incluent les taxes. Le site indique les frais de réservation séparément avant le paiement. Les liens de paiement comportent des frais de traitement de 6 %. Les paiements dans notre bureau n’ont pas de frais supplémentaires.",
        ],
      },
      {
        question: "Quand recevrai-je la confirmation ?",
        answer: [
          "Dès que le paiement en ligne est accepté, votre réservation est confirmée immédiatement. Nous vous enverrons par e-mail les détails de la réservation et la référence.",
        ],
      },
      {
        question: "Que faire si l’e-mail de confirmation n’arrive pas ?",
        answer: [
          "Vérifiez votre dossier de courriers indésirables et l’adresse e-mail saisie. Avant de payer à nouveau, contactez-nous avec votre nom, l’excursion et la date afin que nous puissions retrouver votre réservation.",
        ],
      },
    ],
  },
  {
    title: "Transport et prise en charge à l’hôtel",
    items: [
      {
        question: "Le transport aller-retour est-il inclus ?",
        answer: [
          "Oui. Toutes nos excursions incluent la prise en charge et le transport retour. Nous vous confirmerons où retrouver votre chauffeur selon votre hébergement.",
        ],
      },
      {
        question: "Y a-t-il un supplément pour une prise en charge à Cap Cana, Uvero Alto ou Miches ?",
        answer: ["Non. Il n’y a pas de frais supplémentaires pour la prise en charge standard dans ces zones."],
      },
      {
        question: "Pouvez-vous me prendre en charge dans un Airbnb, un appartement ou une villa privée ?",
        answer: [
          "Oui. Envoyez-nous le nom de la propriété, l’adresse complète et le repère de localisation afin que nous puissions organiser la prise en charge. Si l’adresse n’apparaît pas dans la liste de réservation, contactez-nous avant de choisir un lieu.",
        ],
      },
      {
        question: "Quand recevrai-je l’heure exacte de prise en charge ?",
        answer: [
          "Nous vous enverrons l’heure de prise en charge 24 heures avant l’excursion. L’heure de début de l’activité indiquée en ligne peut différer de l’heure à laquelle votre chauffeur vient vous chercher.",
        ],
      },
      {
        question: "Où dois-je retrouver mon chauffeur ?",
        answer: [
          "Consultez votre message de prise en charge. Certains resorts utilisent le hall principal, d’autres une entrée séparée ou un point de rendez-vous des excursions. Si votre resort a plusieurs sections, indiquez-nous le nom complet de la vôtre.",
        ],
      },
      {
        question: "Combien de temps le chauffeur attend-il ?",
        answer: [
          "Votre chauffeur attend jusqu’à 10 minutes au point de prise en charge confirmé. Si vous ne trouvez pas le chauffeur, contactez-nous immédiatement. Manquer la fenêtre de prise en charge compte comme une non-présentation et aucun remboursement n’est émis.",
        ],
      },
      {
        question: "Puis-je organiser un transport privé ?",
        answer: [
          "Oui. Un transport privé est disponible moyennant un supplément. Envoyez-nous votre lieu, la date et le nombre de passagers pour un devis.",
        ],
      },
    ],
  },
  {
    title: "Excursions et expériences",
    items: [
      {
        question: "Puis-je réserver une excursion privée à Punta Cana ?",
        questionLink: { label: "excursion privée", key: "privateExcursion" },
        answer: [
          "Oui. Indiquez-nous la date souhaitée, l’hôtel, le nombre de personnes et ce que vous aimeriez faire. Nous préparerons un devis et vous expliquerons ce que le prix comprend.",
        ],
      },
      {
        question: "Organisez-vous des excursions pour les grands groupes ?",
        answer: [
          "Oui. Nous organisons des sorties pour les mariages, les réunions de famille, les voyages de motivation et les événements d’entreprise. Les groupes de 11 personnes ou plus peuvent réserver avec un acompte de 50 %. Le solde est dû au moins 48 heures avant le départ.",
        ],
      },
      {
        question: "Quelles excursions conviennent aux enfants ?",
        answer: [
          "Les limites d’âge et les tarifs enfants varient selon l’activité. Envoyez-nous l’âge de vos enfants à la date de l’excursion et les activités que vous envisagez. Nous vous aiderons à voir quelles options conviennent à votre famille.",
        ],
      },
      {
        question: "Les repas et les boissons sont-ils inclus ?",
        answer: [
          "Cela dépend de l’excursion. Consultez la section Ce qui est inclus de la page de votre excursion. Si vous avez une exigence alimentaire, contactez-nous avant de réserver.",
        ],
      },
      {
        question: "Puis-je choisir la langue de mon excursion guidée ?",
        answer: [
          "Les langues du guide dépendent de l’activité et de la date. Indiquez-nous la langue souhaitée avant de réserver afin que nous puissions vérifier la disponibilité.",
        ],
      },
      {
        question: "Proposez-vous des excursions en dehors de Punta Cana ?",
        answer: [
          "Oui. Nous sommes basés à Punta Cana et proposons des excursions dans toute la {destinations}. Dites-nous où vous séjournerez afin que nous puissions vous aider à choisir une sortie adaptée à votre emploi du temps.",
        ],
      },
    ],
  },
  {
    title: "Annulations, modifications et remboursements",
    items: [
      {
        question: "Quel préavis dois-je respecter pour annuler ?",
        answer: [
          "Les excursions standard exigent un préavis d’au moins 24 heures. Les excursions privées et les groupes de 11 personnes ou plus exigent au moins 48 heures. Nous comptons à rebours à partir de l’heure de départ prévue. Si vous annulez dans le délai, nous remboursons le coût de l’excursion, hors taxes et frais de réservation. Les annulations tardives ne sont pas remboursables, sous réserve de la politique maladie ci-dessous. {cancellationPolicy}",
        ],
      },
      {
        question: "Puis-je changer ma date sans frais ?",
        answer: [
          "Oui, sous réserve de disponibilité. Contactez-nous au moins 24 heures avant une excursion standard ou au moins 48 heures avant une excursion privée ou une excursion pour 11 personnes ou plus.",
        ],
      },
      {
        question: "Quand mon remboursement apparaîtra-t-il sur mon compte ?",
        answer: [
          "Nous traitons immédiatement les remboursements approuvés. Notre banque locale met 24 à 72 heures à libérer les fonds. Ensuite, votre établissement financier détermine quand le crédit apparaîtra.",
        ],
      },
      {
        question: "Les taxes et les frais de réservation sont-ils remboursés si j’annule ?",
        answer: [
          "Non. Lorsque vous annulez, les taxes et les frais de réservation ne sont pas remboursables. Les frais de réservation sont aussi appelés frais de traitement.",
        ],
      },
      {
        question: "Que se passe-t-il si Adventures Finder annule en raison de la météo ?",
        answer: [
          "Vous pouvez choisir une nouvelle date ou recevoir un remboursement intégral. Si de la pluie est prévue, contactez-nous pour vérifier le statut de votre excursion avant de modifier vos plans.",
        ],
      },
      {
        question: "Que se passe-t-il si je manque mon excursion ou si je tombe malade ce jour-là ?",
        answer: [
          "Manquer la fenêtre de prise en charge confirmée compte comme une non-présentation et aucun remboursement n’est émis. Si une maladie vous empêche de participer, contactez-nous rapidement. Un certificat médical valide est requis pour un remboursement maladie. Sans celui-ci, les conditions d’annulation standard s’appliquent.",
        ],
      },
    ],
  },
  {
    title: "Sécurité et conditions de voyage",
    items: [
      {
        question: "L’assurance voyage est-elle obligatoire ?",
        answer: [
          "Non. Nous recommandons vivement une assurance voyage qui couvre les urgences médicales, les annulations et les dépenses imprévues pendant votre voyage.",
        ],
      },
      {
        question: "Y a-t-il des restrictions sur les personnes qui peuvent participer ?",
        answer: [
          "Certaines activités ont des exigences d’âge, de taille, de poids ou de mobilité. Consultez la page de chaque excursion et contactez-nous avant de réserver si vous avez des questions sur l’activité.",
        ],
      },
      {
        question: "Que faire si j’ai besoin d’une aide urgente pour une réservation existante ?",
        answer: [
          "Notre équipe est disponible à toute heure pour les urgences liées aux réservations existantes. Gardez votre référence de réservation à portée de main. Pour une urgence médicale ou de sécurité immédiate, contactez d’abord les services d’urgence locaux.",
        ],
      },
    ],
  },
];

const BY_LOCALE: Record<AppLocale, FaqSection[]> = { en, es, "fr-ca": fr };

export function getFaqSections(locale: AppLocale): FaqSection[] {
  return BY_LOCALE[locale] ?? en;
}

export function getFaqs(locale: AppLocale): FaqItem[] {
  return getFaqSections(locale).flatMap((section) => section.items);
}

const LINK_LABELS: Record<AppLocale, Record<FaqLinkKey, string>> = {
  en: {
    whatsapp: "+1 849 570 0202",
    email: "reservations@adventuresfinder.com",
    privateExcursion: "private excursion",
    destinations: "Dominican Republic",
    cancellationPolicy: "Cancellation Policy",
  },
  es: {
    whatsapp: "+1 849 570 0202",
    email: "reservations@adventuresfinder.com",
    privateExcursion: "excursión privada",
    destinations: "República Dominicana",
    cancellationPolicy: "Política de cancelación",
  },
  "fr-ca": {
    whatsapp: "+1 849 570 0202",
    email: "reservations@adventuresfinder.com",
    privateExcursion: "excursion privée",
    destinations: "République dominicaine",
    cancellationPolicy: "Politique d’annulation",
  },
};

export function faqLinkLabel(locale: AppLocale, key: FaqLinkKey): string {
  return (LINK_LABELS[locale] ?? LINK_LABELS.en)[key];
}

/** Flattens an FAQ answer into the single string FAQPage schema expects. */
export function faqAnswerText(item: FaqItem, locale: AppLocale = "en"): string {
  return item.answer
    .map((paragraph) =>
      paragraph.replace(/\{(whatsapp|email|privateExcursion|destinations|cancellationPolicy)\}/g, (_, key: FaqLinkKey) =>
        faqLinkLabel(locale, key),
      ),
    )
    .join(" ");
}
