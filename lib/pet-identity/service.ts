import { GeneratedPet } from "@/lib/pet-generation";
import {
  DEFAULT_IMAGE_FORMAT,
  getImageFormat,
  ImageFormat,
} from "@/lib/image/image-formats";
import {
  getSceneGenerationPrompt,
  SCENES,
  SceneType,
} from "@/lib/memory";
import { loadAsset, saveAsset } from "@/lib/memories/storage";
import {
  createPetIdentity,
  findPetIdentity,
  updatePetIdentity,
} from "./repository";
import { PET_REFERENCE_APPEARANCE } from "./reference-config";
import { ARIA_ELEMENTS, ARIA_FORMS, AriaElement } from "@/data/aria-forms";
import { getZodiacElement } from "@/lib/pet/zodiac-element";
import {
  PetAppearance,
  PetConsistencyInput,
  PetConsistencyReport,
  PetDNA,
} from "./types";

export class PetIdentityError extends Error {
  constructor(
    message: string,
    readonly status = 422,
    readonly publicMessage = message,
  ) {
    super(message);
    this.name = "PetIdentityError";
  }
}

function normalizeAppearance(value: unknown): PetAppearance {
  if (!value || typeof value !== "object") {
    throw new PetIdentityError("Pet appearance DNA is missing.");
  }
  const appearance = Object.fromEntries(
    Object.entries(value).filter(
      ([, item]) => typeof item === "string" && item.trim().length > 0,
    ),
  ) as PetAppearance;
  if (!appearance.species) {
    throw new PetIdentityError("Pet species is missing from appearance DNA.");
  }
  return appearance;
}

function identityMarker(petId: string) {
  return `PET_IDENTITY_LOCK:${petId}`;
}

export class PetIdentityService {
  getAriaFormContext(identity: PetDNA) {
    if (identity.name !== "Aria") return null;
    const metadata = identity.metadata || {};
    const zodiac = typeof metadata.zodiac === "string" ? metadata.zodiac : "";
    const storedElement =
      typeof metadata.star_form === "string"
        ? metadata.star_form
        : typeof metadata.starForm === "string"
          ? metadata.starForm
          : "";
    const element = ARIA_ELEMENTS.includes(storedElement as AriaElement)
      ? (storedElement as AriaElement)
      : getZodiacElement(zodiac).element;
    const form = ARIA_FORMS[element];
    return {
      zodiac: zodiac || form.zodiac[0],
      element,
      form,
    };
  }

  async loadPetIdentity(petId: string): Promise<PetDNA> {
    if (!petId) throw new PetIdentityError("pet_id is required.", 400);
    const identity = await findPetIdentity(petId);
    if (!identity) {
      throw new PetIdentityError(
        `Pet identity not found: ${petId}`,
        404,
        "This companion's identity has not been saved yet.",
      );
    }
    this.assertDNA(identity);
    return identity;
  }

  async adoptPet(
    pet: GeneratedPet & Record<string, unknown>,
    referenceImage: Blob,
  ): Promise<PetDNA> {
    const existing = await findPetIdentity(pet.id);
    if (existing) {
      this.assertDNA(existing);
      const requestedForm =
        typeof pet.star_form === "string" ? pet.star_form : undefined;
      const existingForm =
        typeof existing.metadata?.star_form === "string"
          ? existing.metadata.star_form
          : undefined;
      if (
        existing.name === pet.pet_name &&
        existing.species === pet.species &&
        existingForm === requestedForm
      ) {
        return existing;
      }
    }

    if (!referenceImage.type.startsWith("image/") || referenceImage.size === 0) {
      throw new PetIdentityError("A valid pet reference image is required.");
    }
    const generatedAppearance = normalizeAppearance(pet.appearance_config);
    if (generatedAppearance.species !== pet.species) {
      throw new PetIdentityError("Pet species and appearance DNA do not match.");
    }
    const archetypeAppearance = pet.animal
      ? PET_REFERENCE_APPEARANCE[pet.animal]
      : undefined;
    const appearance: PetAppearance = archetypeAppearance
      ? { species: pet.species, ...archetypeAppearance }
      : generatedAppearance;
    const personality = Array.isArray(pet.personality_traits)
      ? pet.personality_traits.filter(
          (trait): trait is string => typeof trait === "string" && Boolean(trait),
        )
      : [];
    if (!pet.id || !pet.pet_name || !pet.species || personality.length === 0) {
      throw new PetIdentityError("Pet adoption metadata is incomplete.");
    }

    const referenceImageUrl = await saveAsset(
      "pet-references",
      referenceImage,
      `${pet.id}.png`,
    );
    const identity: PetDNA = {
      pet_id: pet.id,
      name: pet.pet_name,
      species: pet.species,
      appearance,
      personality,
      reference_image: referenceImageUrl,
      metadata: JSON.parse(JSON.stringify(pet)) as Record<string, unknown>,
      created_at: new Date().toISOString(),
    };
    this.assertDNA(identity);
    return existing
      ? updatePetIdentity(identity)
      : createPetIdentity(identity);
  }

