import { AnimalAvatar } from "@/components/AnimalAvatar";
import { AVATARS, type AvatarId } from "@/lib/avatars";

type AvatarPickerProps = {
  value: AvatarId;
  onChange: (avatar: AvatarId) => void;
};

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  return (
    <div>
      <p className="mb-3 font-black">Kies je dier</p>
      <div className="grid grid-cols-4 gap-2">
        {AVATARS.map((avatar) => {
          const selected = avatar.id === value;
          return (
            <button
              key={avatar.id}
              type="button"
              aria-label={avatar.label}
              aria-pressed={selected}
              onClick={() => onChange(avatar.id)}
              className={`flex flex-col items-center gap-1 rounded-2xl p-2 ${
                selected ? "bg-white text-[#46178f] ring-4 ring-white" : "bg-white/10"
              }`}
            >
              <AnimalAvatar id={avatar.id} className="h-12 w-12" />
              <span className="text-xs font-black">{avatar.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
