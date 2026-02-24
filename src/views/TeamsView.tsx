import React, { useState, useRef, useMemo } from 'react';
import { Plus, Pencil, Trash2, Search, Upload, Download, Users, Hash } from 'lucide-react';
import { FixedSizeList as List } from 'react-window';
import { School } from '../types';
import { useData } from '../context/DataContext';
import { BibRangeModal } from '../components/teams/BibRangeModal';
import { TeamEntriesModal } from '../components/teams/TeamEntriesModal';
import { importTeams, exportTeams } from '../utils/teamImportExport';

// Adjusted row height for denser layout
const ROW_HEIGHT = 40;
// Header height (top bar + column headers)
const HEADER_HEIGHT = 90;
// Calculate list height to show exactly 12 rows
const LIST_HEIGHT = ROW_HEIGHT * 12;

interface TeamRowProps {
  index: number;
  style: React.CSSProperties;
  data: {
    teams: School[];
    onEdit: (team: School) => void;
    onDelete: (id: string) => void;
    onShowEntries: (id: string) => void;
    onShowBibRange: (team: School) => void;
    getEntriesCount: (id: string) => number;
    getAthletesCount: (id: string) => number;
  };
}

const TeamRow = React.memo(({ index, style, data }: TeamRowProps) => {
  const { teams, onEdit, onDelete, onShowEntries, onShowBibRange, getEntriesCount, getAthletesCount } = data;
  const team = teams[index];

  return (
    <div className="border-b border-gray-200 hover:bg-gray-50" style={style}>
      <div className="flex items-center px-4 py-2">
        <div className="w-[200px] min-w-0">
          <div className="text-sm font-medium text-gray-900 truncate">{team.name}</div>
        </div>
        <div className="w-[100px]">
          <div className="flex items-center text-sm text-gray-700">
            <Users className="w-4 h-4 mr-2" />
            <span>{getAthletesCount(team.id)}</span>
          </div>
        </div>
        <div className="w-[150px]">
          <button
            onClick={() => onShowEntries(team.id)}
            className="flex items-center text-sm text-blue-600 hover:text-blue-800"
          >
            <Users className="w-4 h-4 mr-2" />
            <span>{getEntriesCount(team.id)} entries</span>
          </button>
        </div>
        <div className="w-[150px]">
          <button
            onClick={() => onShowBibRange(team)}
            className="flex items-center text-sm text-blue-600 hover:text-blue-800"
          >
            <Hash className="w-4 h-4 mr-1" />
            {team.bibNumberRange ?
              `${team.bibNumberRange.start}-${team.bibNumberRange.end}` :
              'Set Range'
            }
          </button>
        </div>
        <div className="w-[100px] text-right space-x-2">
          <button
            onClick={() => onEdit(team)}
            className="text-blue-600 hover:text-blue-900 p-1"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(team.id)}
            className="text-red-600 hover:text-red-900 p-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
});

TeamRow.displayName = 'TeamRow';

