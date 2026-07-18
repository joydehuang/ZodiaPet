import { SceneType } from "@/lib/memory";
export type MemoryStatus="created"|"generating"|"completed"|"failed";

export interface Memory {
  id: string;
  user_id: string | null;
  companion_id: string;
  original_photo: string;
  scene: SceneType;
  preview_image: string | null;
  hd_image: string | null;
  status: MemoryStatus;
  created_at: string;
}

export interface AiMemory {id:string;user_id:string|null;pet_id:string;pet_name:string;scene:SceneType;user_photo_url:string;generation_source_url?:string|null;prompt:string;pet_snapshot:Record<string,unknown>;status:MemoryStatus;payment_status:"unpaid"|"paid";result_image_url:string|null;error_message?:string;created_at:string}

export function toMemory(memory: AiMemory): Memory {
  return {
    id: memory.id,
    user_id: memory.user_id,
    companion_id: memory.pet_id,
    original_photo: memory.user_photo_url,
    scene: memory.scene,
    preview_image: memory.result_image_url,
    hd_image: memory.payment_status === "paid" ? memory.result_image_url : null,
    status: memory.status,
    created_at: memory.created_at,
  };
}
