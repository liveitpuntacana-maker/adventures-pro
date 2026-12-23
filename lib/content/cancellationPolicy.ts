import type { AppLocale } from "@/i18n/routing";
import { TRAVEL_INSURANCE_TEXT } from "@/lib/content/travelInsurance";

export type PolicySection = {
  title: string;
  paragraphs: string[];
};

export type CancellationPolicyContent = {
  pageTitle: string;
  sections: PolicySection[];
};

const en: CancellationPolicyContent = {
  pageTitle: "Cancellation Policy Tours",
  sections: [
    {
      title: "Cancellation and date changes",
      paragraphs: [
        "For standard excursions, please contact us at least 24 hours before your scheduled departure to cancel or change your date. For private tours and groups of 11 or more, we need at least 48 hours’ notice.",
        "You can change your date free of charge within the applicable notice period, subject to availability. If you cancel by the deadline, we refund the excursion cost excluding taxes and booking fees. Booking fees are also called processing fees. Cancellations received after the deadline are nonrefundable, subject to the illness policy below.",
      ],
    },
    {
      title: "Missed pickups and illness",
      paragraphs: [
        "Your driver will wait up to 10 minutes at the confirmed meeting point. If you miss this window, the booking is treated as a no show and no refund is issued.",
        "If illness prevents you from attending on the day of your excursion, please contact us promptly. A valid medical report is required to qualify for a refund. Without it, the standard cancellation conditions apply.",
      ],
    },
    {
      title: "Weather cancellations",
      paragraphs: [
        "If Adventures Finder cancels your excursion because of weather conditions, you may choose another date or receive a full refund.",
      ],
    },
    {
      title: "Refund timing",
      paragraphs: [
        "We process approved refunds immediately. Our local bank takes 24 to 72 hours to release the funds. Your financial institution determines when the credit appears in your account.",
      ],
    },
    {
      title: "Cancellations by Adventures Finder",
      paragraphs: [
        "If we have to cancel a tour before it starts because of things like terrorism, natural disasters, or political problems, we'll give you a full refund or help you reschedule for another time. But if the cancellation is because of things beyond our control, like those mentioned, we might not be able to refund everything. We won't cover any extra costs you might have already paid for, like visas or flights that can't be changed.",
      ],
    },
    {
      title: "Our Contract",
      paragraphs: [
        "All bookings are made with Adventures Finders (us/we). By making a booking, the traveler (you) is deemed to have agreed to these terms and conditions on behalf of all individuals included in the booking. The services to be provided are those in your booking confirmation invoice. No alterations or variations to these terms and conditions are in effect unless made in writing by and under the authority of AdventuresFinder.",
      ],
    },
    {
      title: "Date changes by the traveler",
      paragraphs: [
        "You can change your date free of charge within the applicable notice period, subject to availability. For standard excursions, contact us at least 24 hours before departure. For private tours and groups of 11 or more, we need at least 48 hours’ notice.",
      ],
    },
    {
      title: "Changes to Your Adventure Itinerary by Adventures Finder",
      paragraphs: [
        "While we aim to keep our tours as promised, sometimes changes are needed. The activities we list are our plan, but things like the route, stops, or transport might change due to local situations or events. If there's a big change before your trip starts, we'll let you know as soon as we can. Once the adventure has begun, we might also need to adjust the plan if unexpected events arise. We reserve the right to change an itinerary after departure due to local circumstances or events outside of our control.",
      ],
    },
    {
      title: "Travel insurance",
      paragraphs: [TRAVEL_INSURANCE_TEXT.en],
    },
  ],
};

