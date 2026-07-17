# Pet Identity Lock

`PetIdentityService` is the server-side authority for an adopted companion.
Pages may cache public pet metadata for rendering, but memory creation and image
generation always reload Pet DNA by `pet_id`.

## Adoption

The browser deterministically crops the pet's cell from the existing atlas and
uploads it with the generated metadata. The service persists the first identity
for a `pet_id`; later adoption attempts with the same ID return the stored DNA
instead of replacing it.

## Memory generation

1. Load the stored identity and private reference image.
2. Build the prompt from stored DNA and add `PET_IDENTITY_LOCK:<pet_id>`.
3. Validate that all appearance values and the reference are present.
4. Send the person and pet as structured references. The current Hugging Face
   adapter uses the pre-composed two-panel reference sheet as its source image.
5. Validate the generated file before saving it.

The current consistency validator is structural: it guarantees that the fixed
reference, complete DNA and identity-lock prompt were supplied and that a valid
image was returned. A future visual similarity validator can compare the output
against the reference before marking the memory complete.
