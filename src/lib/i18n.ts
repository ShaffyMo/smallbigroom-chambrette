import type { BillingPeriod, PropertyType } from '../types/listing.ts'

export type Language = 'en' | 'fr'

export const LANG_STORAGE_KEY = 'smallbigroom-chambrette:lang'

export function loadSavedLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY)
    return raw === 'fr' ? 'fr' : 'en'
  } catch {
    return 'en'
  }
}

export function saveLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang)
  } catch {
    // Ignore storage quota errors
  }
}

const PROPERTY_TYPE_FR: Record<PropertyType, string> = {
  'Room / Flatshare': 'Chambre / Colocation',
  Studio: 'Studio',
  Apartment: 'Appartement',
  'House / Villa': 'Maison / Villa',
  'Guesthouse / Lodge': 'Auberge / Lodge',
  'Commercial / Office': 'Commercial / Bureau',
}

export function translatePropertyType(
  type: PropertyType,
  lang: Language,
): string {
  return lang === 'fr' ? PROPERTY_TYPE_FR[type] : type
}

export function translateBillingSuffix(
  period: BillingPeriod,
  lang: Language,
): string {
  if (period === 'night') {
    return lang === 'fr' ? '/nuit' : '/night'
  }
  return lang === 'fr' ? '/mois' : '/mo'
}

