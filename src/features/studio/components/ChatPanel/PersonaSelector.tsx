import { PERSONAS, type PersonaId } from "../../types/studio.types";

interface PersonaSelectorProps {
  selected: PersonaId;
  onChange: (persona: PersonaId) => void;
}

export function PersonaSelector({ selected, onChange }: PersonaSelectorProps) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto scrollbar-hide">
      {Object.values(PERSONAS).map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 ${
            selected === p.id
              ? "bg-gradient-to-r from-primary to-primary text-primary-foreground shadow-lg shadow-foreground/10"
              : "bg-foreground/5 text-muted-foreground hover:bg-foreground/5 hover:text-primary-foreground border border-border"
          }`}
        >
          <p.icon className="h-3.5 w-3.5" aria-hidden />
          <span>{p.name}</span>
        </button>
      ))}
    </div>
  );
}
