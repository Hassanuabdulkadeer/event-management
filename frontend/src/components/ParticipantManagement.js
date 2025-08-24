import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, 
  UserPlus, 
  Mail, 
  Search,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  Upload
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ParticipantManagement({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [filteredParticipants, setFilteredParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newParticipantEmail, setNewParticipantEmail] = useState('');
  const [addingParticipant, setAddingParticipant] = useState(false);

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    filterParticipants();
  }, [participants, searchTerm, statusFilter]);

  const fetchData = async () => {
    try {
      const [eventResponse, participantsResponse] = await Promise.all([
        axios.get(`${API}/events/${id}`),
        axios.get(`${API}/events/${id}/participants`)
      ]);
      
      setEvent(eventResponse.data);
      setParticipants(participantsResponse.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterParticipants = () => {
    let filtered = participants;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.user_email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(p => p.status === statusFilter);
    }

    setFilteredParticipants(filtered);
  };

  const handleAddParticipant = async (e) => {
    e.preventDefault();
    setAddingParticipant(true);

    try {
      await axios.post(`${API}/participants`, {
        event_id: id,
        user_email: newParticipantEmail
      });
      
      setNewParticipantEmail('');
      setShowAddForm(false);
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error adding participant:', error);
      alert(error.response?.data?.detail || 'Failed to add participant');
    } finally {
      setAddingParticipant(false);
    }
  };

  const handleCheckIn = async (participantUserId) => {
    try {
      await axios.post(`${API}/events/${id}/checkin/${participantUserId}`);
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error checking in participant:', error);
      alert('Failed to check in participant');
    }
  };

  const exportParticipants = () => {
    const csvContent = [
      ['Name', 'Email', 'Status', 'Registered At', 'Checked In At'],
      ...filteredParticipants.map(p => [
        p.user_name,
        p.user_email,
        p.status,
        new Date(p.registered_at).toLocaleDateString(),
        p.checked_in_at ? new Date(p.checked_in_at).toLocaleDateString() : ''
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event?.title}-participants.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'attended':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'registered':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'attended':
        return 'bg-green-100 text-green-800';
      case 'registered':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-gray-600">Loading participants...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Event Not Found</h3>
          <button onClick={() => navigate('/events')} className="btn-primary">
            Back to Events
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 animate-fadeInUp">
        <button
          onClick={() => navigate(`/events/${id}`)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Event
        </button>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Participants</h1>
            <p className="text-gray-600">
              {event.title} - {participants.length}/{event.capacity} registered
            </p>
          </div>
          
          <div className="flex space-x-3 mt-4 sm:mt-0">
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-primary flex items-center"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Add Participant
            </button>
            <button
              onClick={exportParticipants}
              className="btn-secondary flex items-center"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Add Participant Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Participant</h3>
            <form onSubmit={handleAddParticipant}>
              <div className="form-group">
                <label className="form-label flex items-center">
                  <Mail className="h-4 w-4 mr-2 text-gray-500" />
                  Email Address
                </label>
                <input
                  type="email"
                  value={newParticipantEmail}
                  onChange={(e) => setNewParticipantEmail(e.target.value)}
                  className="form-input"
                  placeholder="Enter participant email"
                  required
                />
              </div>
              
              <div className="flex space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="btn-secondary flex-1"
                  disabled={addingParticipant}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingParticipant}
                  className="btn-primary flex-1"
                >
                  {addingParticipant ? 'Adding...' : 'Add Participant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="card mb-6 animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search participants..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-12"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-input min-w-[150px]"
          >
            <option value="all">All Status</option>
            <option value="registered">Registered</option>
            <option value="attended">Attended</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Participants Table */}
      <div className="card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
        {filteredParticipants.length === 0 ? (
          <div className="text-center py-8">
            <UserPlus className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {participants.length === 0 ? 'No participants yet' : 'No participants match your search'}
            </h3>
            <p className="text-gray-600">
              {participants.length === 0 
                ? 'Start by adding participants to this event'
                : 'Try adjusting your search or filter criteria'
              }
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Checked In</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredParticipants.map((participant, index) => (
                  <tr 
                    key={participant.id}
                    className="animate-slideInRight"
                    style={{ animationDelay: `${0.3 + index * 0.05}s` }}
                  >
                    <td>
                      <div className="font-medium text-gray-900">
                        {participant.user_name}
                      </div>
                    </td>
                    <td>
                      <div className="text-gray-600">
                        {participant.user_email}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(participant.status)}
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${getStatusClass(participant.status)}`}>
                          {participant.status}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="text-sm text-gray-600">
                        {new Date(participant.registered_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </td>
                    <td>
                      <div className="text-sm text-gray-600">
                        {participant.checked_in_at 
                          ? new Date(participant.checked_in_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : '-'
                        }
                      </div>
                    </td>
                    <td>
                      {participant.status === 'registered' && (
                        <button
                          onClick={() => handleCheckIn(participant.user_id)}
                          className="text-green-600 hover:text-green-500 text-sm font-medium"
                        >
                          Check In
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        <div className="card text-center animate-fadeInUp" style={{ animationDelay: '0.4s' }}>
          <div className="text-2xl font-bold text-blue-600">
            {participants.filter(p => p.status === 'registered').length}
          </div>
          <div className="text-sm text-gray-600">Registered</div>
        </div>
        <div className="card text-center animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
          <div className="text-2xl font-bold text-green-600">
            {participants.filter(p => p.status === 'attended').length}
          </div>
          <div className="text-sm text-gray-600">Attended</div>
        </div>
        <div className="card text-center animate-fadeInUp" style={{ animationDelay: '0.6s' }}>
          <div className="text-2xl font-bold text-red-600">
            {participants.filter(p => p.status === 'cancelled').length}
          </div>
          <div className="text-sm text-gray-600">Cancelled</div>
        </div>
        <div className="card text-center animate-fadeInUp" style={{ animationDelay: '0.7s' }}>
          <div className="text-2xl font-bold text-purple-600">
            {Math.round((participants.filter(p => p.status === 'attended').length / Math.max(participants.length, 1)) * 100)}%
          </div>
          <div className="text-sm text-gray-600">Attendance Rate</div>
        </div>
      </div>
    </div>
  );
}