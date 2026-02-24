import { useState } from 'react';
import { Timer, ExternalLink, UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TabType } from '../types';

interface HeaderProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function Header({ activeTab, onTabChange }: HeaderProps) {
  // We'll keep the variable but not use it, converting it to _isNavVisible to avoid the unused variable warning
  const [_isNavVisible] = useState(true);
  const navigate = useNavigate();

  const handleTabClick = (tab: TabType) => {
    onTabChange(tab);
    navigate(`/${tab === 'dashboard' ? '' : tab}`);
  };

  const openPublicResults = () => {
    window.open('/public', '_blank');
  };

  const getTabClass = (tab: TabType) => {
    const baseClass = "px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";
    return activeTab === tab
      ? `${baseClass} text-blue-600 bg-blue-100 rounded-t-lg border-b-2 border-blue-600`
      : `${baseClass} text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 hover:rounded-t-lg`;
  };

  return (
    <header className="bg-white shadow-lg sticky top-0 z-50 dark:bg-gray-800">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center space-x-2">
            <Timer className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
              TrackMaster Pro
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <a
              href="/registration"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center text-sm px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700"
              title="Registration form"
            >
              <UserPlus className="w-4 h-4 mr-1" />
              Registration Form
            </a>
            
            <button
              onClick={openPublicResults}
              className="flex items-center text-sm px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              title="View public results"
            >
              <ExternalLink className="w-4 h-4 mr-1" />
              Live Results
            </button>
          </div>
        </div>
        
        <nav 
          className="flex border-b overflow-x-auto dark:border-gray-700"
        >
          <button
            onClick={() => handleTabClick('dashboard')}
            className={getTabClass('dashboard')}
            role="tab"
            aria-selected={activeTab === 'dashboard'}
          >
            Dashboard
          </button>
          <button
            onClick={() => handleTabClick('teams')}
            className={getTabClass('teams')}
            role="tab"
            aria-selected={activeTab === 'teams'}
          >
            Teams
          </button>
          <button
            onClick={() => handleTabClick('events')}
            className={getTabClass('events')}
            role="tab"
            aria-selected={activeTab === 'events'}
          >
            Events
          </button>
          <button
            onClick={() => handleTabClick('athletes')}
            className={getTabClass('athletes')}
            role="tab"
            aria-selected={activeTab === 'athletes'}
          >
            Athletes
          </button>
          <button
            onClick={() => handleTabClick('entries')}
            className={getTabClass('entries')}
            role="tab"
            aria-selected={activeTab === 'entries'}
          >
            Entries
          </button>
          <button
            onClick={() => handleTabClick('heats')}
            className={getTabClass('heats')}
            role="tab"
            aria-selected={activeTab === 'heats'}
          >
            Heats
          </button>
          <button
            onClick={() => handleTabClick('finals')}
            className={getTabClass('finals')}
            role="tab"
            aria-selected={activeTab === 'finals'}
          >
            Finals
          </button>
          <button
            onClick={() => handleTabClick('reports')}
            className={getTabClass('reports')}
            role="tab"
            aria-selected={activeTab === 'reports'}
          >
            Reports
          </button>
          <button
            onClick={() => handleTabClick('submissions')}
            className={getTabClass('submissions')}
            role="tab"
            aria-selected={activeTab === 'submissions'}
          >
            Submissions
          </button>
          <button
            onClick={() => handleTabClick('settings')}
            className={getTabClass('settings')}
            role="tab"
            aria-selected={activeTab === 'settings'}
          >
            Settings
          </button>
        </nav>
      </div>
    </header>
  );
}