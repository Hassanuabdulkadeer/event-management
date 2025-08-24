import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { 
  Calendar, 
  Users, 
  TrendingUp, 
  Clock,
  Plus,
  ArrowRight,
  Activity,
  QrCode
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Dashboard({ user }) {
  const [stats, setStats] = useState({
    total_events: 0,
    upcoming_events: 0,
    total_participants: 0,
    total_users: 0
  });
  const [recentEvents, setRecentEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsResponse, eventsResponse] = await Promise.all([
        user.role === 'admin' || user.role === 'staff' 
          ? axios.get(`${API}/dashboard/stats`)
          : Promise.resolve({ data: {} }),
        axios.get(`${API}/events`)
      ]);

      if (statsResponse.data) {
        setStats(statsResponse.data);
      }
      setRecentEvents(eventsResponse.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isUpcoming = (dateString) => {
    return new Date(dateString) > new Date();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Section */}
      <div className="mb-8 animate-fadeInUp">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {user.name}!
        </h1>
        <p className="text-gray-600">
          Here's what's happening with your events today.
        </p>
      </div>

      {/* Stats Cards - Only for Admin/Staff */}
      {(user.role === 'admin' || user.role === 'staff') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center">
              <div className="p-3 bg-indigo-100 rounded-lg">
                <Calendar className="h-6 w-6 text-indigo-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Events</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_events}</p>
              </div>
            </div>
          </div>

          <div className="card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold text-gray-900">{stats.upcoming_events}</p>
              </div>
            </div>
          </div>

          <div className="card animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Participants</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_participants}</p>
              </div>
            </div>
          </div>

          <div className="card animate-fadeInUp" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_users}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
            <div className="card-header">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <Activity className="h-5 w-5 mr-2 text-indigo-600" />
                  Recent Events
                </h2>
                <Link
                  to="/events"
                  className="text-indigo-600 hover:text-indigo-500 text-sm font-medium flex items-center"
                >
                  View all
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Link>
              </div>
            </div>

            {recentEvents.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">No events found</p>
                {(user.role === 'admin' || user.role === 'staff') && (
                  <Link to="/events/new" className="btn-primary inline-flex items-center">
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Event
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {recentEvents.map((event, index) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors animate-slideInRight"
                    style={{ animationDelay: `${0.6 + index * 0.1}s` }}
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">
                        {event.title}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>{formatDate(event.date)}</span>
                        <span>•</span>
                        <span>{event.venue}</span>
                        <span>•</span>
                        <span>{event.capacity} capacity</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      {isUpcoming(event.date) ? (
                        <span className="status-success">Upcoming</span>
                      ) : (
                        <span className="status-warning">Past</span>
                      )}
                      <Link
                        to={`/events/${event.id}`}
                        className="text-indigo-600 hover:text-indigo-500"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-6">
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.7s' }}>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link
                to="/events"
                className="btn-secondary w-full flex items-center justify-center"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Browse Events
              </Link>
              
              {(user.role === 'admin' || user.role === 'staff') && (
                <>
                  <Link
                    to="/events/new"
                    className="btn-primary w-full flex items-center justify-center"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Event
                  </Link>
                  <Link
                    to="/scan"
                    className="btn-secondary w-full flex items-center justify-center"
                  >
                    <QrCode className="h-4 w-4 mr-2" />
                    QR Scanner
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* User Profile Card */}
          <div className="card animate-fadeInUp" style={{ animationDelay: '0.8s' }}>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Profile</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Name</p>
                <p className="font-medium text-gray-900">{user.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900">{user.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Role</p>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                  user.role === 'admin' ? 'bg-red-100 text-red-800' :
                  user.role === 'staff' ? 'bg-blue-100 text-blue-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}