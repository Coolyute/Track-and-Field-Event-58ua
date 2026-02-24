import { PublicResultsView } from './PublicResultsView';
import { useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

export function StandalonePublicResults() {
  const [meetName] = useLocalStorage('meetName', 'Track Meet');
  
  useEffect(() => {
    document.title = `${meetName} - Results`;
    
    // Add meta tags for better sharing
    const metaDescription = document.createElement('meta');
    metaDescription.name = 'description';
    metaDescription.content = `Live results for ${meetName} track and field competition.`;
    document.head.appendChild(metaDescription);
    
    return () => {
      if (document.head.contains(metaDescription)) {
        document.head.removeChild(metaDescription);
      }
    };
  }, [meetName]);

  // This is a standalone view
  return (
    <div className="standalone-public-view">
      <PublicResultsView standalone={true} />
    </div>
  );
}