  buildGenerationPrompt(
    identity: PetDNA,
    scene: SceneType,
    format: ImageFormat = DEFAULT_IMAGE_FORMAT,
  ) {
    this.assertDNA(identity);
    const sceneConfig = SCENES[scene];
    if (!sceneConfig) throw new PetIdentityError("Unknown memory scene.", 400);
    const appearance = Object.entries(identity.appearance)
      .map(([key, value]) => `${key}: ${value}`)
      .join("; ");
    const ariaForm = this.getAriaFormContext(identity);
    const outputFormat = getImageFormat(format);

    return [
      "IMPORTANT — SINGLE MEMORY PHOTO: Generate exactly ONE complete image showing ONE continuous moment in ONE location.",
      "Never create a split image, diptych, triptych, collage, multiple panels, storyboard, comic layout, poster composition, before-and-after layout, reference sheet, separate sky section, separate character section, or separate landscape section.",
      "The entire frame must read as one real magical memory captured by one camera at one moment. Blend the characters, environment, sky, lighting, and effects naturally inside the same continuous photograph.",
      "The first input image is the authoritative identity reference for the person. The second input image is the authoritative identity reference for their companion.",
      "Preserve the person's recognizable facial identity from the first reference.",
      `${identityMarker(identity.pet_id)}. The pet in the second reference is the same recurring character and must not be replaced or redesigned, but its pose, body angle, gaze, wing position, and movement should adapt naturally to the selected scene.`,
      `Pet name: ${identity.name}. Species: ${identity.species}.`,
      `Permanent Pet DNA: ${appearance}.`,
      `Personality: ${identity.personality.join(", ")}.`,
      ariaForm
        ? `Companion identity: ${ariaForm.zodiac} zodiac, ${ariaForm.form.formName}. Use ${ariaForm.element.toLowerCase()} energy only as a subtle aura and lighting accent immediately around Aria.`
        : "",
      ariaForm
        ? "ARIA IDENTITY LOCK: Include exactly one Aria. Aria remains the same cute baby celestial dragon with golden scales, purple galaxy wings, large emerald eyes, a friendly smile, a small magical crystal necklace, and cute baby proportions. The Star Form changes only Aria's subtle aura and local light accents. Preserve her identity, colors, face, markings, wings, necklace, and proportions while freely changing her pose and camera angle to perform the scene action. Never replace, redesign, recolor, duplicate, age, or mutate Aria."
        : "",
      "IDENTITY PRESERVATION IS NON-NEGOTIABLE: keep the pet species, proportions, face shape, eye color, scale colors, markings, features, wings, tail, and accessories shown in the reference. Identity preservation does not mean copying the reference pose or silhouette; articulate the same character naturally for the requested action and viewpoint. Do not redesign, recolor, replace, age, mutate, or add/remove anatomical features or accessories.",
      `SELECTED MEMORY SCENE: ${sceneConfig.name}.`,
      `REQUIRED ENVIRONMENT: ${getSceneGenerationPrompt(scene, identity.name)}`,
      "MEMORY SCENE LOCK: Use one coherent location only. Preserve the selected scene's specific environment, landmarks, lighting, and mood, but keep all of them inside the same camera view. Do not add a second location or replace the scene with a generic galaxy, cosmic void, nebula, zodiac backdrop, studio portrait background, or abstract elemental background.",
      `OUTPUT FORMAT: social media portrait composition, ${outputFormat.ratio} vertical portrait framing, designed for a ${outputFormat.width}x${outputFormat.height} Instagram feed image.`,
      "COMPOSITION PRIORITY: approximately 55% human-and-Aria interaction, 30% fantasy environment, and 15% subtle magical atmosphere. The person and Aria are clear main subjects but may move off-center for a stronger cinematic composition. Show a visible emotional connection through action, gaze, or movement.",
      "CHARACTER COUNT LOCK: Include exactly ONE human person and exactly ONE Aria companion. No additional people, pets, dragons, reflections that look like extra characters, or duplicate subjects.",
      "FRAMING: Keep the person's face recognizable and Aria clearly identifiable. Side views, three-quarter views, dynamic perspective, foreshortening, airborne poses, curled resting poses, and natural partial occlusion are allowed. Avoid a static front-facing lineup.",
      "STYLE: premium fantasy photography, cinematic lighting, emotional connection, warm family-fantasy film feeling, dreamy but believable atmosphere, and high quality. It must feel like a precious real memory with a companion—not a fantasy artwork poster, game map, promotional key art, or illustrated storyboard.",
      "Final negative constraint: one image, one frame, one scene, one location, one human, one Aria. No text, no watermark, no borders, no panels, no collage, no triptych, and no poster layout.",
    ].filter(Boolean).join(" ");
  }

