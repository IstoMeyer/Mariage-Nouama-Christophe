
import nodemailer from "nodemailer";

export default async (request) => {
  if (request.method !== "POST") {
    return Response.json(
      { success: false, error: "Method not allowed" },
      { status: 405 }
    );
  }

  const email = process.env.TITAN_EMAIL;
  const password = process.env.TITAN_PASSWORD;
  const host = process.env.TITAN_SMTP_HOST;
  const recipientEmail = "mariage@nouamachristophe.com";

  if (!email || !password || !host) {
    return Response.json(
      { success: false, error: "Missing SMTP configuration" },
      { status: 500 }
    );
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { success: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  const guestEmail = typeof payload.email === "string" ? payload.email.trim() : "";
  const participation = typeof payload.participation === "string" ? payload.participation.trim() : "";
  const participationAmount = Number(participation);

  if (!message || message.length > 2000) {
    return Response.json(
      { success: false, error: "Le message est requis et doit contenir au maximum 2000 caractères." },
      { status: 400 }
    );
  }

  if (!guestEmail || guestEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
    return Response.json(
      { success: false, error: "Adresse email invalide." },
      { status: 400 }
    );
  }

  if (
    !participation ||
    !Number.isFinite(participationAmount) ||
    participationAmount < 10 ||
    participationAmount % 10 !== 0
  ) {
    return Response.json(
      { success: false, error: "Veuillez indiquer une participation valide en tranches de 10,00 CHF." },
      { status: 400 }
    );
  }

  try {
    const transporter = nodemailer.createTransport({
      host: host,
      port: 465,
      secure: true,
      auth: {
        user: email,
        pass: password
      }
    });

    await Promise.all([
      transporter.sendMail({
        from: email,
        to: recipientEmail,
        replyTo: guestEmail,
        subject: "Nouvelle participation à notre liste de mariage",
        text: `${message}\n\nParticipation au voyage de noces : ${participationAmount.toFixed(2)} CHF\n\nAdresse email pour répondre : ${guestEmail}`
      }),
      transporter.sendMail({
        from: email,
        to: guestEmail,
        replyTo: recipientEmail,
        subject: "Confirmation de votre participation au voyage de noces",
        text: `Chers amis, chère famille,

Nous tenons à vous remercier du fond du cœur pour votre présence à notre mariage. Nous avons été très heureux de partager cette journée si spéciale avec vous, remplie d’amour, de joie et de merveilleux souvenirs.

Un grand merci également pour votre participation à notre voyage de noces.

Grâce à votre contribution, nous allons pouvoir vivre de merveilleux moments en Australie, découvrir de nouveaux horizons et créer des souvenirs inoubliables pour le début de notre vie de jeunes mariés.

Pour votre participation, vous avez la possibilité de choisir le moyen de paiement qui vous convient le mieux.
Montant indiqué dans votre formulaire : ${participationAmount.toFixed(2)} CHF

Euro

Bénéficiaire : Christophe Pierre Meyer
IBAN : LT48 3250 0014 4684 1699
BIC : REVOLT21
Nom et adresse de la banque : Revolut Bank UAB, Konstitucijos ave. 21B, 08130, Vilnius, Lithuania
Numéro BIC de la banque correspondante : CHASDEFX

Franc suisse

Bénéficiaire : Revolut Bank UAB
Adresse du bénéficiaire : Konstitucijos ave. 21B, 08130, Vilnius, Lithuania
IBAN : CH38 0900 00FH 1638 5932 3
Message au destinataire (référence) : Christophe Pierre Meyer, CH
Nom et adresse de la banque : PostFinance AG, Mingerstrasse 20, 3030, Bern, Switzerland

Encore un immense merci pour votre présence, votre contribution, votre affection et toutes vos belles attentions.

Nous nous réjouissons de partager avec vous les souvenirs de ce magnifique voyage, auquel vous aurez contribué. ❤️

Avec toute notre affection,

Nouama et Christophe`
      })
    ]);

    return Response.json({
      success: true,
      message: "Email envoyé avec succès via Titan"
    });

 
} catch (error) {
  console.error("Titan SMTP error:", error.message);

  return Response.json(
    {
      success: false,
      error: "Erreur SMTP Titan",
      code: error.code || "UNKNOWN",
      command: error.command || "UNKNOWN"
    },
    { status: 500 }
  );
}

};

// Adresse de la fonction sur ton site
export const config = {
  path: "/api/send-email"
};
