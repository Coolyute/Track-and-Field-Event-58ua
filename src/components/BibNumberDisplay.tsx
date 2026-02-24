interface BibNumberDisplayProps {
  bibNumber?: number;
  className?: string;
}

export function BibNumberDisplay({ bibNumber, className = '' }: BibNumberDisplayProps) {
  if (!bibNumber) return <span className="text-gray-400">-</span>;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 ${className}`}>
      #{bibNumber.toString().padStart(4, '0')}
    </span>
  );
}