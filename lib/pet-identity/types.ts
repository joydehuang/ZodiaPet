export type PetAppearance = Record<string, string> & {
  species: string;
};

export interface PetDNA {
  pet_id: string;
  name: string;
  species: string;
  appearance: PetAppearance;
  personality: string[];
  reference_image: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type PetConsistencyInput = {
  identity: PetDNA;
  prompt: string;
  referenceImage: Blob;
  resultImage?: Blob;
};

export type PetConsistencyReport = {
  valid: boolean;
  issues: string[];
};
