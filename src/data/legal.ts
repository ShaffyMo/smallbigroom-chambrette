import type { Language } from '../lib/i18n.ts'

export type LegalPageKey = 'terms' | 'privacy'

interface LegalText {
  title: string
  intro: string
  sections: Array<{ heading: string; paragraphs?: string[]; items?: string[] }>
}

/** Change this whenever the text below changes. */
export const LEGAL_UPDATED = '2027-01-02'

/**
 * Keep the privacy text true to what the site does. Update it when the site
 * starts to collect something new or uses another service.
 */
export const LEGAL: Record<Language, Record<LegalPageKey, LegalText>> = {
  en: {
    terms: {
      title: 'Terms of use',
      intro:
        'These are the rules for using smallbigroom-chambrette.com. By creating an account or posting an ad, you agree to them.',
      sections: [
        {
          heading: 'What the site does',
          paragraphs: [
            'We help people in Rwanda find rooms, homes and flatmates. Owners and seekers post their own ads and contact each other directly.',
            'We do not own, rent out or inspect the places listed. We are not a broker, and we are not part of any agreement between you and another member.',
          ],
        },
        {
          heading: 'Your account',
          items: [
            'You must be at least 18 years old.',
            'Give your real name and a phone number that works.',
            'Keep your password to yourself. You are responsible for what is done with your account.',
          ],
        },
        {
          heading: 'Your ads and messages',
          items: [
            'Only offer a place you have the right to rent out.',
            'Keep the price, photos and details true and up to date. Mark the ad as occupied when the place is taken.',
            'Only use photos and text you have the right to use. They stay yours, and you let us show them on the site.',
            'Do not post scams, hate, harassment, spam or anything illegal.',
          ],
        },
        {
          heading: 'Stay safe',
          items: [
            'Visit the place and check who you are dealing with before you pay anything.',
            'Never send a deposit for a place you have not seen.',
            'Use "Report listing" on an ad that looks wrong.',
          ],
        },
        {
          heading: 'What we can do',
          paragraphs: [
            'We can remove ads and close accounts that break these rules. We try to keep the site working and free of bad ads, but we cannot promise that every ad is accurate, every member is honest, or the site is always available.',
            'A verified badge does not guarantee a member or a place. Always check for yourself.',
          ],
        },
        {
          heading: 'Changes',
          paragraphs: [
            'We may update these terms. The date at the top shows the latest version.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Privacy policy',
      intro:
        'This page explains what we keep about you, who can see it, and how to have it removed.',
      sections: [
        {
          heading: 'What we keep',
          items: [
            'Your account: email address, password (stored in scrambled form), name and phone number.',
            'Your profile, if you fill it in: photo, occupation and a short text about you.',
            'Your ads, including photos, and any answers such as age, gender or smoking.',
            'Messages you send on the site, ads and searches you save, and reports you make.',
          ],
        },
        {
          heading: 'What everyone can see',
          items: [
            'Everything in your ads, including the phone number and email address you put on them.',
            'Your name, photo, occupation and the text about you.',
            'We look at new ads, changed ads and new photos first. They are public once we approve them.',
          ],
        },
        {
          heading: 'What stays private',
          items: [
            'The email address of your account and the phone number in your profile are not shown to other members.',
            'Messages can be read by you and the person you write to. We may look at them if we need to handle a report or fix a problem.',
          ],
        },
        {
          heading: 'How we use it',
          paragraphs: [
            'We use your details to run the site: to show your ads, deliver messages, and email you about your account, new messages and saved searches. You can turn message and search emails off in My Account, under Profile.',
            'We do not sell your details, and we do not show advertising or use advertising trackers.',
          ],
        },
        {
          heading: 'Services that help us',
          paragraphs: [
            'These companies handle some data so the site can work, and may do so outside Rwanda: Supabase (database, accounts and photos), Vercel (website hosting), Resend (emails), Google Fonts (lettering) and OpenStreetMap (the map).',
          ],
        },
        {
          heading: 'On your device',
          paragraphs: [
            'Your browser remembers that you are signed in, your language, and whether you prefer the list or the map.',
          ],
        },
        {
          heading: 'Your choices',
          paragraphs: [
            'You can change your profile and delete your ads at any time in My Account. To get a copy of your details or have your whole account deleted, contact us using the details below.',
          ],
        },
      ],
    },
  },
  fr: {
    terms: {
      title: 'Conditions d’utilisation',
      intro:
        'Voici les règles d’utilisation de smallbigroom-chambrette.com. En créant un compte ou en publiant une annonce, vous les acceptez.',
      sections: [
        {
          heading: 'Ce que fait le site',
          paragraphs: [
            'Nous aidons les gens au Rwanda à trouver des chambres, des logements et des colocataires. Les propriétaires et les personnes qui cherchent publient leurs annonces et se contactent directement.',
            'Nous ne possédons, ne louons et ne visitons pas les logements proposés. Nous ne sommes pas une agence et ne participons à aucun accord entre vous et un autre membre.',
          ],
        },
        {
          heading: 'Votre compte',
          items: [
            'Vous devez avoir au moins 18 ans.',
            'Donnez votre vrai nom et un numéro de téléphone qui fonctionne.',
            'Gardez votre mot de passe pour vous. Vous êtes responsable de ce qui est fait avec votre compte.',
          ],
        },
        {
          heading: 'Vos annonces et messages',
          items: [
            'Ne proposez qu’un logement que vous avez le droit de louer.',
            'Le prix, les photos et les détails doivent être vrais et à jour. Marquez l’annonce comme occupée quand le logement est pris.',
            'N’utilisez que des photos et des textes que vous avez le droit d’utiliser. Ils restent à vous, et vous nous autorisez à les afficher sur le site.',
            'Pas d’arnaque, de haine, de harcèlement, de spam ni de contenu illégal.',
          ],
        },
        {
          heading: 'Votre sécurité',
          items: [
            'Visitez le logement et vérifiez à qui vous avez affaire avant de payer quoi que ce soit.',
            'N’envoyez jamais de caution pour un logement que vous n’avez pas vu.',
            'Utilisez « Signaler l’annonce » si une annonce semble douteuse.',
          ],
        },
        {
          heading: 'Ce que nous pouvons faire',
          paragraphs: [
            'Nous pouvons retirer les annonces et fermer les comptes qui ne respectent pas ces règles. Nous faisons de notre mieux pour que le site fonctionne sans mauvaises annonces, mais nous ne pouvons pas promettre que chaque annonce est exacte, que chaque membre est honnête ou que le site est toujours disponible.',
            'Le badge vérifié ne garantit ni un membre ni un logement. Vérifiez toujours vous-même.',
          ],
        },
        {
          heading: 'Modifications',
          paragraphs: [
            'Nous pouvons modifier ces conditions. La date en haut de la page indique la dernière version.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Confidentialité',
      intro:
        'Cette page explique ce que nous conservons sur vous, qui peut le voir et comment le faire supprimer.',
      sections: [
        {
          heading: 'Ce que nous conservons',
          items: [
            'Votre compte : adresse e-mail, mot de passe (enregistré sous forme brouillée), nom et numéro de téléphone.',
            'Votre profil, si vous le remplissez : photo, profession et un court texte sur vous.',
            'Vos annonces, avec les photos et vos réponses éventuelles, comme l’âge, le genre ou le tabac.',
            'Les messages envoyés sur le site, les annonces et recherches enregistrées, et vos signalements.',
          ],
        },
        {
          heading: 'Ce que tout le monde peut voir',
          items: [
            'Tout le contenu de vos annonces, y compris le numéro de téléphone et l’adresse e-mail que vous y mettez.',
            'Votre nom, votre photo, votre profession et le texte sur vous.',
            'Nous regardons d’abord les nouvelles annonces, les annonces modifiées et les nouvelles photos. Elles sont publiques une fois validées.',
          ],
        },
        {
          heading: 'Ce qui reste privé',
          items: [
            'L’adresse e-mail de votre compte et le numéro de téléphone de votre profil ne sont pas montrés aux autres membres.',
            'Les messages peuvent être lus par vous et par la personne à qui vous écrivez. Nous pouvons les consulter si c’est nécessaire pour traiter un signalement ou régler un problème.',
          ],
        },
        {
          heading: 'Comment nous l’utilisons',
          paragraphs: [
            'Nous utilisons vos informations pour faire fonctionner le site : afficher vos annonces, transmettre les messages et vous écrire au sujet de votre compte, des nouveaux messages et de vos recherches. Vous pouvez désactiver les e-mails de messages et de recherches dans Mon Compte, sous Profil.',
            'Nous ne vendons pas vos informations, et nous n’utilisons ni publicité ni traceurs publicitaires.',
          ],
        },
        {
          heading: 'Les services qui nous aident',
          paragraphs: [
            'Ces entreprises traitent certaines données pour que le site fonctionne, parfois hors du Rwanda : Supabase (base de données, comptes et photos), Vercel (hébergement du site), Resend (e-mails), Google Fonts (polices) et OpenStreetMap (carte).',
          ],
        },
        {
          heading: 'Sur votre appareil',
          paragraphs: [
            'Votre navigateur retient que vous êtes connecté, votre langue et votre choix entre la liste et la carte.',
          ],
        },
        {
          heading: 'Vos choix',
          paragraphs: [
            'Vous pouvez modifier votre profil et supprimer vos annonces à tout moment dans Mon Compte. Pour obtenir une copie de vos informations ou faire supprimer tout votre compte, contactez-nous aux coordonnées ci-dessous.',
          ],
        },
      ],
    },
  },
}
