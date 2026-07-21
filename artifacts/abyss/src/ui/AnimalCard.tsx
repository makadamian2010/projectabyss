
import { useAbyssStore } from '../store/useAbyssStore';

interface AnimalData {
  name: string;
  scientific: string;
  desc: string;
  size: string;
  diet: string;
  status: string;
}

export function AnimalCard({ animal }: { animal: AnimalData }) {
  const setSelectedAnimal = useAbyssStore(s => s.setSelectedAnimal);

  return (
    <div className="holo-panel p-4 w-[300px] flex flex-col gap-3 font-mono">
      <div className="flex justify-between items-start border-b border-[#00E5FF]/30 pb-2">
        <div>
          <div className="text-[#00E5FF] font-bold text-lg leading-tight holo-text">{animal.name}</div>
          <div className="text-xs text-[#00E5FF]/70 italic">{animal.scientific}</div>
        </div>
        <button 
          onClick={() => setSelectedAnimal(null)}
          className="text-[#00E5FF]/50 hover:text-[#00E5FF] text-xl leading-none"
        >
          ×
        </button>
      </div>
      
      <p className="text-xs text-[#00E5FF]/90 leading-relaxed">
        {animal.desc}
      </p>
      
      <div className="flex flex-col gap-1 text-[10px] bg-black/30 p-2 border border-[#00E5FF]/20">
        <div className="flex justify-between">
          <span className="text-[#00E5FF]/60">SIZE:</span>
          <span>{animal.size}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#00E5FF]/60">DIET:</span>
          <span>{animal.diet}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#00E5FF]/60">STATUS:</span>
          <span className={animal.status.includes('Endangered') ? 'danger-text font-bold' : ''}>{animal.status}</span>
        </div>
      </div>
      
      <div className="text-[9px] text-center text-[#00E5FF]/40 mt-1">
        BIO-SCAN COMPLETE // CONFIDENCE: 98.4%
      </div>
    </div>
  );
}