const es: CancellationPolicyContent = {
  pageTitle: "Política de cancelación de tours",
  sections: [
    {
      title: "Cancelaciones y cambios de fecha",
      paragraphs: [
        "Para las excursiones estándar, contáctanos al menos 24 horas antes de la salida programada para cancelar o cambiar la fecha. Para tours privados y grupos de 11 personas o más, necesitamos al menos 48 horas de antelación.",
        "Puedes cambiar la fecha sin costo dentro del plazo aplicable, sujeto a disponibilidad. Si cancelas dentro del plazo, reembolsamos el costo de la excursión, sin incluir impuestos ni cargos de reserva. Los cargos de reserva también se llaman cargos de procesamiento. Las cancelaciones recibidas después del plazo no son reembolsables, salvo la política de enfermedad que aparece más abajo.",
      ],
    },
    {
      title: "Recogidas perdidas y enfermedad",
      paragraphs: [
        "El conductor espera hasta 10 minutos en el punto de encuentro confirmado. Si pierdes esa ventana, la reserva se trata como no show y no se emite reembolso.",
        "Si una enfermedad te impide asistir el día de la excursión, contáctanos cuanto antes. Se requiere un informe médico válido para optar a un reembolso. Sin él, se aplican las condiciones estándar de cancelación.",
      ],
    },
    {
      title: "Cancelaciones por clima",
      paragraphs: [
        "Si Adventures Finder cancela tu excursión por condiciones climáticas, puedes elegir otra fecha o recibir un reembolso completo.",
      ],
    },
    {
      title: "Plazo del reembolso",
      paragraphs: [
        "Procesamos los reembolsos aprobados de inmediato. Nuestro banco local tarda de 24 a 72 horas en liberar los fondos. Tu entidad financiera determina cuándo aparece el crédito en tu cuenta.",
      ],
    },
    {
      title: "Cancelaciones por Adventures Finder",
      paragraphs: [
        "Si tenemos que cancelar un tour antes de que empiece por motivos como terrorismo, desastres naturales o problemas políticos, te daremos un reembolso completo o te ayudaremos a reprogramarlo. Si la cancelación se debe a causas fuera de nuestro control, como las mencionadas, es posible que no podamos reembolsar todo. No cubriremos costos extra que ya hayas pagado, como visas o vuelos que no se pueden cambiar.",
      ],
    },
    {
      title: "Nuestro contrato",
      paragraphs: [
        "Todas las reservas se hacen con Adventures Finder. Al reservar, se considera que el viajero acepta estos términos y condiciones en nombre de todas las personas incluidas en la reserva. Los servicios son los indicados en la factura de confirmación. No hay cambios a estos términos salvo que se hagan por escrito y con autorización de Adventures Finder.",
      ],
    },
    {
      title: "Cambios de fecha por el viajero",
      paragraphs: [
        "Puedes cambiar la fecha sin costo dentro del plazo aplicable, sujeto a disponibilidad. Para excursiones estándar, contáctanos al menos 24 horas antes de la salida. Para tours privados y grupos de 11 personas o más, necesitamos al menos 48 horas de antelación.",
      ],
    },
    {
      title: "Cambios en el itinerario por Adventures Finder",
      paragraphs: [
        "Aunque procuramos mantener los tours como se prometieron, a veces hacen falta cambios. Las actividades que listamos son nuestro plan, pero la ruta, las paradas o el transporte pueden cambiar por situaciones o eventos locales. Si hay un cambio importante antes de que empiece el viaje, te lo diremos tan pronto como podamos. Una vez empezada la actividad, también podemos ajustar el plan si surgen imprevistos. Nos reservamos el derecho de cambiar un itinerario después de la salida por circunstancias locales o eventos fuera de nuestro control.",
      ],
    },
    {
      title: "Seguro de viaje",
      paragraphs: [TRAVEL_INSURANCE_TEXT.es],
    },
  ],
};

