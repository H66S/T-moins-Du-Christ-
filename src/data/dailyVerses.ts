import type { TestimonyCategory } from '../types/testimony';

export interface DailyVerse {
  reference: string;
  text: string;
  meditation: string;
  category: TestimonyCategory;
}

export const DAILY_VERSES: readonly DailyVerse[] = [
  {
    reference: 'Psaume 34:5',
    text: "J'ai cherché l'Éternel, et il m'a répondu ; il m'a délivré de toutes mes frayeurs.",
    meditation:
      "Prenez un instant pour vous rappeler une inquiétude que vous avez remise entre les mains de Dieu. Comment Sa paix vous a-t-elle rejoint au moment où vous vous y attendiez le moins ?",
    category: 'Délivrance',
  },
  {
    reference: 'Ésaïe 41:10',
    text: 'Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu ; je te fortifie, je viens à ton secours.',
    meditation:
      "La promesse de la présence de Dieu précède toujours le secours visible. Aujourd'hui, méditez sur la manière dont Il vous a fortifié dans une saison d'incertitude.",
    category: 'Paix',
  },
  {
    reference: 'Philippiens 4:6-7',
    text: 'Ne vous inquiétez de rien ; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces.',
    meditation:
      "Remercier Dieu avant même de voir la réponse transforme l'anxiété en espérance. Quelle action de grâces pouvez-vous Lui offrir aujourd'hui ?",
    category: 'Paix',
  },
  {
    reference: 'Jérémie 29:11',
    text: "Car je connais les projets que j'ai formés sur vous, dit l'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l'espérance.",
    meditation:
      "Même lorsque le chemin semble sinueux, la fidélité de Dieu trace une issue pleine d'espérance. Repensez à une porte que Dieu a ouverte pour vous.",
    category: 'Orientation',
  },
  {
    reference: 'Psaume 23:1',
    text: "L'Éternel est mon berger : je ne manquerai de rien.",
    meditation:
      "Dieu veille avec tendresse sur vos besoins matériels, intérieurs et familiaux. Comment avez-vous expérimenté Sa provision au moment opportun ?",
    category: 'Provision',
  },
  {
    reference: 'Psaume 107:20',
    text: "Il envoya sa parole et les guérit, il les fit échapper de la fosse.",
    meditation:
      "La Parole de Dieu restaure le corps, l'âme et le cœur. Si le Seigneur vous a relevé ou guéri, votre témoignage peut raviver la foi d'un autre.",
    category: 'Guérison',
  },
  {
    reference: 'Psaume 121:1-2',
    text: "Je lève mes yeux vers les montagnes... D'où me viendra le secours ? Le secours me vient de l'Éternel, qui a fait les cieux et la terre.",
    meditation:
      "Détourner le regard de la hauteur de l'obstacle vers la grandeur du Créateur change toute perspective. Racontez un moment où Son secours est arrivé.",
    category: 'Délivrance',
  },
  {
    reference: 'Matthieu 11:28',
    text: 'Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos.',
    meditation:
      "Le repos promis par le Christ est une restauration profonde de l'être. Prenez un temps de silence pour déposer vos fardeaux devant Lui.",
    category: 'Paix',
  },
  {
    reference: 'Proverbes 3:5-6',
    text: "Confie-toi en l'Éternel de tout ton cœur, et ne t'appuie pas sur ta sagesse ; reconnais-le dans toutes tes voies, et il aplanira tes sentiers.",
    meditation:
      "Faire confiance à Dieu, c'est accepter qu'Il voie plus loin que notre compréhension immédiate. Quelle direction claire avez-vous reçue après avoir prié ?",
    category: 'Orientation',
  },
  {
    reference: 'Josué 24:15',
    text: "Moi et ma maison, nous servirons l'Éternel.",
    meditation:
      "La grâce de Dieu touche et réconcilie les foyers. Méditez sur ce que Dieu a restauré ou protégé au sein de votre famille.",
    category: 'Famille',
  },
  {
    reference: 'Romains 8:28',
    text: 'Nous savons, du reste, que toutes choses concourent au bien de ceux qui aiment Dieu.',
    meditation:
      "Dieu sait tisser même nos épreuves passées pour en faire surgir un bien durable. Avec le recul, quel bien Dieu a-t-il tiré d'une situation difficile ?",
    category: 'Orientation',
  },
  {
    reference: '2 Corinthiens 12:9',
    text: 'Ma grâce te suffit, car ma puissance s’accomplit dans la faiblesse.',
    meditation:
      "Là où nos forces s'arrêtent, la grâce de Dieu prend le relais. Témoigner de cette force reçue dans la fragilité encourage profondément ceux qui doutent.",
    category: 'Guérison',
  },
  {
    reference: 'Philippiens 4:19',
    text: 'Et mon Dieu pourvoira à tous vos besoins selon sa richesse, avec gloire, en Jésus-Christ.',
    meditation:
      "La générosité de Dieu dépasse souvent nos calculs humains. Souvenez-vous d'une provision inattendue arrivée au moment exact où elle était nécessaire.",
    category: 'Provision',
  },
  {
    reference: 'Psaume 30:3',
    text: "Éternel, mon Dieu ! j'ai crié à toi, et tu m'as guéri.",
    meditation:
      "Rendre grâce publiquement pour une guérison, physique ou intérieure, honore la fidélité de Celui qui écoute chaque cri du cœur.",
    category: 'Guérison',
  },
  {
    reference: 'Jean 14:27',
    text: 'Je vous laisse la paix, je vous donne ma paix. Que votre cœur ne se trouble point, et ne s’alarme point.',
    meditation:
      "La paix que donne le Seigneur ne dépend pas de l'absence de tempête, mais de Sa présence au milieu de la tempête.",
    category: 'Paix',
  },
  {
    reference: 'Lamentations 3:22-23',
    text: "Les bontés de l'Éternel ne sont pas épuisées, ses compassions ne sont pas à leur terme ; elles se renouvellent chaque matin.",
    meditation:
      "Chaque nouveau matin porte une grâce fraîche. Quelle bonté de Dieu avez-vous reconnue dans votre quotidien récemment ?",
    category: 'Provision',
  },
  {
    reference: 'Psaume 138:8',
    text: "L'Éternel agira en ma faveur. Éternel, ta bonté dure toujours.",
    meditation:
      "Dieu n'abandonne pas l'œuvre qu'Il a commencée dans votre vie. Prenez un moment pour Lui confier ce qui reste encore en chemin.",
    category: 'Orientation',
  },
  {
    reference: 'Ésaïe 40:31',
    text: "Ceux qui se confient en l'Éternel renouvellent leur force. Ils prennent le vol comme les aigles.",
    meditation:
      "Attendre en Dieu n'est jamais du temps perdu : c'est là que l'âme reprend souffle et hauteur.",
    category: 'Délivrance',
  },
  {
    reference: 'Psaume 127:1',
    text: "Si l'Éternel ne bâtit la maison, ceux qui la bâtissent travaillent en vain.",
    meditation:
      "Inviter Dieu au centre de nos projets familiaux et professionnels change la solidité de tout ce que nous construisons.",
    category: 'Famille',
  },
  {
    reference: 'Psaume 46:2',
    text: 'Dieu est pour nous un refuge et un appui, un secours qui ne manque jamais dans la détresse.',
    meditation:
      "Un refuge est un lieu où l'on retrouve souffle et sécurité. Quand Dieu a-t-Il été votre abri sûr ?",
    category: 'Délivrance',
  },
  {
    reference: 'Psaume 27:1',
    text: "L'Éternel est ma lumière et mon salut : de qui aurais-je crainte ?",
    meditation:
      "Lorsque la lumière de Dieu éclaire un domaine obscur de notre vie, la peur recule. Quelle clarté Dieu vous a-t-Il accordée ?",
    category: 'Délivrance',
  },
  {
    reference: 'Ésaïe 43:2',
    text: "Si tu traverses les eaux, je serai avec toi ; et les fleuves, ils ne te submergeront point.",
    meditation:
      "Dieu ne promet pas l'absence de traversées, mais Sa présence infaillible au cœur des flots.",
    category: 'Paix',
  },
  {
    reference: 'Psaume 37:5',
    text: "Recommande ton sort à l'Éternel, mets en lui ta confiance, et il agira.",
    meditation:
      "Remettre sa route à Dieu libère de la pression de tout maîtriser seul. Racontez comment Dieu a agi après que vous ayez lâché prise.",
    category: 'Orientation',
  },
  {
    reference: 'Éphésiens 3:20',
    text: "Or, à celui qui peut faire, par la puissance qui agit en nous, infiniment au-delà de tout ce que nous demandons ou pensons.",
    meditation:
      "Nos prières les plus audacieuses restent encore en deçà de ce que Dieu sait accomplir avec bonté.",
    category: 'Provision',
  },
  {
    reference: 'Psaume 103:2-3',
    text: "Mon âme, bénis l'Éternel, et n'oublie aucun de ses bienfaits ! C'est lui qui pardonne toutes tes iniquités, qui guérit toutes tes maladies.",
    meditation:
      "Prendre le temps de nommer les bienfaits de Dieu réveille la reconnaissance et chasse le découragement.",
    category: 'Guérison',
  },
  {
    reference: 'Matthieu 19:26',
    text: "Aux hommes cela est impossible, mais à Dieu tout est possible.",
    meditation:
      "Lorsque les portes humaines semblent fermées, Dieu ouvre des chemins inédits. Quelle situation impossible Dieu a-t-Il débloquée ?",
    category: 'Délivrance',
  },
  {
    reference: 'Colossiens 3:15',
    text: "Et que la paix de Christ, à laquelle vous avez été appelés pour former un seul corps, règne dans vos cœurs.",
    meditation:
      "La paix du Christ apaise les tensions intérieures comme les relations familiales. Comment cette paix a-t-elle réconcilié ou apaisé votre entourage ?",
    category: 'Famille',
  },
  {
    reference: 'Psaume 91:1-2',
    text: "Celui qui demeure sous l'abri du Très-Haut repose à l'ombre du Tout-Puissant.",
    meditation:
      "Demeurer dans la prière, c'est trouver un abri paisible face aux tempêtes du quotidien.",
    category: 'Paix',
  },
  {
    reference: 'Deutéronome 31:8',
    text: "L'Éternel marchera lui-même devant toi, il sera lui-même avec toi, il ne te délaissera point.",
    meditation:
      "Avant même que vous n'arriviez à demain, Dieu vous y précède déjà.",
    category: 'Orientation',
  },
  {
    reference: 'Psaume 118:24',
    text: "C'est ici la journée que l'Éternel a faite : qu'elle soit pour nous un sujet d'allégresse et de joie !",
    meditation:
      "Même une journée ordinaire peut devenir un motif de gratitude lorsque l'on reconnaît le don de la vie et la présence de Dieu.",
    category: 'Provision',
  },
  {
    reference: 'Actes 16:31',
    text: "Crois au Seigneur Jésus, et tu seras sauvé, toi et ta famille.",
    meditation:
      "Dieu entend les prières persévérantes portées pour nos proches, nos enfants et nos parents.",
    category: 'Famille',
  },
];

export function getDateForOffset(offsetDays: number, baseDate: Date = new Date()): Date {
  return new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
}

export function getDailyVerse(date: Date = new Date()): DailyVerse {
  const utcDayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  const index = ((utcDayNumber % DAILY_VERSES.length) + DAILY_VERSES.length) % DAILY_VERSES.length;
  return DAILY_VERSES[index];
}
