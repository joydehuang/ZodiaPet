import { NextResponse } from "next/server";
import {
  findOrCreateUser,
  saveCompanionOwnership,
  usesSupabasePersistence,
} from "@/lib/persistence/repository";
import { sendCompanionEmail } from "@/lib/email/sendCompanionEmail";
import { createCompanionMagicLink } from "@/lib/persistence/magic-link";
import { transferCompanionMemoriesToOwner } from "@/lib/memories/repository";

type RequestBody = {
  email?: unknown;
  companion?: {
    id?: unknown;
    name?: unknown;
    form?: unknown;
    zodiac?: unknown;
    reference_image?: unknown;
  };
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validText(value: unknown, maxLength = 120): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RequestBody;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const companion = body.companion;

    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (
      !companion ||
      !validText(companion.id) ||
      !validText(companion.name, 60) ||
      !validText(companion.form, 40) ||
      !validText(companion.zodiac, 40)
    ) {
      return NextResponse.json({ error: "Your companion details are incomplete." }, { status: 400 });
    }

    const user = await findOrCreateUser(email);
    const referenceImage =
      validText(companion.reference_image, 500) && companion.reference_image.startsWith("/")
        ? companion.reference_image
        : "/pets/aria/aria-transparent.png";
    await saveCompanionOwnership(user.id, {
      id: companion.id,
      name: companion.name,
      form: companion.form,
      zodiac: companion.zodiac,
      reference_image: referenceImage,
    });
    await transferCompanionMemoriesToOwner(user.id, companion.id);

    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    let emailSent = false;
    try {
      const returnUrl = await createCompanionMagicLink(
        email,
        new URL("/companion?magic=return", origin).toString(),
      );
      await sendCompanionEmail({
        to: email,
        petName: companion.name,
        petImageUrl: new URL(referenceImage, origin).toString(),
        returnUrl,
      });
      emailSent = true;
    } catch (emailError) {
      console.error("[companion-email] Welcome email could not be sent", {
        companionId: companion.id,
        error:
          emailError instanceof Error ? emailError.message : "Unknown email error",
      });
    }

    return NextResponse.json({
      ok: true,
      emailSent,
      localOnly: !usesSupabasePersistence(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Your companion could not be saved. Please try again.",
      },
      { status: 500 },
    );
  }
}