const fr: CancellationPolicyContent = {
  pageTitle: "Politique d’annulation des excursions",
  sections: [
    {
      title: "Annulations et changements de date",
      paragraphs: [
        "Pour les excursions standard, contactez-nous au moins 24 heures avant le départ prévu pour annuler ou changer votre date. Pour les excursions privées et les groupes de 11 personnes ou plus, nous avons besoin d’au moins 48 heures de préavis.",
        "Vous pouvez changer votre date sans frais dans le délai applicable, sous réserve de disponibilité. Si vous annulez dans le délai, nous remboursons le coût de l’excursion, hors taxes et frais de réservation. Les frais de réservation sont aussi appelés frais de traitement. Les annulations reçues après le délai ne sont pas remboursables, sous réserve de la politique maladie ci-dessous.",
      ],
    },
    {
      title: "Prises en charge manquées et maladie",
      paragraphs: [
        "Votre chauffeur attend jusqu’à 10 minutes au point de rendez-vous confirmé. Si vous manquez cette fenêtre, la réservation est traitée comme une non-présentation et aucun remboursement n’est émis.",
        "Si une maladie vous empêche de participer le jour de votre excursion, contactez-nous rapidement. Un certificat médical valide est requis pour un remboursement. Sans celui-ci, les conditions d’annulation standard s’appliquent.",
      ],
    },
    {
      title: "Annulations météo",
      paragraphs: [
        "Si Adventures Finder annule votre excursion en raison des conditions météo, vous pouvez choisir une autre date ou recevoir un remboursement intégral.",
      ],
    },
    {
      title: "Délai de remboursement",
      paragraphs: [
        "Nous traitons immédiatement les remboursements approuvés. Notre banque locale met 24 à 72 heures à libérer les fonds. Votre établissement financier détermine quand le crédit apparaît sur votre compte.",
      ],
    },
    {
      title: "Annulations par Adventures Finder",
      paragraphs: [
        "Si nous devons annuler une excursion avant son début pour des raisons telles que le terrorisme, des catastrophes naturelles ou des problèmes politiques, nous vous rembourserons intégralement ou vous aiderons à la reporter. Si l’annulation est due à des causes hors de notre contrôle, comme celles mentionnées, nous pourrions ne pas pouvoir tout rembourser. Nous ne couvrirons pas les frais supplémentaires déjà payés, comme les visas ou les vols non modifiables.",
      ],
    },
    {
      title: "Notre contrat",
      paragraphs: [
        "Toutes les réservations sont faites auprès d’Adventures Finder. En réservant, le voyageur est réputé avoir accepté ces conditions au nom de toutes les personnes incluses dans la réservation. Les services fournis sont ceux indiqués sur la facture de confirmation. Aucune modification de ces conditions n’est valable sauf si elle est faite par écrit et sous l’autorité d’Adventures Finder.",
      ],
    },
    {
      title: "Changements de date par le voyageur",
      paragraphs: [
        "Vous pouvez changer votre date sans frais dans le délai applicable, sous réserve de disponibilité. Pour les excursions standard, contactez-nous au moins 24 heures avant le départ. Pour les excursions privées et les groupes de 11 personnes ou plus, nous avons besoin d’au moins 48 heures de préavis.",
      ],
    },
    {
      title: "Modifications de l’itinéraire par Adventures Finder",
      paragraphs: [
        "Bien que nous cherchions à maintenir les excursions comme promis, des changements sont parfois nécessaires. Les activités indiquées sont notre plan, mais l’itinéraire, les arrêts ou le transport peuvent changer en raison de situations ou d’événements locaux. En cas de changement important avant le début du voyage, nous vous préviendrons dès que possible. Une fois l’activité commencée, nous pouvons aussi ajuster le plan si des imprévus surviennent. Nous nous réservons le droit de modifier un itinéraire après le départ en raison de circonstances locales ou d’événements hors de notre contrôle.",
      ],
    },
    {
      title: "Assurance voyage",
      paragraphs: [TRAVEL_INSURANCE_TEXT["fr-ca"]],
    },
  ],
};

const BY_LOCALE: Record<AppLocale, CancellationPolicyContent> = {
  en,
  es,
  "fr-ca": fr,
};

export function getCancellationPolicy(locale: AppLocale): CancellationPolicyContent {
  return BY_LOCALE[locale] ?? en;
}

export function cancellationPolicyPlainText(locale: AppLocale): string {
  const content = getCancellationPolicy(locale);
  return [
    content.pageTitle,
    ...content.sections.flatMap((section) => [section.title, ...section.paragraphs]),
  ].join("\n\n");
}
