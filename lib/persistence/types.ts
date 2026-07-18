export type MvpUser = {
  id: string;
  email: string;
  created_at: string;
};

export type CompanionOwnership = {
  id: string;
  user_id: string;
  name: string;
  form: string;
  zodiac: string;
  reference_image: string;
  created_at: string;
};

export type CompanionOwnershipInput = Pick<
  CompanionOwnership,
  "id" | "name" | "form" | "zodiac" | "reference_image"
>;
