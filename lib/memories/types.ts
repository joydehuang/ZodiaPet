import { SceneType } from "@/lib/memory";
export type MemoryStatus="created"|"generating"|"completed"|"failed";
export interface AiMemory {id:string;user_id:string|null;pet_id:string;pet_name:string;scene:SceneType;user_photo_url:string;generation_source_url?:string|null;prompt:string;pet_snapshot:Record<string,unknown>;status:MemoryStatus;payment_status:"unpaid"|"paid";result_image_url:string|null;error_message?:string;created_at:string}
