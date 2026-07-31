import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How ZodiaPet collects, uses, stores, and protects your information.",
};

const sections: LegalSection[] = [
  {
    title: "1. Information we collect",
    items: [
      "Companion details you provide, such as name, birthday, zodiac information, and personality choices.",
      "Photos you choose to upload to create an AI Memory, together with the scene and companion details used for that request.",
      "Generated companion and Memory images or videos, prompts, generation status, feedback, and download or sharing events.",
      "An email address only when you voluntarily provide one for account, companion, support, or future access features.",
      "Basic technical information supplied by our hosting and security providers, which may include IP address, browser type, device data, timestamps, and error logs.",
    ],
  },
  {
    title: "2. How we use information",
    items: [
      "Create and preserve your companion and its visual identity.",
      "Generate, display, unlock, download, and share your AI Memories.",
      "Screen generation prompts through Creem's Content Moderation API to prevent prohibited or unsafe AI image or video generation.",
      "Operate, secure, troubleshoot, and improve ZodiaPet.",
      "Measure limited product activity, manage generation limits, prevent abuse, and respond to support or privacy requests.",
    ],
  },
  {
    title: "3. Photos and AI processing",
    paragraphs: [
      "When you create an AI Memory image or video, the generation prompt is screened by Creem's Content Moderation API before any generation model is called. Flagged or denied requests are blocked. If allowed, your uploaded photo, companion reference image, generated Memory image, appearance description, and selected scene may be sent to the image- or video-generation provider configured for ZodiaPet. Depending on our current infrastructure, that provider may be Volcengine, OpenAI, Hugging Face, or another disclosed replacement provider.",
      "Only upload a photo that you have the right and permission to use. Do not upload sensitive documents, intimate imagery, or a photo of a person under 13.",
    ],
  },
  {
    title: "4. Storage and visibility",
    paragraphs: [
      "ZodiaPet uses hosting and storage providers such as Vercel and Supabase. Source photos, companion references, and original Memory images are intended to be stored privately. A watermarked preview may be served through a public image URL, which means anyone who obtains that exact URL may be able to view it. Do not create or share a Memory you expect to remain completely confidential.",
    ],
  },
  {
    title: "5. Sharing and service providers",
    paragraphs: [
      "We disclose information only as needed to operate the service, comply with law, protect users and ZodiaPet, or complete an action you request. Service providers may process information for hosting, database and object storage, AI image generation, security, analytics, email delivery, and future payment processing. We do not currently sell personal information or use it for cross-context behavioral advertising.",
    ],
  },
  {
    title: "6. Retention and deletion",
    paragraphs: [
      "We retain information for as long as reasonably needed to provide the service, preserve a companion or Memory you asked us to save, prevent fraud, resolve disputes, and meet legal obligations. Retention may vary by record and provider, and deletion from backups may take additional time.",
      "You may request access to or deletion of your information by contacting us. We may need enough information to verify that the request concerns you. Deleting source data may make a companion or Memory unavailable.",
    ],
  },
  {
    title: "7. Children",
    paragraphs: [
      "ZodiaPet is not intended for children under 13, and people under 13 may not submit personal information or upload photos. If we learn that we collected personal information from a child under 13, we will take reasonable steps to delete it. A parent or guardian who believes this occurred should contact us promptly.",
    ],
  },
  {
    title: "8. Security and international processing",
    paragraphs: [
      "We use reasonable technical and organizational safeguards, but no online system is completely secure. Our providers may process information in the United States, China, or other countries where they operate, subject to their terms and applicable law.",
    ],
  },
  {
    title: "9. Your choices and rights",
    paragraphs: [
      "Depending on where you live, you may have rights to request access, correction, deletion, or a copy of personal information, or to object to certain processing. You can also choose not to upload a photo or provide an email address. We will respond to valid requests as required by applicable law.",
    ],
  },
  {
    title: "10. Changes and contact",
    paragraphs: [
      "We may update this policy as ZodiaPet evolves. We will post the revised version here and update the date above. For privacy questions or requests, contact joydehuang@gmail.com.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Your data, treated with care"
      title="Privacy Policy"
      introduction="This Privacy Policy explains how ZodiaPet handles information when you discover a companion, upload a photo, create an AI Memory, or otherwise use our website."
      sections={sections}
    />
  );
}