export function translateMoveIn(isoDate: string, lang: Language): string {
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const diffDays = Math.round((parsed.getTime() - today.getTime()) / 86_400_000)
  if (diffDays <= 0) return lang === 'fr' ? 'Disponible' : 'Available now'

  return parsed.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export function translateRelativePosted(
  isoDate: string,
  lang: Language,
): string {
  const parsed = new Date(isoDate.length <= 10 ? `${isoDate}T00:00:00` : isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(parsed)
  target.setHours(0, 0, 0, 0)
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000)

  if (diffDays <= 0) return lang === 'fr' ? "Aujourd'hui" : 'Today'
  if (diffDays === 1) return lang === 'fr' ? 'Hier' : '1d ago'
  if (diffDays < 30) return lang === 'fr' ? `Il y a ${diffDays}j` : `${diffDays}d ago`

  return parsed.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export const COPY = {
  en: {
    nav: {
      liveDb: 'Live DB',
      configNeeded: 'Config needed',
      howItWorks: 'How it works',
      saved: 'Saved',
      myAccount: 'My Account',
      signIn: 'Sign in',
      signOut: 'Sign out',
      postShort: 'Post',
      postLong: 'Property / Profile',
    },
    hero: {
      eyebrow: 'Rwanda Property & Roommate Directory',
      headlineLines: [
        'SmallBigRooms',
        'Chambrette',
        'Apartments',
        'Shared accommodation',
        'Flats',
        'Houses',
      ],
      subtitle:
        'Direct access to rooms, apartments, houses, guesthouses, and commercial spaces across Kigali, Musanze, Rubavu, Huye, and beyond. No broker noise.',
      browseDirectory: 'Browse directory',
      tabAvailable: 'Properties Available',
      tabWanted: 'Looking for a Place',
    },
    filters: {
      searchLabel: 'Keyword or area',
      searchAvailable: 'Kimironko, Lake Kivu...',
      searchWanted: 'Engineer, student, NGO...',
      clearSearch: 'Clear search',
      cityLabel: 'District / City',
      allCities: 'All Rwanda',
      typeLabel: 'Property Type',
      allTypes: 'All Types',
      maxBudgetLabel: 'Max budget / month',
      anyPrice: 'Any',
      sortLabel: 'Sort',
      sortNewest: 'Newest first',
      sortPriceAsc: 'Price: Low → High',
      sortPriceDesc: 'Price: High → Low',
      sortAvailable: 'Available soonest',
      filtersLabel: 'Filters',
      furnishedAvailable: 'Furnished only',
      furnishedWanted: 'Wants furnished',
      billsIncluded: 'Bills included',
      reset: 'Reset',
      showing: 'Showing',
      of: 'of',
      propertiesUnit: 'properties',
      seekersUnit: 'seeker profiles',
    },
    card: {
      maxPrefix: 'max',
      furnished: 'Furnished',
      unfurnished: 'Unfurnished',
      billsIncl: 'Bills incl.',
      plusBills: '+ Bills',
      bedroomShort: 'BR',
      flatmate: 'flatmate',
      flatmates: 'flatmates',
      inspect: 'Inspect',
      saveLabel: 'Save listing',
      unsaveLabel: 'Remove from saved',
      ownerFallback: 'Property owner',
      seekerFallback: 'Room seeker',
      flexible: 'Flexible',
    },
    states: {
      savedBannerPrefix: 'Showing your saved',
      savedBannerSuffix: 'from Supabase.',
      showAll: 'Show all',
      configEyebrow: 'Supabase connection needed',
      configTitle: 'Finish configuring your .env.local keys',
      configCta: 'View setup details',
      savedSignInEyebrow: 'Sign in required',
      savedSignInTitle: 'Sign in to view your saved listings',
      savedSignInBody:
        'Your bookmarks sync securely with Supabase saved_listings across devices once you are logged in.',
      browseAll: 'Browse all listings',
      errorEyebrow: 'Could not load listings',
      errorTitle: 'Something interrupted the live feed',
      retry: 'Retry',
      checkSchema: 'Check schema',
      emptyFilteredEyebrow: '0 matching entries',
      emptyLiveEyebrow: 'Fresh live directory',
      emptyFilteredAvailable: 'No properties fit these filters',
      emptyFilteredWanted: 'No profiles fit these filters',
      emptyLiveAvailable: 'Be the first to list a property in Rwanda',
      emptyLiveWanted: 'Be the first to post a seeker profile',
      emptyFilteredBody:
        'Try raising your RWF budget limit, choosing All Types or All Rwanda, or clearing your search.',
      emptyLiveBody:
        'Your live Rwanda directory is connected and ready. Publish the first listing and share it straight to WhatsApp.',
      clearAllFilters: 'Clear all filters',
      postPropertyBtn: 'Post a Property',
      postProfileBtn: 'Post Your Profile',
    },
    banner: {
      eyebrowAvailable: 'Have a place to list or looking for a roommate?',
      eyebrowWanted: 'Ready to move right away?',
      titleAvailablePrefix: 'Browse',
      titleAvailableSuffix: 'active Looking for a Place profiles',
      titleWantedPrefix: 'Browse',
      titleWantedSuffix: 'Properties Available across Rwanda',
      ctaAvailable: 'Switch to Looking for a Place',
      ctaWanted: 'Switch to Properties Available',
    },
    footer: {
      rwanda: 'Rwanda',
      supabaseLive: 'Supabase live',
      configNeeded: 'Config needed',
      properties: 'Properties',
      seekers: 'Seekers',
      supabaseSetup: 'Supabase setup',
    },
    detail: {
      available: 'Property Available',
      wanted: 'Looking for a Place',
      save: 'Save',
      saved: 'Saved',
      monthlyRent: 'Monthly rent',
      nightlyRate: 'Nightly rate',
      maxBudget: 'Max budget',
      furnishing: 'Furnishing',
      bills: 'Bills',
      included: 'Included',
      excluded: 'Excluded',
      moveIn: 'Move-in',
      duration: 'Duration',
      flexibility: 'Flexibility',
      bedrooms: 'Bedrooms',
      bathrooms: 'Bathrooms',
      size: 'Size',
      flatmates: 'Current flatmates',
      deposit: 'Deposit',
      contact: 'Contact',
      verifiedLister: 'Verified lister',
      verifiedMember: 'Verified member',
      call: 'Call',
      whatsapp: 'WhatsApp Direct',
      msgSentTitle: 'Message sent to',
      msgSentSub: 'Saved directly to Supabase messages.',
      signInHint: 'Use Call or WhatsApp Direct anytime, or',
      signInLink: 'sign in',
      signInHintEnd: 'to send an in-app message.',
      yourContact: 'Your phone / WhatsApp or email',
      inAppMessage: 'In-app message',
      sendMessage: 'Send in-app message',
      backToListings: 'Back to listings',
      amenitiesTitle: 'Amenities & Features',
      amenitiesEmpty: 'No amenities specified for this listing yet.',
      descriptionTitle: 'About this property',
      descriptionWantedTitle: 'About this search',
      shareLink: 'Copy / Share link',
      linkCopied: 'Link copied!',
      notFoundTitle: 'Property not found',
      notFoundBody:
        'This listing may have been removed or the link may be incorrect.',
      hiddenBadge: 'Occupied / Hidden',
      fullscreenHint: 'Click to enlarge',
      closeLightbox: 'Close gallery',
    },
    post: {
      titleAvailable: 'Post a Property',
      titleWanted: 'Post a Seeker Profile',
      propertyType: 'Property Type',
      billingPeriod: 'Billing Period',
      billingMonth: 'Monthly (/mo)',
      billingNight: 'Short-stay / Nightly (/night)',
      headline: 'Headline',
      headlineAvailablePh: 'e.g. Modern 2BR apartment with balcony in Kimihurura',
      headlineWantedPh: 'e.g. Product designer seeking quiet room or studio in Gasabo',
      city: 'District / City',
      neighborhood: 'Neighborhood / Area',
      priceAvailable: 'Price',
      priceWanted: 'Max Budget',
      deposit: 'Deposit (RWF, optional)',
      availableFrom: 'Available From',
      targetMoveIn: 'Target Move-in',
      phone: 'Phone / WhatsApp',
      yourName: 'Your Name (saved to your profile)',
      furnishedAvailable: 'Furnished',
      furnishedWanted: 'Wants furnished',
      billsAvailable: 'Bills included',
      billsWanted: 'Wants bills included',
      description: 'Description',
      descAvailablePh:
        'Road access, security, water tank, parking, Wi-Fi, proximity to markets or bus stops...',
      descWantedPh:
        'Share your routine, household needs, preferred neighborhoods, and lease timeline...',
      photosLabel: 'Photos (Supabase Storage · optional)',
      photosCount: 'photos',
      dropTitle: 'Drag & drop photos here, or click to browse',
      dropFull: 'Maximum 5 photos selected',
      dropHint: 'JPG, PNG, or WEBP · Up to 5 photos · Max 5 MB each',
      cover: 'Cover',
      fallbackUrls: 'Or paste image URLs (fallback, comma or newline separated)',
      amenitiesLabel: 'Amenities & Features (select all that apply)',
      selectedCount: 'selected',
      uploading: 'Uploading',
      publishing: 'Publishing listing...',
      footerHint: 'Uploads to listing-images & inserts into listings.',
      cancel: 'Cancel',
      publishAvailable: 'Publish Property',
      publishWanted: 'Publish Profile',
    },
    auth: {
      signIn: 'Sign in',
      createAccount: 'Create account',
      signUp: 'Sign up',
      fullName: 'Full name',
      phone: 'Phone / WhatsApp',
      email: 'Email',
      password: 'Password',
      passwordPh: 'At least 6 characters',
      done: 'Done',
      confirmSent:
        'Account created! Check your email inbox to confirm your address before signing in.',
      needPost: 'Sign in to publish a property or seeker profile.',
      needSave: 'Sign in to bookmark properties to your account.',
      needMessage: 'Sign in to send an in-app message, or use Call / WhatsApp above.',
    },
    info: {
      title: 'How smallbigroom-chambrette works',
      step1Title: '01 / Switch modes',
      step1Body:
        'Toggle between Properties Available (rooms, studios, apartments, houses, lodges, offices) and Looking for a Place (seeker profiles).',
      step2Title: '02 / Filter across Rwanda',
      step2Body:
        'Narrow by Rwandan district, property type, monthly or nightly RWF budget, furnished status, and bills-included terms.',
      step3Title: '03 / Connect directly',
      step3Body:
        'Call, message on WhatsApp, or send an in-app message with zero broker clutter. Manage your posts and inbox from My Account.',
      dataSource: 'Data source:',
      connected: 'Live Supabase tables connected',
      needsConfig: 'Configuration needed in .env.local',
      gotIt: 'Got it',
    },
    account: {
      title: 'My Account',
      tabListings: 'My Listings',
      tabInbox: 'Inbox',
      emptyListingsTitle: 'No listings posted yet',
      emptyListingsBody:
        'Publish your first property or roommate profile to manage availability, pricing, and inquiries here.',
      active: 'Active',
      hidden: 'Occupied / Hidden',
      edit: 'Edit',
      saveChanges: 'Save changes',
      cancel: 'Cancel',
      hideBtn: 'Mark Occupied',
      activateBtn: 'Set Active',
      deleteBtn: 'Delete',
      confirmDelete: 'Confirm Delete',
      emptyInboxTitle: 'Your inbox is quiet',
      emptyInboxBody:
        'In-app inquiries you send or receive about listings will appear grouped here.',
      backToThreads: 'All conversations',
      replyPlaceholder: 'Write a reply...',
      sendReply: 'Send reply',
      you: 'You',
      loading: 'Loading...',
      updatedToast: 'Listing updated',
      deletedToast: 'Listing deleted',
    },
    toasts: {
      signedIn: 'Signed in to Supabase',
      signedOut: 'Signed out',
      saved: 'Saved to your shortlist',
      unsaved: 'Removed from saved listings',
      messageSent: 'Message sent to',
      publishedProperty: 'published live',
      publishedProfile: 'Seeker profile published live',
    },
  },
  fr: {
    nav: {
      liveDb: 'BD Live',
      configNeeded: 'Config requise',
      howItWorks: 'Comment ça marche',
      saved: 'Favoris',
      myAccount: 'Mon Compte',
      signIn: 'Connexion',
      signOut: 'Déconnexion',
      postShort: 'Publier',
      postLong: 'Bien / Profil',
    },
    hero: {
      eyebrow: 'Annuaire Immobilier & Colocation — Rwanda',
      headlineLines: [
        'SmallBigRooms',
        'Chambrette',
        'Appartements',
        'Colocation',
        'Studios',
        'Maisons',
      ],
      subtitle:
        'Accès direct aux chambres, appartements, maisons, auberges et espaces commerciaux à Kigali, Musanze, Rubavu, Huye et au-delà. Sans intermédiaires.',
      browseDirectory: 'Explorer l’annuaire',
      tabAvailable: 'Propriétés Disponibles',
      tabWanted: 'Recherche de Logement',
    },
    filters: {
      searchLabel: 'Mot-clé ou quartier',
      searchAvailable: 'Kimironko, Lac Kivu...',
      searchWanted: 'Ingénieur, étudiant, ONG...',
      clearSearch: 'Effacer',
      cityLabel: 'District / Ville',
      allCities: 'Tout le Rwanda',
      typeLabel: 'Type de bien',
      allTypes: 'Tous les types',
      maxBudgetLabel: 'Budget max / mois',
      anyPrice: 'Tous',
      sortLabel: 'Trier',
      sortNewest: 'Plus récents',
      sortPriceAsc: 'Prix : croissant',
      sortPriceDesc: 'Prix : décroissant',
      sortAvailable: 'Disponibilité',
      filtersLabel: 'Filtres',
      furnishedAvailable: 'Meublé uniquement',
      furnishedWanted: 'Souhaite meublé',
      billsIncluded: 'Charges incluses',
      reset: 'Réinitialiser',
      showing: 'Affichage de',
      of: 'sur',
      propertiesUnit: 'biens',
      seekersUnit: 'profils',
    },
    card: {
      maxPrefix: 'max',
      furnished: 'Meublé',
      unfurnished: 'Non meublé',
      billsIncl: 'Charges incl.',
      plusBills: '+ Charges',
      bedroomShort: 'ch.',
      flatmate: 'colocataire',
      flatmates: 'colocataires',
      inspect: 'Voir',
      saveLabel: 'Ajouter aux favoris',
      unsaveLabel: 'Retirer des favoris',
      ownerFallback: 'Propriétaire',
      seekerFallback: 'Chercheur',
      flexible: 'Flexible',
    },
    states: {
      savedBannerPrefix: 'Vos',
      savedBannerSuffix: 'enregistrés sur Supabase.',
      showAll: 'Tout afficher',
      configEyebrow: 'Connexion Supabase requise',
      configTitle: 'Finalisez la configuration de .env.local',
      configCta: 'Voir les détails',
      savedSignInEyebrow: 'Connexion requise',
      savedSignInTitle: 'Connectez-vous pour voir vos favoris',
      savedSignInBody:
        'Vos favoris sont synchronisés en toute sécurité avec Supabase saved_listings sur tous vos appareils.',
      browseAll: 'Parcourir les annonces',
      errorEyebrow: 'Impossible de charger les annonces',
      errorTitle: 'Le flux en direct a été interrompu',
      retry: 'Réessayer',
      checkSchema: 'Vérifier le schéma',
      emptyFilteredEyebrow: '0 résultat',
      emptyLiveEyebrow: 'Annuaire en direct',
      emptyFilteredAvailable: 'Aucun bien ne correspond à ces filtres',
      emptyFilteredWanted: 'Aucun profil ne correspond à ces filtres',
      emptyLiveAvailable: 'Soyez le premier à publier un bien au Rwanda',
      emptyLiveWanted: 'Soyez le premier à publier une recherche',
      emptyFilteredBody:
        'Essayez d’augmenter le budget max en RWF, de choisir Tous les types ou Tout le Rwanda, ou de réinitialiser la recherche.',
      emptyLiveBody:
        'Votre annuaire en direct au Rwanda est prêt. Publiez la première annonce et partagez-la facilement sur WhatsApp.',
      clearAllFilters: 'Effacer les filtres',
      postPropertyBtn: 'Publier un Bien',
      postProfileBtn: 'Publier mon Profil',
    },
    banner: {
      eyebrowAvailable: 'Vous proposez un bien ou cherchez un colocataire ?',
      eyebrowWanted: 'Prêt à emménager rapidement ?',
      titleAvailablePrefix: 'Parcourir',
      titleAvailableSuffix: 'profils en Recherche de Logement',
      titleWantedPrefix: 'Parcourir',
      titleWantedSuffix: 'Propriétés Disponibles au Rwanda',
      ctaAvailable: 'Voir Recherche de Logement',
      ctaWanted: 'Voir Propriétés Disponibles',
    },
    footer: {
      rwanda: 'Rwanda',
      supabaseLive: 'Supabase actif',
      configNeeded: 'Config requise',
      properties: 'Biens',
      seekers: 'Recherches',
      supabaseSetup: 'Setup Supabase',
    },
    detail: {
      available: 'Propriété Disponible',
      wanted: 'Recherche de Logement',
      save: 'Enregistrer',
      saved: 'Enregistré',
      monthlyRent: 'Loyer mensuel',
      nightlyRate: 'Tarif / nuit',
      maxBudget: 'Budget max',
      furnishing: 'Ameublement',
      bills: 'Charges',
      included: 'Incluses',
      excluded: 'Non incluses',
      moveIn: 'Entrée',
      duration: 'Durée',
      flexibility: 'Flexibilité',
      bedrooms: 'Chambres',
      bathrooms: 'Salles de bain',
      size: 'Surface',
      flatmates: 'Colocataires actuels',
      deposit: 'Caution',
      contact: 'Contacter',
      verifiedLister: 'Annonceur vérifié',
      verifiedMember: 'Membre vérifié',
      call: 'Appeler',
      whatsapp: 'WhatsApp Direct',
      msgSentTitle: 'Message envoyé à',
      msgSentSub: 'Enregistré directement dans Supabase messages.',
      signInHint: 'Utilisez Appeler ou WhatsApp Direct à tout moment, ou',
      signInLink: 'connectez-vous',
      signInHintEnd: 'pour envoyer un message intégré.',
      yourContact: 'Votre téléphone / WhatsApp ou email',
      inAppMessage: 'Message intégré',
      sendMessage: 'Envoyer le message',
      backToListings: 'Retour aux annonces',
      amenitiesTitle: 'Équipements & Services',
      amenitiesEmpty: 'Aucun équipement renseigné pour cette annonce.',
      descriptionTitle: 'À propos de ce bien',
      descriptionWantedTitle: 'À propos de cette recherche',
      shareLink: 'Copier / Partager le lien',
      linkCopied: 'Lien copié !',
      notFoundTitle: 'Annonce introuvable',
      notFoundBody:
        'Cette annonce a peut-être été supprimée ou le lien est incorrect.',
      hiddenBadge: 'Occupé / Masqué',
      fullscreenHint: 'Cliquer pour agrandir',
      closeLightbox: 'Fermer la galerie',
    },
    post: {
      titleAvailable: 'Publier un Bien',
      titleWanted: 'Publier une Recherche',
      propertyType: 'Type de bien',
      billingPeriod: 'Période de facturation',
      billingMonth: 'Mensuel (/mois)',
      billingNight: 'Court séjour / Nuitée (/nuit)',
      headline: 'Titre',
      headlineAvailablePh: 'ex. Bel appartement 2 ch. avec balcon à Kimihurura',
      headlineWantedPh: 'ex. Designer cherche chambre calme ou studio à Gasabo',
      city: 'District / Ville',
      neighborhood: 'Quartier / Zone',
      priceAvailable: 'Prix',
      priceWanted: 'Budget Max',
      deposit: 'Caution (RWF, optionnel)',
      availableFrom: 'Disponible dès le',
      targetMoveIn: 'Date souhaitée',
      phone: 'Téléphone / WhatsApp',
      yourName: 'Votre nom (enregistré sur votre profil)',
      furnishedAvailable: 'Meublé',
      furnishedWanted: 'Souhaite meublé',
      billsAvailable: 'Charges incluses',
      billsWanted: 'Charges incluses souhaitées',
      description: 'Description',
      descAvailablePh:
        'Accès route, sécurité, réservoir d’eau, parking, Wi-Fi, proximité marchés ou arrêts...',
      descWantedPh:
        'Partagez votre rythme, besoins, quartiers préférés et durée souhaitée...',
      photosLabel: 'Photos (Supabase Storage · optionnel)',
      photosCount: 'photos',
      dropTitle: 'Glissez-déposez vos photos ici, ou cliquez pour parcourir',
      dropFull: 'Maximum de 5 photos atteint',
      dropHint: 'JPG, PNG ou WEBP · Jusqu’à 5 photos · Max 5 Mo chacune',
      cover: 'Couverture',
      fallbackUrls: 'Ou collez des URL d’images (séparées par virgule ou retour)',
      amenitiesLabel: 'Équipements & Services (sélection multiple)',
      selectedCount: 'sélectionnés',
      uploading: 'Téléversement de',
      publishing: 'Publication...',
      footerHint: 'Envoi vers listing-images & insertion dans listings.',
      cancel: 'Annuler',
      publishAvailable: 'Publier le Bien',
      publishWanted: 'Publier le Profil',
    },
    auth: {
      signIn: 'Connexion',
      createAccount: 'Créer un compte',
      signUp: 'Inscription',
      fullName: 'Nom complet',
      phone: 'Téléphone / WhatsApp',
      email: 'Email',
      password: 'Mot de passe',
      passwordPh: 'Au moins 6 caractères',
      done: 'Terminé',
      confirmSent:
        'Compte créé ! Vérifiez votre boîte mail pour confirmer votre adresse avant de vous connecter.',
      needPost: 'Connectez-vous pour publier un bien ou une recherche.',
      needSave: 'Connectez-vous pour enregistrer des favoris sur votre compte.',
      needMessage:
        'Connectez-vous pour envoyer un message intégré, ou utilisez Appeler / WhatsApp.',
    },
    info: {
      title: 'Comment fonctionne smallbigroom-chambrette',
      step1Title: '01 / Basculez entre deux vues',
      step1Body:
        'Alternez entre Propriétés Disponibles (chambres, studios, appartements, maisons, auberges, bureaux) et Recherche de Logement.',
      step2Title: '02 / Filtrez partout au Rwanda',
      step2Body:
        'Affinez par district, type de bien, budget mensuel ou à la nuit en RWF, meublé et charges incluses.',
      step3Title: '03 / Contact direct',
      step3Body:
        'Appelez, écrivez sur WhatsApp ou envoyez un message intégré sans intermédiaires. Gérez vos annonces dans Mon Compte.',
      dataSource: 'Source de données :',
      connected: 'Tables Supabase connectées en direct',
      needsConfig: 'Configuration requise dans .env.local',
      gotIt: 'Compris',
    },
    account: {
      title: 'Mon Compte',
      tabListings: 'Mes Annonces',
      tabInbox: 'Messagerie',
      emptyListingsTitle: 'Aucune annonce publiée',
      emptyListingsBody:
        'Publiez votre premier bien ou profil pour gérer la disponibilité, les prix et les messages ici.',
      active: 'Active',
      hidden: 'Occupé / Masqué',
      edit: 'Modifier',
      saveChanges: 'Enregistrer',
      cancel: 'Annuler',
      hideBtn: 'Marquer occupé',
      activateBtn: 'Réactiver',
      deleteBtn: 'Supprimer',
      confirmDelete: 'Confirmer',
      emptyInboxTitle: 'Votre messagerie est vide',
      emptyInboxBody:
        'Les messages envoyés et reçus au sujet des annonces apparaîtront groupés ici.',
      backToThreads: 'Toutes les conversations',
      replyPlaceholder: 'Écrire une réponse...',
      sendReply: 'Envoyer',
      you: 'Vous',
      loading: 'Chargement...',
      updatedToast: 'Annonce mise à jour',
      deletedToast: 'Annonce supprimée',
    },
    toasts: {
      signedIn: 'Connecté à Supabase',
      signedOut: 'Déconnecté',
      saved: 'Ajouté aux favoris',
      unsaved: 'Retiré des favoris',
      messageSent: 'Message envoyé à',
      publishedProperty: 'publié en direct',
      publishedProfile: 'Profil de recherche publié en direct',
    },
  },
} as const
