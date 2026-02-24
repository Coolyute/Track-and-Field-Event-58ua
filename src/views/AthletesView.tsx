import React, { useState, useRef, useMemo } from 'react';
import { Search, Plus, Pencil, Trash2, Upload, Download } from 'lucide-react';
import { FixedSizeList as List } from 'react-window';
import { AthleteForm } from '../components/AthleteForm';
import { Athlete } from '../types';
import { useData } from '../context/DataContext';
import { BibNumberDisplay } from '../components/BibNumberDisplay';
import { importAthletes, exportAthletes } from '../utils/athleteImportExport';

const ROW_HEIGHT = 40;
const HEADER_HEIGHT = 90;
const LIST_HEIGHT = ROW_HEIGHT * 12;

interface AthleteRowProps {
  index: number;
  style: React.CSSProperties;
  data: {
    athletes: Athlete[];
    schools: any[];
    onEdit: (athlete: Athlete) => void;
    onDelete: (id: string) => void;
  };
}

const AthleteRow = React.memo(({ index, style, data }: AthleteRowProps) => {
  const { athletes, schools, onEdit, onDelete } = data;
  const athlete = athletes[index];
  const school = schools.find(s => s.id === athlete.schoolId);

  return (
    <div className="border-b border-gray-200 hover:bg-gray-50" style={style}>
      <div className="flex items-center px-4 py-2">
        <div className="w-[250px] min-w-0">
          <div className="text-sm font-medium text-gray-900 truncate">{athlete.name}</div>
        </div>
        <div className="w-[80px] text-center">
          <BibNumberDisplay bibNumber={athlete.bibNumber} className="text-xs" />
        </div>
        <div className="w-[180px] text-sm text-gray-900 truncate">{school?.name}</div>
        <div className="w-[80px] text-center">
          <span className="text-sm text-gray-900">{athlete.gender === 'M' ? 'Male' : 'Female'}</span>
        </div>
        <div className="w-[100px] text-center">
          <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
            {athlete.ageCategory}
          </span>
        </div>
        <div className="w-[200px] text-sm text-gray-500 truncate">
          {athlete.events.join(', ')}
        </div>
        <div className="w-[80px] text-right flex items-center justify-end space-x-2">
          <button
            onClick={() => onEdit(athlete)}
            className="text-blue-600 hover:text-blue-900 p-1"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(athlete.id)}
            className="text-red-600 hover:text-red-900 p-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
});

AthleteRow.displayName = 'AthleteRow';

export function AthletesView() {
  const { athletes, setAthletes, schools } = useData();
  const [showForm, setShowForm] = useState(false);
  const [editingAthlete, setEditingAthlete] = useState<Athlete | undefined>();
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<List>(null);

  const filteredAthletes = useMemo(() => {
    return athletes.filter(athlete =>
      athlete.name.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [athletes, searchTerm]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await importAthletes(file, athletes, schools);
      setAthletes(result.newAthletes);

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
    exportAthletes(athletes, schools);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this athlete?')) {
      setAthletes(athletes.filter(athlete => athlete.id !== id));
    }
  };

  const rowData = useMemo(() => ({
    athletes: filteredAthletes,
    schools,
    onEdit: (athlete: Athlete) => {
      setEditingAthlete(athlete);
      setShowForm(true);
    },
    onDelete: handleDelete
  }), [filteredAthletes, schools]);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="flex-none bg-white border-b" style={{ height: HEADER_HEIGHT }}>
        <div className="px-4 py-2 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-gray-900">Athletes</h2>
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search athletes..."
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
                setEditingAthlete(undefined);
                setShowForm(true);
              }}
              className="flex items-center px-2 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add
            </button>
          </div>
        </div>

        <div className="px-4 border-t bg-white">
          <div className="flex items-center py-2">
            <div className="w-[250px] text-xs font-medium text-gray-500 uppercase tracking-wider">Name</div>
            <div className="w-[80px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Bib #</div>
            <div className="w-[180px] text-xs font-medium text-gray-500 uppercase tracking-wider">Team</div>
            <div className="w-[80px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</div>
            <div className="w-[100px] text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Category</div>
            <div className="w-[200px] text-xs font-medium text-gray-500 uppercase tracking-wider">Events</div>
            <div className="w-[80px] text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <List
          ref={listRef}
          height={LIST_HEIGHT}
          itemCount={filteredAthletes.length}
          itemSize={ROW_HEIGHT}
          width="100%"
          itemData={rowData}
          className="custom-scrollbar"
        >
          {AthleteRow}
        </List>
      </div>

      {showForm && (
        <AthleteForm
          athlete={editingAthlete}
          onSubmit={(athlete) => {
            if (editingAthlete) {
              setAthletes(athletes.map(a => 
                a.id === editingAthlete.id ? { ...athlete, id: editingAthlete.id } : a
              ));
            } else {
              setAthletes([...athletes, {
                ...athlete,
                id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
              }]);
            }
            setShowForm(false);
            setEditingAthlete(undefined);
          }}
          onClose={() => {
            setShowForm(false);
            setEditingAthlete(undefined);
          }}
        />
      )}
    </div>
  );
}