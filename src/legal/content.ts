// STARTING TEMPLATES, not legal advice. Fill in the details in src/brand.ts, then have a lawyer in your
// country read both pages before you take payments or accept users from other countries.
// They describe what this FREE version actually does: no accounts, no payments, nothing sent to a database.
// If you add accounts, payments, analytics, ads or any new data, update the text to match.
import { APP_NAME, COMPANY_NAME, CONTACT_EMAIL, COUNTRY } from "../brand";

export type LegalDoc = { title: string; sections: Array<{ h: string; p: string[] }> };

export const PRIVACY: LegalDoc = {
  title: "Privacy Policy",
  sections: [
    { h: "Who we are", p: [`${APP_NAME} is run by ${COMPANY_NAME} ("we", "us"), based in ${COUNTRY}. You can reach us at ${CONTACT_EMAIL}.`] },
    { h: "What stays on your device", p: [
      "The game uses your camera to see your body movements. This happens inside your browser, on your device. Your camera video is never uploaded, recorded or stored by us.",
      "Your browser also stores two small things on your device: your best scores and whether you have seen the intro. You can clear them at any time in your browser settings.",
    ] },
    { h: "What we collect", p: [
      "There are no accounts, and we do not collect your name, email address, scores or any other personal information in a database of our own.",
      "We do not use advertising or analytics trackers, and we do not set tracking cookies.",
    ] },
    { h: "Hosting", p: ["The site is hosted by Netlify. Like most web hosts, Netlify may log technical details of each visit, such as your IP address, the pages requested and your browser type, for security and to run the service. See Netlify's own privacy policy for how it handles that."] },
    { h: "Children", p: [`${APP_NAME} is not meant for children under 13 to use on their own. Children should play with an adult nearby.`] },
    { h: "Security", p: ["The site is served over an encrypted connection. Because your camera video never leaves your device, it cannot be seen by us or anyone else through this service."] },
    { h: "Your rights", p: [`Because we hold no personal data about you, there is usually nothing to access or delete. If you think we hold something about you, or you have a question, email ${CONTACT_EMAIL}. Depending on where you live, you may have further rights under local law, including the right to complain to your data protection authority.`] },
    { h: "Changes", p: ["If we change this policy, for example if accounts or payments are added in future, we will update the date at the top and describe the change here before it starts."] },
    { h: "Contact", p: [`Questions or requests: ${CONTACT_EMAIL}.`] },
  ],
};

export const TERMS: LegalDoc = {
  title: "Terms of Service",
  sections: [
    { h: "Agreement", p: [`By using ${APP_NAME} you agree to these terms and to our Privacy Policy. If you do not agree, please do not use the service. ${APP_NAME} is provided by ${COMPANY_NAME} ("we", "us").`] },
    { h: "Play safely", p: [
      `${APP_NAME} asks you to move your body. Before you play, clear the space around you of people, pets and objects, and wear suitable shoes. Warm up gently, take breaks, and stop straight away if something hurts or you feel unwell.`,
      "If you have a health condition, are pregnant, or are unsure whether this kind of exercise is right for you, talk to a doctor first. The game is entertainment and is not medical or fitness advice. Children should play with an adult nearby. You play at your own risk.",
    ] },
    { h: "Free to use", p: ["The service is currently free. We may add paid features in future; if we do, we will explain the terms clearly before you pay for anything."] },
    { h: "What you may not do", p: ["Do not copy, reverse engineer or resell the service; use bots or scripts to play it; try to break or overload the service; or use it for anything unlawful."] },
    { h: "Our content", p: [`The games, artwork, code, names and design in ${APP_NAME} belong to us or our licensors. We give you a personal, non-exclusive, non-transferable licence to use the service for your own entertainment.`] },
    { h: "Changes and availability", p: ["We may change, pause or stop parts of the service. We do not promise it will always be available or error-free, and tracking accuracy depends on your camera, lighting and surroundings."] },
    { h: "Disclaimers", p: ["The service is provided as it is, without warranties of any kind, to the extent the law allows."] },
    { h: "Limit of liability", p: ["To the extent the law allows, we are not liable for indirect or consequential losses, or for injury or damage caused by how you choose to use the game. Nothing in these terms limits liability that cannot lawfully be limited."] },
    { h: "Governing law", p: [`These terms are governed by the laws of ${COUNTRY}, without affecting any consumer rights you have under the law of the place where you live.`] },
    { h: "Changes to these terms", p: ["We may update these terms. We will change the date at the top, and tell you about significant changes. If you keep using the service after a change, you accept the new terms."] },
    { h: "Contact", p: [`${CONTACT_EMAIL}`] },
  ],
};
