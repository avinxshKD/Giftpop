import type { Language } from "./i18n";

// The English wording is the stored value, including for gifts made before localization.
const predictions = [
  { en: "A group chat plan will actually happen. Pack a bag.",
    es: "Por fin se hará realidad un plan del chat de grupo. Prepara la maleta.",
    fr: "Cette fois, la sortie prévue dans le groupe de discussion aura vraiment lieu. Fais ta valise.",
    pt: "Um plano do grupo de mensagens vai sair do papel. Arrume as malas." },
  { en: "Your most chaotic decision will make a great story by June.",
    es: "Para junio, tu decisión más caótica será una gran anécdota.",
    fr: "D’ici juin, ta décision la plus folle fera une histoire géniale à raconter.",
    pt: "Até junho, sua decisão mais caótica vai render uma ótima história." },
  { en: "Your screen time will go down. Your bank balance will go up.",
    es: "Pasarás menos tiempo frente a la pantalla y tendrás más dinero en el banco.",
    fr: "Ton temps d’écran va baisser. Ton solde bancaire va grimper.",
    pt: "Seu tempo de tela vai diminuir. Seu saldo no banco vai aumentar." },
  { en: "Someone you miss will text first.",
    es: "Alguien a quien echas de menos te escribirá primero.",
    fr: "Quelqu’un qui te manque t’écrira en premier.",
    pt: "Alguém de quem você sente saudade vai mandar mensagem primeiro." },
  { en: "You’ll find your favorite place by taking a wrong turn.",
    es: "Te equivocarás de camino y encontrarás tu lugar favorito.",
    fr: "Tu découvriras ton endroit préféré en te trompant de chemin.",
    pt: "Você vai errar o caminho e descobrir seu lugar favorito." },
  { en: "A suspiciously small idea will turn into a very big win.",
    es: "Una idea diminuta se convertirá en un gran éxito.",
    fr: "Une toute petite idée va déboucher sur une grande victoire.",
    pt: "Uma ideia pequenininha vai virar uma grande conquista." },
  { en: "A friend will introduce you to your new favorite person.",
    es: "Un amigo te presentará a tu nueva persona favorita.",
    fr: "Un ami te présentera ta nouvelle personne préférée.",
    pt: "Um amigo vai apresentar você à sua nova pessoa favorita." },
  { en: "This is the year the side quest becomes the main story.",
    es: "Este año, la misión secundaria será la historia principal.",
    fr: "Cette année, la quête secondaire deviendra l’aventure principale.",
    pt: "Este ano, a missão secundária vira a história principal." },
  { en: "Something you made for fun will pay a very real bill.",
    es: "Algo que hiciste por diversión acabará pagando una factura de verdad.",
    fr: "Un projet lancé juste pour le plaisir paiera une vraie facture.",
    pt: "Algo que você fez por diversão vai pagar uma conta de verdade." },
  { en: "In 2027, the meeting really will be an email.",
    es: "En 2027, esa reunión por fin será un correo.",
    fr: "En 2027, cette réunion sera enfin remplacée par un e-mail.",
    pt: "Em 2027, aquela reunião finalmente vai virar um e-mail." },
] satisfies Record<Language, string>[];

export const fortunes = predictions.map(item => item.en);
export const translatedFortune = (text: string, lang: Language) =>
  predictions.find(item => item.en === text)?.[lang] ?? text;
