"use client";

import { SceneCard } from "@/components/memory/SceneCard";
import { SCENES, SceneType } from "@/lib/memory";

export function SceneSelector({
  selected,
  onSelect,
}: {
  selected: SceneType | null;
  onSelect: (scene: SceneType) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(Object.keys(SCENES) as SceneType[]).map((scene, index) => (
        <SceneCard
          key={scene}
          scene={scene}
          selected={selected === scene}
          index={index}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
