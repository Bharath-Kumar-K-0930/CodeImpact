
import clsx from 'clsx';

export const RiskBadge = ({ level, score }: { level: string, score: number }) => {
    const colors = {
        LOW: 'bg-green-100 text-green-800 border-green-200',
        MEDIUM: 'bg-orange-100 text-orange-800 border-orange-200',
        HIGH: 'bg-red-100 text-red-800 border-red-200'
    };

    return (
        <div className={clsx("px-3 py-1 rounded-full border text-sm font-bold flex items-center gap-2", colors[level as keyof typeof colors] || colors.LOW)}>
            <span>{level}</span>
            <span className="bg-white/50 px-2 rounded-md text-xs">{score}</span>
        </div>
    );
};
