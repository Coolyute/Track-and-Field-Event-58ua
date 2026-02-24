interface EventTypeTagProps {
  type: string;
}

export function EventTypeTag({ type }: EventTypeTagProps) {
  const getTypeStyle = (type: string) => {
    switch (type) {
      case 'track': return 'bg-blue-100 text-blue-800';
      case 'field': return 'bg-green-100 text-green-800';
      default: return 'bg-purple-100 text-purple-800';
    }
  };

  return (
    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getTypeStyle(type)}`}>
      {type.charAt(0).toUpperCase() + type.slice(1)}
    </span>
  );
}