export function TeamsView() {
  const { schools, setSchools, athletes, relayEntries } = useData();
  const [showForm, setShowForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState<School | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showBibRangeModal, setShowBibRangeModal] = useState<School | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [newTeam, setNewTeam] = useState({ name: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<List>(null);

  const filteredTeams = useMemo(() => {
    return schools.filter(school =>
      school.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [schools, searchTerm]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTeam) {
      setSchools(schools.map(school => 
        school.id === editingTeam.id 
          ? { ...editingTeam, ...newTeam }
          : school
      ));
    } else {
      const school: School = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: newTeam.name.trim()
      };
      setSchools([...schools, school]);
    }
    setShowForm(false);
    setEditingTeam(null);
    setNewTeam({ name: '' });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await importTeams(file, schools);
      setSchools(result.newTeams);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      const message = `Import completed!\n\n` +
                     `Successful entries: ${result.successCount}\n` +
                     `Duplicate entries: ${result.duplicateCount}\n` +
                     `Failed entries: ${result.errorCount}\n\n` +
                     (result.errors.length > 0 ? `Errors:\n${result.errors.join('\n')}` : '');

      alert(message);
    } catch (error) {
      console.error('Error importing data:', error);
      alert('Failed to import data. Please check the file format and try again.');
    }
  };

  const handleExport = () => {
    exportTeams(schools);
  };

  const handleBibRangeSave = (updatedSchool: School) => {
    setSchools(schools.map(school => 
      school.id === updatedSchool.id ? updatedSchool : school
    ));
    setShowBibRangeModal(null);
  };

  const getEntriesCount = (schoolId: string) => {
    const individualEntries = athletes
      .filter(athlete => athlete.schoolId === schoolId)
      .reduce((count, athlete) => count + athlete.events.length, 0);

    const relayCount = Object.entries(relayEntries)
      .reduce((count, [, schoolIds]) => {
        if (schoolIds.includes(schoolId)) {
          count++;
        }
        return count;
      }, 0);

    return individualEntries + relayCount;
  };

  const getAthletesCount = (schoolId: string) => {
    return athletes.filter(athlete => athlete.schoolId === schoolId).length;
  };

  const handleEdit = (team: School) => {
    setEditingTeam(team);
    setNewTeam({ name: team.name });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this team?')) {
      setSchools(schools.filter(school => school.id !== id));
    }
  };

  const rowData = useMemo(() => ({
    teams: filteredTeams,
    onEdit: handleEdit,
    onDelete: handleDelete,
    onShowEntries: setSelectedTeam,
    onShowBibRange: setShowBibRangeModal,
    getEntriesCount,
    getAthletesCount
  }), [filteredTeams, athletes]);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Fixed Header */}
      <div className="flex-none bg-white border-b" style={{ height: HEADER_HEIGHT }}>
        <div className="px-4 py-2 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-gray-900">Teams</h2>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search teams..."
                className="pl-8 pr-3 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-2 top-1.5" />
            </div>
          </div>
          
          <div className="flex space-x-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImport}
              accept=".xlsx,.xls"
              className="hidden"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center px-2 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Upload className="w-3.5 h-3.5 mr-1" />
              Import
            </button>
            <button 
              onClick={handleExport}
              className="flex items-center px-2 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Export
            </button>
            <button 
              onClick={() => {
                setEditingTeam(null);
                setNewTeam({ name: '' });
                setShowForm(true);
              }}
              className="flex items-center px-2 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add
            </button>
          </div>
        </div>

        {/* Table Header */}
        <div className="border-t bg-white">
          <div className="flex items-center px-4 py-2">
            <div className="w-[200px] text-xs font-medium text-gray-500 uppercase tracking-wider">Team Name</div>
            <div className="w-[100px] text-xs font-medium text-gray-500 uppercase tracking-wider">Athletes</div>
            <div className="w-[150px] text-xs font-medium text-gray-500 uppercase tracking-wider">Entries</div>
            <div className="w-[150px] text-xs font-medium text-gray-500 uppercase tracking-wider">Bib Range</div>
            <div className="w-[100px] text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</div>
          </div>
        </div>
      </div>

      {/* Virtualized List */}
      <div className="flex-1 overflow-hidden">
        <List
          ref={listRef}
          height={LIST_HEIGHT}
          itemCount={filteredTeams.length}
          itemSize={ROW_HEIGHT}
          width="100%"
          itemData={rowData}
          className="custom-scrollbar"
        >
          {TeamRow}
        </List>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-semibold mb-4">
              {editingTeam ? 'Edit Team' : 'Add New Team'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Team Name</label>
                <input
                  type="text"
                  value={newTeam.name}
                  onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  {editingTeam ? 'Save Changes' : 'Add Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBibRangeModal && (
        <BibRangeModal
          school={showBibRangeModal}
          onSave={handleBibRangeSave}
          onClose={() => setShowBibRangeModal(null)}
        />
      )}

      {selectedTeam && (
        <TeamEntriesModal
          schoolId={selectedTeam}
          onClose={() => setSelectedTeam(null)}
        />
      )}
    </div>
  );
}