  async loadReferenceImage(identity: PetDNA, origin: string) {
    return loadAsset(identity.reference_image, origin);
  }

  async loadMemoryReferenceImage(
    identity: PetDNA,
    scene: SceneType,
    origin: string,
  ) {
    const metadata = identity.metadata;
    const isAria =
      identity.name.toLowerCase() === "aria" ||
      (metadata && typeof metadata === "object" && metadata.pet_name === "Aria");
    if (isAria && scene === "sky-adventure") {
      return loadAsset("/pets/aria/aria-flying.png", origin);
    }
    return this.loadReferenceImage(identity, origin);
  }

  validatePetConsistency(input: PetConsistencyInput): PetConsistencyReport {
    const issues: string[] = [];
    try {
      this.assertDNA(input.identity);
    } catch (error) {
      issues.push(error instanceof Error ? error.message : "Invalid Pet DNA.");
    }
    if (!input.prompt.includes(identityMarker(input.identity.pet_id))) {
      issues.push("Identity lock marker is missing from the prompt.");
    }
    if (
      !input.prompt.includes(input.identity.name) ||
      !input.prompt.includes(input.identity.species)
    ) {
      issues.push("Pet name or species is missing from the prompt.");
    }
    for (const value of Object.values(input.identity.appearance)) {
      if (!input.prompt.includes(value)) {
        issues.push(`Appearance DNA is missing from the prompt: ${value}`);
      }
    }
    if (
      input.referenceImage.size === 0 ||
      !input.referenceImage.type.startsWith("image/")
    ) {
      issues.push("Pet reference image is missing or invalid.");
    }
    if (
      input.resultImage &&
      (input.resultImage.size === 0 ||
        !input.resultImage.type.startsWith("image/"))
    ) {
      issues.push("Generated image is missing or invalid.");
    }
    return { valid: issues.length === 0, issues };
  }

  assertPetConsistency(input: PetConsistencyInput) {
    const report = this.validatePetConsistency(input);
    if (!report.valid) {
      throw new PetIdentityError(
        `Pet identity validation failed: ${report.issues.join(" ")}`,
        422,
        "Your companion's identity could not be verified for this memory.",
      );
    }
  }

  toPublicPet(identity: PetDNA) {
    return {
      ...identity.metadata,
      id: identity.pet_id,
      pet_name: identity.name,
      name: identity.name,
      species: identity.species,
      appearance_config: identity.appearance,
      personality_traits: identity.personality,
      personality: identity.personality,
      reference_image: `/api/pets/${encodeURIComponent(identity.pet_id)}/reference`,
    };
  }

  private assertDNA(identity: PetDNA) {
    if (!identity.pet_id || !identity.name || !identity.species) {
      throw new PetIdentityError("Pet DNA identity fields are incomplete.");
    }
    const appearance = normalizeAppearance(identity.appearance);
    if (appearance.species !== identity.species) {
      throw new PetIdentityError("Stored Pet DNA contains a species mismatch.");
    }
    if (!identity.personality?.length || !identity.reference_image) {
      throw new PetIdentityError("Stored Pet DNA is incomplete.");
    }
  }
}

export const petIdentityService = new PetIdentityService();
