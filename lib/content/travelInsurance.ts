import type { AppLocale } from "@/i18n/routing";

/** Same insurance sentence on Cancellation Policy and Terms, in every locale. */
export const TRAVEL_INSURANCE_TEXT: Record<AppLocale, string> = {
  en: "Travel insurance is optional. We strongly recommend coverage for medical emergencies, trip cancellations and unexpected expenses during your stay.",
  es: "El seguro de viaje es opcional. Recomendamos encarecidamente una cobertura para emergencias médicas, cancelaciones del viaje y gastos imprevistos durante tu estancia.",
  "fr-ca":
    "L’assurance voyage est facultative. Nous recommandons vivement une couverture pour les urgences médicales, les annulations de voyage et les dépenses imprévues pendant votre séjour.",
};
